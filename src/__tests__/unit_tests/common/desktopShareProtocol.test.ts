/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'node:crypto';
import {
  agreeProtocol,
  carryOnDesk,
  cleanText,
  compareTakes,
  createLineDecoder,
  encodeLine,
  hasFeature,
  keeperOf,
  LineTooLongError,
  matchRect,
  MAX_LINE_BYTES,
  MAX_MONITORS,
  MAX_PACK_BYTES,
  MAX_PACK_PIECES,
  MAX_TUNING_PARAMS,
  mergeDesk,
  PACK_PIECE_CHARS,
  startPackAssembly,
  stateThatFits,
  type IPackAssembly,
  type IPackMessage,
  newestPlayingClaimedAt,
  nextUserClaimedAt,
  parseLine,
  peerReads,
  pipeNameOf,
  proofTranscript,
  PROTOCOL_VERSIONS,
  readMessage,
  rectsIntersect,
  sameRect,
  type IDeskMonitor,
  type IRect,
  type IStateMessage,
  type ITakeRank,
  type TAppId,
  type TShareMessage,
} from '../../../common/desktopShare/protocol';
import vectors from '../../../common/desktopShare/vectors.json';

// The shared conformance vectors: FluidEQ's copy of this test reads the same
// file, so both apps agree on every verdict below.

const encoder = new TextEncoder();

const monitor = (overrides: Record<string, unknown> = {}) => ({
  rect: { x: 0, y: 0, width: 1920, height: 1080 },
  status: 'live',
  claimedAt: 0,
  chosenIn: 'fluidwallpapers',
  scene: { lookId: 'premium:aurora', name: 'Aurora', origin: 'server' },
  play: { input: 'calm', interactive: true },
  ...overrides,
});

const stateWith = (...monitors: unknown[]) => ({
  type: 'state',
  engine: 'on',
  monitors,
});

/**
 * Text from code points and plain strings. Never write an invisible
 * character as an escape here: an escape typed into an editor or a tool can
 * arrive as the character itself (the shared character test checks).
 */
const text = (...parts: (string | number)[]): string =>
  parts
    .map((part) =>
      typeof part === 'number' ? String.fromCodePoint(part) : part,
    )
    .join('');

describe('desktop sharing protocol: vectors', () => {
  it.each(vectors.valid.map((each) => [each.line, each.message] as const))(
    'accepts %s',
    (line, message) => {
      expect(parseLine(line)).toEqual({ kind: 'message', message });
    },
  );

  it.each(vectors.ignored)(
    'ignores the type it does not know in %s',
    (line) => {
      expect(parseLine(line).kind).toBe('ignored');
    },
  );

  it.each(vectors.invalid.map((each) => [each.line, each.type] as const))(
    'rejects %s',
    (line, type) => {
      const parsed = parseLine(line);
      expect(parsed.kind).toBe('invalid');
      expect(parsed.kind === 'invalid' ? (parsed.type ?? null) : 'x').toBe(
        type,
      );
    },
  );

  it.each(
    vectors.takeOrder.rows.map((row) => [row.a, row.b, row.aWins] as const),
  )('ranks takes: %o against %o', (a, b, aWins) => {
    const verdict = compareTakes(a as ITakeRank, b as ITakeRank);
    expect(verdict > 0).toBe(aWins);
    // The same answer from the other side.
    expect(compareTakes(b as ITakeRank, a as ITakeRank) > 0).toBe(!aWins);
  });

  it.each(
    vectors.intersect.map((row) => [row.a, row.b, row.intersects] as const),
  )('intersects %o and %o', (a, b, intersects) => {
    expect(rectsIntersect(a, b)).toBe(intersects);
    expect(rectsIntersect(b, a)).toBe(intersects);
  });

  it.each(vectors.mergeDesk.rows.map((row) => [row.name, row] as const))(
    'merges the desk: %s',
    (_name, row) => {
      expect(
        mergeDesk(
          row.screens as IRect[],
          row.ours as IDeskMonitor[],
          row.theirs as IDeskMonitor[],
        ),
      ).toEqual(row.merged);
    },
  );

  it.each(vectors.carryOn.rows.map((row) => [row.name, row] as const))(
    'carries the desk on: %s',
    (_name, row) => {
      const playable = new Set(row.playable);
      const held = new Set((row as { held?: string[] }).held ?? []);
      expect(
        carryOnDesk(
          row.screens as IRect[],
          row.desk as IDeskMonitor[],
          row.own as { rect: IRect; lookId: string }[],
          (lookId) => playable.has(lookId),
          (lookId) => held.has(lookId),
        ),
      ).toEqual(row.carried);
    },
  );

  it.each(
    vectors.keeper.rows.map((row) => [row.a, row.b, row.keeper] as const),
  )('keeps one player: %o against %o', (a, b, keeper) => {
    const side = (raw: { app: string; monitors: unknown[] }) => ({
      app: raw.app as TAppId,
      monitors: raw.monitors as Pick<IDeskMonitor, 'status' | 'claimedAt'>[],
    });
    expect(keeperOf(side(a), side(b))).toBe(keeper);
    expect(keeperOf(side(b), side(a))).toBe(keeper);
  });

  it('builds the transcripts of the HMAC vector', () => {
    const { hmac } = vectors;
    expect(
      proofTranscript({
        role: 'client',
        protocol: hmac.protocol,
        serverNonce: hmac.serverNonce,
        clientNonce: hmac.clientNonce,
        app: hmac.client.app,
      }),
    ).toBe(hmac.client.transcript);
    expect(
      proofTranscript({
        role: 'server',
        protocol: hmac.protocol,
        serverNonce: hmac.serverNonce,
        clientNonce: hmac.clientNonce,
        app: hmac.server.app,
      }),
    ).toBe(hmac.server.transcript);
  });

  it('names the pipe from the vector', () => {
    expect(pipeNameOf(vectors.pipeName.tag, vectors.pipeName.sessionId)).toBe(
      vectors.pipeName.name,
    );
  });

  it('puts the vector pack back together: its text, length and SHA-256', () => {
    const { pack } = vectors;
    const pieces = pack.pieces.map((data, index) => {
      const read = parseLine(
        JSON.stringify({
          type: 'pack',
          wantId: 'abcdefgh',
          index,
          count: pack.pieces.length,
          ...(index === 0 ? { bytes: pack.bytes, sha256: pack.sha256 } : {}),
          data,
        }),
      );
      expect(read.kind).toBe('message');
      return (read as { message: IPackMessage }).message;
    });
    const assembly = startPackAssembly(pieces[0] as IPackMessage);
    expect(assembly).toBeDefined();
    const results = pieces.map((piece) => assembly?.push(piece));
    expect(results.slice(0, -1)).toEqual(pieces.slice(0, -1).map(() => 'more'));
    const last = results[results.length - 1] as { data: string };
    const bytes = Buffer.from(last.data, 'base64url');
    expect(bytes.toString('utf8')).toBe(pack.text);
    expect(bytes.length).toBe(pack.bytes);
    expect(createHash('sha256').update(bytes).digest('base64url')).toBe(
      pack.sha256,
    );
  });
});

describe('desktop sharing protocol: guards', () => {
  it(`takes at most ${MAX_MONITORS} monitors in a state`, () => {
    const many = (count: number) =>
      readMessage(
        stateWith(
          ...Array.from({ length: count }, (_unused, index) =>
            monitor({
              rect: { x: index * 1920, y: 0, width: 1920, height: 1080 },
            }),
          ),
        ),
      ).kind;
    expect(many(MAX_MONITORS)).toBe('message');
    expect(many(MAX_MONITORS + 1)).toBe('invalid');
  });

  it(`takes 1 to ${MAX_MONITORS} screens in a command`, () => {
    const rect = { x: 0, y: 0, width: 1, height: 1 };
    const rects = (count: number) =>
      readMessage({
        type: 'command',
        kind: 'pause',
        rects: Array.from({ length: count }, () => rect),
      }).kind;
    expect(rects(1)).toBe('message');
    expect(rects(MAX_MONITORS)).toBe('message');
    expect(rects(MAX_MONITORS + 1)).toBe('invalid');
  });

  it('caps scene text at 80 code points and labels at 64, counting code points', () => {
    const name = (text: string) =>
      readMessage(
        stateWith(
          monitor({
            scene: { lookId: 'premium:a', name: text, origin: 'server' },
          }),
        ),
      ).kind;
    expect(name('a'.repeat(80))).toBe('message');
    expect(name('a'.repeat(81))).toBe('invalid');
    // 80 emoji: 160 UTF-16 units, 80 code points.
    expect(name('🌊'.repeat(80))).toBe('message');
    const label = (text: string) =>
      readMessage(stateWith(monitor({ label: text }))).kind;
    expect(label('x'.repeat(64))).toBe('message');
    expect(label('x'.repeat(65))).toBe('invalid');
  });

  it('takes a look id as kind:rest, up to 150 after the colon and 160 in all', () => {
    const look = (lookId: string) =>
      readMessage(
        stateWith(monitor({ scene: { lookId, name: 'A', origin: 'server' } })),
      ).kind;
    expect(look(`premium:${'a'.repeat(150)}`)).toBe('message');
    expect(look(`premium:${'a'.repeat(151)}`)).toBe('invalid');
    expect(look(`abcdefghijk:${'a'.repeat(150)}`)).toBe('invalid');
    expect(look('member:0f8fad5b-d9cb-469f-a165-70867728950e:my.scene_2')).toBe(
      'message',
    );
    // Never a word an object key could mean something else by.
    [
      '__proto__',
      'constructor',
      'toString',
      'premium:',
      'Premium:x',
      'premium:a b',
      'a',
    ].forEach((bad) => {
      // [input, verdict]: Jest's expect takes no message, so the input rides along.
      expect([bad, look(bad)]).toEqual([bad, 'invalid']);
    });
  });

  it('takes a screen with no scene only as a saved choice, and then no play', () => {
    const off = (overrides: Record<string, unknown>) =>
      readMessage(stateWith(monitor({ scene: undefined, ...overrides }))).kind;
    expect(off({ status: 'saved', play: undefined })).toBe('message');
    expect(off({ status: 'live', play: undefined })).toBe('invalid');
    expect(off({ status: 'saved' })).toBe('invalid');
  });

  it('takes a scene without play, and a time of day from 0 to 100', () => {
    expect(readMessage(stateWith(monitor({ play: undefined }))).kind).toBe(
      'message',
    );
    const daylight = (value: unknown) =>
      readMessage(
        stateWith(
          monitor({
            play: { input: 'music', daylight: value, interactive: false },
          }),
        ),
      ).kind;
    expect(daylight(0)).toBe('message');
    expect(daylight(100)).toBe('message');
    expect(daylight(37.5)).toBe('message');
    expect(daylight(100.5)).toBe('invalid');
    expect(daylight(Number.NaN)).toBe('invalid');
  });

  it('takes rectangles at the int32 and side limits, and nothing past them', () => {
    const rect = (r: Record<string, unknown>) =>
      readMessage({ type: 'command', kind: 'stop', rects: [r] }).kind;
    expect(
      rect({ x: -2147483648, y: 2147483647, width: 65535, height: 1 }),
    ).toBe('message');
    expect(rect({ x: -2147483649, y: 0, width: 1, height: 1 })).toBe('invalid');
    expect(rect({ x: 0, y: 0, width: 1, height: 65536 })).toBe('invalid');
    expect(rect({ x: 0.5, y: 0, width: 1, height: 1 })).toBe('invalid');
    expect(rect({ x: '0', y: 0, width: 1, height: 1 })).toBe('invalid');
    expect(rect({ x: 0, y: 0, width: 1 })).toBe('invalid');
  });

  it('takes claimedAt from 0 to the largest safe integer', () => {
    const at = (claimedAt: unknown) =>
      readMessage({ type: 'take', takeId: 'abcdefgh', kind: 'auto', claimedAt })
        .kind;
    expect(at(0)).toBe('message');
    expect(at(Number.MAX_SAFE_INTEGER)).toBe('message');
    expect(at(-1)).toBe('invalid');
    expect(at(1.5)).toBe('invalid');
    expect(at('1')).toBe('invalid');
  });

  it('takes take ids of 8 to 64 base64url characters', () => {
    const id = (takeId: string) =>
      readMessage({ type: 'ack', takeId, granted: true }).kind;
    expect(id('a'.repeat(8))).toBe('message');
    expect(id('a'.repeat(64))).toBe('message');
    expect(id('a'.repeat(7))).toBe('invalid');
    expect(id('a'.repeat(65))).toBe('invalid');
    expect(id('abcdefg=')).toBe('invalid');
  });

  it('takes up to 8 features of the feature pattern', () => {
    const features = (list: unknown) =>
      readMessage({
        type: 'auth',
        app: 'fluideq',
        appVersion: '2.7.0',
        protocol: 2,
        proof: vectors.hmac.server.proof,
        features: list,
      }).kind;
    expect(features(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])).toBe('message');
    expect(features(['share', 'x'.repeat(32)])).toBe('message');
    expect(features(['x'.repeat(33)])).toBe('invalid');
    expect(features(['9lives'])).toBe('invalid');
    expect(features([7])).toBe('invalid');
  });

  it('cleans peer text: control and bidi characters, spaces, length', () => {
    expect(cleanText(text(0x202e, 'gpj.exe', 0x07, ' '), 80)).toBe('gpj.exe');
    expect(cleanText(text('a', 0x85, 'b', 0x2066, 'c'), 80)).toBe('abc');
    // Zero-width characters, the byte-order mark, line and paragraph separators.
    expect(
      cleanText(
        text(
          0xfeff,
          'a',
          0x200b,
          'b',
          0x200c,
          'c',
          0x200d,
          'd',
          0x2028,
          'e',
          0x2029,
          'f',
        ),
        80,
      ),
    ).toBe('abcdef');
    expect(cleanText(text(0x1f30a, 0x1f30a, 0x1f30a), 2)).toBe(
      text(0x1f30a, 0x1f30a),
    );
  });

  // Each range's ends go and the code points beside them stay: a class that
  // lost one character (two ranges run together) fails here.
  it.each([
    [0x0000, 0x001f],
    [0x007f, 0x009f],
    [0x061c, 0x061c],
    [0x200b, 0x200f],
    [0x2028, 0x202e],
    [0x2066, 0x2069],
    [0xfeff, 0xfeff],
  ])(
    'removes code points %i to %i and keeps the ones beside them',
    (low, high) => {
      expect(cleanText(text('a', low, 'b', high, 'c'), 80)).toBe('abc');
      expect(cleanText(text('a', low - 1 < 0 ? 'b' : low - 1, 'c'), 80)).toBe(
        text('a', low - 1 < 0 ? 'b' : low - 1, 'c'),
      );
      expect(cleanText(text('a', high + 1, 'c'), 80)).toBe(
        text('a', high + 1, 'c'),
      );
    },
  );

  it('keeps the scripts between the ranges', () => {
    // Arabic, Devanagari, Thai, Georgian, Ethiopic, Vietnamese, CJK.
    const scripts = text(
      0x0627,
      0x0915,
      0x0e01,
      0x10d0,
      0x1200,
      0x1ea0,
      0x4e2d,
    );
    expect(cleanText(scripts, 80)).toBe(scripts);
  });
});

describe('desktop sharing protocol: framing', () => {
  it('splits lines across chunks, drops a \\r before the newline and empty lines', () => {
    const decoder = createLineDecoder();
    expect(decoder.push(encoder.encode('{"a":1}\r\n{"b"'))).toEqual([
      '{"a":1}',
    ]);
    expect(decoder.push(encoder.encode(':2}\n\n'))).toEqual(['{"b":2}']);
  });

  it('decodes UTF-8 split inside a character', () => {
    const decoder = createLineDecoder();
    const bytes = encoder.encode('"🌊"\n');
    expect(decoder.push(bytes.subarray(0, 3))).toEqual([]);
    expect(decoder.push(bytes.subarray(3))).toEqual(['"🌊"']);
  });

  it(`passes a ${MAX_LINE_BYTES}-byte line and rejects one byte more with no newline`, () => {
    const exact = createLineDecoder();
    expect(
      exact.push(encoder.encode(`${'a'.repeat(MAX_LINE_BYTES)}\n`)),
    ).toEqual(['a'.repeat(MAX_LINE_BYTES)]);
    const buffered = createLineDecoder();
    expect(buffered.push(encoder.encode('a'.repeat(MAX_LINE_BYTES)))).toEqual(
      [],
    );
    expect(() => buffered.push(encoder.encode('a'))).toThrow(LineTooLongError);
    const longLine = createLineDecoder();
    expect(() =>
      longLine.push(encoder.encode(`${'a'.repeat(MAX_LINE_BYTES + 1)}\n`)),
    ).toThrow(LineTooLongError);
  });

  it('fits the longest desk that passes the guards in one line', () => {
    // The worst line a peer may send: a character JSON writes as six bytes
    // (a C0 control; a lone surrogate is the same), the longest of every
    // field, 16 screens. The guards let such text through and clean it on
    // receipt, so it is the raw line that has to fit, not the cleaned one.
    const sixBytes = text(0x01);
    const longName = sixBytes.repeat(80);
    const raw = stateWith(
      ...Array.from({ length: MAX_MONITORS }, (_unused, index) =>
        monitor({
          // Side by side (they may not overlap), every number at its longest.
          rect: {
            x: -2147483648 + index * 65535,
            y: -2147483648,
            width: 65535,
            height: 65535,
          },
          displayId: `-${'9'.repeat(20)}`,
          label: sixBytes.repeat(64),
          status: 'starting',
          claimedAt: Number.MAX_SAFE_INTEGER,
          chosenIn: 'fluidwallpapers',
          scene: {
            // A nine-letter kind: 160 characters, the most a look id may have.
            lookId: `abcdefghi:${'a'.repeat(150)}`,
            name: longName,
            author: longName,
            origin: 'server',
          },
          // The longest number JSON writes inside 0 to 100.
          play: {
            input: 'showcase',
            daylight: 1.2345678901234567e-100,
            interactive: false,
            // A rate and a quality this copy does not know, at their longest.
            frameRate: sixBytes.repeat(10),
            quality: sixBytes.repeat(10),
          },
        }),
      ),
    );
    expect(readMessage(raw).kind).toBe('message');
    const line = encodeLine(raw as TShareMessage);
    const bytes = encoder.encode(line).length;
    expect(bytes).toBeGreaterThan(31_000);
    expect(bytes).toBeLessThanOrEqual(MAX_LINE_BYTES + 1);
    expect(parseLine(line.trimEnd()).kind).toBe('message');
  });

  it('leaves tunings out from the last screen back until a state fits one line, and leaves one that fits alone', () => {
    const tuning = {
      params: Object.fromEntries(
        Array.from({ length: MAX_TUNING_PARAMS }, (_unused, index) => [
          `${'p'.repeat(60)}${String(index).padStart(4, '0')}`,
          -123456.78901234,
        ]),
      ),
      response: { attack: 59999.123456789, release: 59999.123456789 },
      wave: { height: 0.123456789012345, position: 0.987654321098765 },
    };
    const big = stateWith(
      ...Array.from({ length: MAX_MONITORS }, (_unused, index) =>
        monitor({
          rect: { x: index * 100, y: 0, width: 100, height: 100 },
          chosenIn: 'fluideq',
          scene: {
            lookId: `premium:scene-${index}`,
            name: 'A scene',
            origin: 'server',
          },
          play: { input: 'music', interactive: true, tuning },
        }),
      ),
    ) as IStateMessage;
    expect(readMessage(big)).toEqual({ kind: 'message', message: big });
    expect(() => encodeLine(big)).toThrow(LineTooLongError);
    const fitted = stateThatFits(big);
    const kept = fitted.monitors.map((each) => each.play?.tuning !== undefined);
    // Some kept, the rest left out, and only from the end.
    const firstLeft = kept.indexOf(false);
    expect(firstLeft).toBeGreaterThan(0);
    expect(kept.slice(firstLeft).every((each) => !each)).toBe(true);
    const line = encodeLine(fitted);
    expect(parseLine(line.trimEnd())).toEqual({
      kind: 'message',
      message: fitted,
    });
    // The control: a state that fits comes back as it was.
    const small = { ...big, monitors: big.monitors.slice(0, 2) };
    expect(stateThatFits(small)).toBe(small);
  });

  it('encodes a message as one line that parses back to itself', () => {
    const message: TShareMessage = {
      type: 'take',
      takeId: 'abcdefghijkl',
      kind: 'person',
      claimedAt: 5,
    };
    const line = encodeLine(message);
    expect(line.endsWith('\n')).toBe(true);
    expect(line.indexOf('\n')).toBe(line.length - 1);
    expect(parseLine(line.slice(0, -1))).toEqual({ kind: 'message', message });
  });
});

describe('desktop sharing protocol: a pack in pieces', () => {
  const piece = (over: Partial<IPackMessage> = {}): IPackMessage => ({
    type: 'pack',
    wantId: 'abcdefgh',
    index: 0,
    count: 3,
    bytes: 9,
    sha256: 'a'.repeat(43),
    data: 'AAAA',
    ...over,
  });
  const rest = (
    index: number,
    over: Partial<IPackMessage> = {},
  ): IPackMessage => ({
    type: 'pack',
    wantId: 'abcdefgh',
    index,
    count: 3,
    data: 'AAAA',
    ...over,
  });

  it('starts only from the first piece', () => {
    expect(startPackAssembly(rest(1))).toBeUndefined();
    expect(startPackAssembly(piece())).toBeDefined();
  });

  it('takes the pieces in order and answers the whole text with the last', () => {
    const assembly = startPackAssembly(piece()) as IPackAssembly;
    expect(assembly.push(piece())).toBe('more');
    expect(assembly.push(rest(1))).toBe('more');
    expect(assembly.push(rest(2))).toEqual({ data: 'AAAAAAAAAAAA' });
    // Done: nothing more is taken.
    expect(assembly.push(rest(2))).toBe('bad');
  });

  it.each([
    ['out of order', rest(2)],
    ['of another pack', rest(1, { wantId: 'zzzzzzzz' })],
    ['saying another count', rest(1, { count: 4 })],
  ])(
    'drops the pack for a piece %s, and takes nothing after',
    (_why, wrong) => {
      const assembly = startPackAssembly(piece()) as IPackAssembly;
      expect(assembly.push(piece())).toBe('more');
      expect(assembly.push(wrong)).toBe('bad');
      expect(assembly.push(rest(1))).toBe('bad');
    },
  );

  it('never grows past what its length needs in base64url', () => {
    // 9 bytes are 12 characters: a 16th is too many.
    const assembly = startPackAssembly(piece({ count: 2 })) as IPackAssembly;
    expect(assembly.push(piece({ count: 2, data: 'AAAAAAAAAAAA' }))).toBe(
      'more',
    );
    expect(assembly.push(rest(1, { count: 2, data: 'AAAA' }))).toBe('bad');
  });

  it('refuses a piece longer than a piece may be', () => {
    const long = 'A'.repeat(PACK_PIECE_CHARS + 4);
    expect(parseLine(JSON.stringify(rest(1, { data: long }))).kind).toBe(
      'invalid',
    );
    expect(
      parseLine(JSON.stringify(rest(1, { data: 'A'.repeat(PACK_PIECE_CHARS) })))
        .kind,
    ).toBe('message');
  });

  it('fits a whole pack in its piece count, and a piece in a line', () => {
    expect(MAX_PACK_PIECES * PACK_PIECE_CHARS).toBeGreaterThanOrEqual(
      Math.ceil((MAX_PACK_BYTES * 4) / 3),
    );
    const line = encodeLine({
      ...piece({ count: MAX_PACK_PIECES, bytes: MAX_PACK_BYTES }),
      data: 'A'.repeat(PACK_PIECE_CHARS),
    });
    expect(encoder.encode(line).length).toBeLessThan(MAX_LINE_BYTES);
  });
});

describe('desktop sharing protocol: rules', () => {
  it('speaks protocol 2 only: a v1 peer has nothing in common with it', () => {
    expect(agreeProtocol(PROTOCOL_VERSIONS, [2])).toBe(2);
    expect(agreeProtocol(PROTOCOL_VERSIONS, [1])).toBeUndefined();
    expect(agreeProtocol([1, 2, 3], [2, 3, 7])).toBe(3);
  });

  it("makes a person's choice newer than anything seen, even with the clock set back", () => {
    expect(nextUserClaimedAt(1000, 500)).toBe(1000);
    expect(nextUserClaimedAt(1000, 5000)).toBe(5001);
    expect(nextUserClaimedAt(1000, 1000)).toBe(1001);
  });

  it('refuses a malformed pipe tag or session', () => {
    expect(() => pipeNameOf('2D624415D583BD36', 1)).toThrow();
    expect(() => pipeNameOf('2d624415d583bd3', 1)).toThrow();
    expect(() => pipeNameOf('2d624415d583bd36', -1)).toThrow();
    expect(() => pipeNameOf('2d624415d583bd36', 1.5)).toThrow();
  });

  it("reads a peer's features: only a listed one counts", () => {
    expect(hasFeature({ features: ['show', 'share'] }, 'share')).toBe(true);
    expect(hasFeature({ features: ['show'] }, 'share')).toBe(false);
    expect(hasFeature(undefined, 'show')).toBe(false);
  });

  it.each([
    [
      ['show', 'share'],
      {
        state: true,
        take: true,
        ack: true,
        command: true,
        set: false,
        placed: false,
      },
    ],
    [
      ['show'],
      {
        state: true,
        take: false,
        ack: false,
        command: false,
        set: false,
        placed: false,
      },
    ],
    // `share` counts only beside `show`.
    [
      ['share'],
      {
        state: false,
        take: false,
        ack: false,
        command: false,
        set: false,
        placed: false,
      },
    ],
    [
      [],
      {
        state: false,
        take: false,
        ack: false,
        command: false,
        set: false,
        placed: false,
      },
    ],
    [
      ['show', 'share', 'later'],
      {
        state: true,
        take: true,
        ack: true,
        command: true,
        set: false,
        placed: false,
      },
    ],
    // `send` counts only beside `show` and `share`.
    [
      ['show', 'share', 'send'],
      {
        state: true,
        take: true,
        ack: true,
        command: true,
        set: true,
        placed: true,
      },
    ],
    [
      ['show', 'send'],
      {
        state: true,
        take: false,
        ack: false,
        command: false,
        set: false,
        placed: false,
      },
    ],
    [
      ['send'],
      {
        state: false,
        take: false,
        ack: false,
        command: false,
        set: false,
        placed: false,
      },
    ],
  ])('sends a peer that declared %o only what it reads', (features, reads) => {
    const peer = { features };
    Object.entries(reads).forEach(([type, expected]) => {
      // [type, verdict]: Jest's expect takes no message, so the type rides along.
      expect([type, peerReads(peer, type as keyof typeof reads)]).toEqual([
        type,
        expected,
      ]);
    });
    // The handshake and bye never go out as messages.
    (['hello', 'auth', 'bye'] as const).forEach((type) => {
      expect(peerReads(peer, type)).toBe(false);
    });
    expect(peerReads(undefined, 'state')).toBe(false);
  });

  it('dates a desk by its newest playing screen, saved ones aside', () => {
    expect(
      newestPlayingClaimedAt([
        { status: 'live', claimedAt: 5 },
        { status: 'paused', claimedAt: 9 },
        { status: 'saved', claimedAt: 50 },
      ]),
    ).toBe(9);
    expect(newestPlayingClaimedAt([{ status: 'saved', claimedAt: 50 }])).toBe(
      0,
    );
  });

  it('matches a peer rectangle to the equal monitor, else the most overlapped, else none', () => {
    const ours = [
      { id: 'left', rect: { x: 0, y: 0, width: 1920, height: 1080 } },
      { id: 'right', rect: { x: 1920, y: 0, width: 1920, height: 1080 } },
    ];
    expect(
      matchRect({ x: 1920, y: 0, width: 1920, height: 1080 }, ours)?.id,
    ).toBe('right');
    // A resolution change in flight: mostly on the right one.
    expect(
      matchRect({ x: 1800, y: 0, width: 2560, height: 1440 }, ours)?.id,
    ).toBe('right');
    expect(
      matchRect({ x: 5000, y: 0, width: 10, height: 10 }, ours),
    ).toBeUndefined();
    expect(
      sameRect(ours[0].rect, { x: 0, y: 0, width: 1920, height: 1080 }),
    ).toBe(true);
  });
});
