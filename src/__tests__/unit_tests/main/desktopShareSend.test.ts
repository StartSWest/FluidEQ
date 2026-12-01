/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'node:crypto';
import {
  MAX_LINE_BYTES,
  MAX_TUNING_MS,
  PACK_PIECE_CHARS,
  parseLine,
  startPackAssembly,
  encodeLine,
  type IPackMessage,
  type IShareScene,
  type IStateMessage,
  type TShareMessage,
} from '../../../common/desktopShare/protocol';
import { createDesktopShare } from '../../../main/desktopShare/desktopShare';
import { playTuningOf } from '../../../main/desktopShare/ourDesk';
import { packPieces } from '../../../main/desktopShare/sends';
import {
  channelOf,
  display,
  fakeDesk,
  fakeLink,
  playing,
  savedOn,
  theirMonitor,
  theirState,
} from '../../utils/desktopShareFakes';

// FluidEQ's half of engine priority (FluidWallpapers' engine-priority spec,
// §8): with a FluidWallpapers that declared `send`, its engine is the only
// one on the desktop. Every case runs beside the same case with a peer that
// declared only `show` and `share`, which must behave as before.

const left = display(1, 0);
const right = display(2, 2560);
const quiet = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
const SEND = ['show', 'share', 'send'];
const SHARE = ['show', 'share'];

/** The member's own Studio project, and the pack FluidEQ plays it from. */
const OWN_LOOK = 'member:ivan/la-pista';
const OWN_PACK = JSON.stringify({
  id: 'la-pista',
  name: 'La pista',
  code: 'x',
});

const sceneOf = (lookId: string): IShareScene => ({
  lookId,
  name: `Our ${lookId}`,
  origin: lookId === OWN_LOOK ? 'local' : 'server',
});

const setup = () => {
  const link = fakeLink();
  const desk = fakeDesk([left, right]);
  desk.plays.add(OWN_LOOK);
  desk.settings = { frameRate: 'sixty', quality: 'balanced' };
  let ids = 0;
  const share = createDesktopShare({
    channel: channelOf(link),
    helperRunning: () => Promise.resolve(true),
    sceneOf,
    isOwnScene: (lookId) => lookId === OWN_LOOK,
    ownPack: (lookId) => (lookId === OWN_LOOK ? OWN_PACK : undefined),
    newTakeId: () => {
      ids += 1;
      return `id-${String(ids).padStart(6, '0')}`;
    },
    logger: quiet,
  });
  share.attach(desk);
  return { link, desk, share };
};

const of = <T extends TShareMessage['type']>(
  sent: readonly TShareMessage[],
  type: T,
) =>
  sent.filter(
    (message): message is Extract<TShareMessage, { type: T }> =>
      message.type === type,
  );

const last = <T>(list: readonly T[]): T | undefined => list[list.length - 1];

const flush = async () => {
  for (let round = 0; round < 5; round += 1) {
    // eslint-disable-next-line no-await-in-loop -- one microtask per round, in order
    await new Promise<void>((resolve) => {
      queueMicrotask(resolve);
    });
  }
};

/** FluidWallpapers runs with its engine off: nothing on its desk plays. */
const idle = (): IStateMessage => theirState('off', []);

/** FluidWallpapers plays both monitors. */
const theyPlay = (claimedAt = 100): IStateMessage =>
  theirState('on', [
    theirMonitor(left, 'premium:velvet', 'live', claimedAt),
    theirMonitor(right, 'premium:tide', 'live', claimedAt),
  ]);

/** The pack's pieces as they went, put back together and checked. */
const assembled = (pieces: readonly IPackMessage[]) => {
  const [first] = pieces;
  const assembly = first ? startPackAssembly(first) : undefined;
  if (!assembly) {
    return undefined;
  }
  const results = pieces.map((piece) => assembly.push(piece));
  const whole = results[results.length - 1];
  if (whole === undefined || typeof whole === 'string') {
    return undefined;
  }
  const bytes = Buffer.from(whole.data, 'base64url');
  return {
    text: bytes.toString('utf8'),
    lengthMatches: bytes.length === assembly.bytes,
    hashMatches:
      createHash('sha256').update(bytes).digest('base64url') ===
      assembly.sha256,
  };
};

describe('while FluidWallpapers runs, its engine is the only one', () => {
  it('holds every monitor even with its engine off, and never asks for a take', () => {
    const { link, share } = setup();
    link.connect(SEND);
    link.hear(idle());
    expect(share.holds()).toBe(true);
    expect(share.mustSend()).toBe(true);
    expect(share.mustTake()).toBe(false);
  });

  it('(control) a share peer with its engine off holds nothing, and takes', () => {
    const { link, share } = setup();
    link.connect(SHARE);
    link.hear(idle());
    expect(share.holds()).toBe(false);
    expect(share.mustSend()).toBe(false);
  });

  it('keeps our monitors on while it plays, until it asks for them', () => {
    const { link, desk } = setup();
    desk.own = [playing(1), playing(2)];
    link.connect(SEND);
    link.hear(theyPlay(9_999));
    desk.change();
    // Letting go before its monitors are up would blank them.
    expect(desk.lent).toBe(0);
  });

  it('(control) with a share peer, the newer desk stops ours at once', () => {
    const { link, desk } = setup();
    desk.own = [playing(1), playing(2)];
    link.connect(SHARE);
    link.hear(theyPlay(9_999));
    expect(desk.lent).toBe(1);
  });

  it('grants its automatic take while ours plays: off the desktop, engine off told, then the ack', () => {
    const { link, desk, share } = setup();
    desk.own = [playing(1), playing(2)];
    link.connect(SEND);
    link.hear(theyPlay());
    link.hear({
      type: 'take',
      takeId: 'their-take-01',
      kind: 'auto',
      claimedAt: 1,
    });
    expect(desk.lent).toBe(1);
    expect(link.sent.map((message) => message.type).slice(-2)).toEqual([
      'state',
      'ack',
    ]);
    expect(last(of(link.sent, 'state'))?.engine).toBe('off');
    expect(last(of(link.sent, 'ack'))).toEqual({
      type: 'ack',
      takeId: 'their-take-01',
      granted: true,
    });
    expect(share.holds()).toBe(true);
  });

  it("(control) a share peer's automatic take is denied while ours plays", () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    link.connect(SHARE);
    link.hear({
      type: 'take',
      takeId: 'their-take-02',
      kind: 'auto',
      claimedAt: 1,
    });
    expect(desk.lent).toBe(0);
    expect(last(of(link.sent, 'ack'))).toMatchObject({
      granted: false,
      reason: 'playing',
    });
  });

  it('never takes when its engine goes off with scenes on its desk', async () => {
    const { link, desk } = setup();
    link.connect(SEND);
    link.hear(theyPlay());
    link.hear(
      theirState(
        'off',
        theyPlay().monitors.map((each) => ({ ...each, status: 'saved' })),
      ),
    );
    await flush();
    expect(of(link.asked, 'take')).toEqual([]);
    // Its choices are only kept as ours (adoption): nothing of ours starts.
    expect(desk.lent).toBe(0);
  });

  it('says how ours draws, rate and quality, in every scene of our state', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 10)];
    link.connect(SEND);
    expect(last(of(link.sent, 'state'))?.monitors[0].play).toEqual({
      input: 'music',
      interactive: true,
      frameRate: 'sixty',
      quality: 'balanced',
    });
  });
});

describe("the person's set goes to FluidWallpapers", () => {
  const request = (lookId = 'premium:aurora') => ({
    display: right,
    choice: {
      lookId,
      wave: { height: 1, position: 0 },
      motion: 'calm' as const,
      interactive: false,
    },
    claimedAt: 7_000,
  });

  it('sends one set, dated, with how ours would draw it, and answers placed', async () => {
    const { link, share } = setup();
    link.connect(SEND);
    link.hear(theyPlay());
    const outcome = share.send(request());
    const [set] = of(link.sent, 'set');
    expect(set).toEqual({
      type: 'set',
      setId: set.setId,
      claimedAt: 7_000,
      rects: [{ x: 2560, y: 0, width: 2560, height: 1440 }],
      scene: sceneOf('premium:aurora'),
      play: {
        input: 'calm',
        interactive: false,
        frameRate: 'sixty',
        quality: 'balanced',
      },
    });
    // The line it goes as is one FluidWallpapers' reader takes.
    expect(parseLine(encodeLine(set).trimEnd())).toEqual({
      kind: 'message',
      message: set,
    });
    link.hear({ type: 'placed', setId: set.setId, placed: true });
    await expect(outcome).resolves.toBe('placed');
  });

  it('answers not-playable and failed by its reason, and ignores another set id', async () => {
    const { link, share } = setup();
    link.connect(SEND);
    const refused = share.send(request());
    const failed = share.send(request('premium:velvet'));
    const [first, second] = of(link.sent, 'set');
    link.hear({ type: 'placed', setId: 'id-999999', placed: true });
    link.hear({
      type: 'placed',
      setId: first.setId,
      placed: false,
      reason: 'not-playable',
    });
    link.hear({ type: 'placed', setId: second.setId, placed: false });
    await expect(refused).resolves.toBe('not-playable');
    await expect(failed).resolves.toBe('failed');
  });

  it('answers gone when the pipe breaks first: no clock waits on it', async () => {
    const { link, share } = setup();
    link.connect(SEND);
    const outcome = share.send(request());
    link.breakPipe();
    await expect(outcome).resolves.toBe('gone');
  });

  it('(control) with a share peer nothing is sent', async () => {
    const { link, share } = setup();
    link.connect(SHARE);
    await expect(share.send(request())).resolves.toBe('gone');
    expect(of(link.asked, 'set')).toEqual([]);
  });
});

describe("FluidWallpapers asks for one of the member's own scenes", () => {
  it('sends the pack in checked pieces when a set names it', () => {
    const { link, share } = setup();
    link.connect(SEND);
    share
      .send({
        display: left,
        choice: {
          lookId: OWN_LOOK,
          wave: { height: 1, position: 0 },
          motion: 'music',
        },
        claimedAt: 1,
      })
      .catch(() => undefined);
    link.hear({ type: 'want', wantId: 'want-000001', lookId: OWN_LOOK });
    const pieces = of(link.sent, 'pack');
    expect(pieces.every((piece) => piece.wantId === 'want-000001')).toBe(true);
    expect(assembled(pieces)).toEqual({
      text: OWN_PACK,
      lengthMatches: true,
      hashMatches: true,
    });
  });

  it('sends it when our desk names it', () => {
    const { link, desk } = setup();
    desk.saved = [savedOn(left, OWN_LOOK, 5)];
    link.connect(SEND);
    link.hear({ type: 'want', wantId: 'want-000002', lookId: OWN_LOOK });
    expect(assembled(of(link.sent, 'pack'))?.text).toBe(OWN_PACK);
  });

  it('gives nothing our desk does not name, nor anything not our own', () => {
    const { link, desk } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 5)];
    link.connect(SEND);
    // Our own, but nowhere on our desk.
    link.hear({ type: 'want', wantId: 'want-000003', lookId: OWN_LOOK });
    // On our desk, but a published scene: it goes by its look id alone.
    link.hear({
      type: 'want',
      wantId: 'want-000004',
      lookId: 'premium:aurora',
    });
    expect(of(link.sent, 'pack')).toEqual([]);
    expect(of(link.sent, 'unwanted')).toEqual([
      { type: 'unwanted', wantId: 'want-000003' },
      { type: 'unwanted', wantId: 'want-000004' },
    ]);
  });

  it('sends what the pipe takes, and the rest as it drains', () => {
    const link = fakeLink();
    const desk = fakeDesk([left, right]);
    desk.saved = [savedOn(left, OWN_LOOK, 5)];
    const big = 'x'.repeat(PACK_PIECE_CHARS * 2);
    const pieces = packPieces('want-000005', big);
    expect(pieces?.length).toBe(3);
    // The pipe fills with every piece written.
    const send = link.send.bind(link);
    link.send = (message) => {
      const sent = send(message);
      if (message.type === 'pack') {
        link.setCongested(true);
      }
      return sent;
    };
    const share = createDesktopShare({
      channel: channelOf(link),
      helperRunning: () => Promise.resolve(false),
      sceneOf,
      isOwnScene: () => true,
      ownPack: () => big,
      newTakeId: () => 'id-000077',
      logger: quiet,
    });
    share.attach(desk);
    link.connect(SEND);
    link.hear({ type: 'want', wantId: 'want-000005', lookId: OWN_LOOK });
    const bigPieces = () => of(link.sent, 'pack');
    expect(bigPieces()).toHaveLength(1);
    link.drain();
    expect(bigPieces()).toHaveLength(2);
    link.drain();
    expect(bigPieces()).toHaveLength(3);
    expect(assembled(bigPieces())?.text).toBe(big);
    link.drain();
    expect(bigPieces()).toHaveLength(3);
  });

  it('drops a pack half sent when the peer goes', () => {
    const { link, desk } = setup();
    desk.saved = [savedOn(left, OWN_LOOK, 5)];
    link.connect(SEND);
    link.setCongested(true);
    link.hear({ type: 'want', wantId: 'want-000006', lookId: OWN_LOOK });
    expect(of(link.sent, 'pack')).toEqual([]);
    link.breakPipe();
    link.connect(SEND);
    link.drain();
    expect(of(link.sent, 'pack')).toEqual([]);
  });
});

describe('packPieces', () => {
  it('cuts whole quads, says the length and hash on the first, refuses empty and oversize', () => {
    const text = 'é'.repeat(PACK_PIECE_CHARS);
    const pieces = packPieces('want-000007', text) ?? [];
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces[0].bytes).toBe(Buffer.byteLength(text, 'utf8'));
    expect(pieces.slice(1).every((piece) => piece.bytes === undefined)).toBe(
      true,
    );
    pieces.forEach((piece) =>
      expect(parseLine(encodeLine(piece).trimEnd()).kind).toBe('message'),
    );
    expect(assembled(pieces)?.hashMatches).toBe(true);
    expect(packPieces('want-000008', '')).toBeUndefined();
    expect(packPieces('want-000009', 'x'.repeat(25_165_825))).toBeUndefined();
  });
});

describe('launch with FluidWallpapers already running', () => {
  it('brings nothing of ours back, and sends it our newer choices only', async () => {
    const { link, desk, share } = setup();
    desk.saved = [
      savedOn(left, 'premium:aurora', 500),
      savedOn(right, 'premium:velvet', 50),
    ];
    link.connect(SEND);
    link.settle();
    await expect(share.launch()).resolves.toBe(false);
    share.restored();
    link.hear(theyPlay(100));
    const sets = of(link.sent, 'set');
    // Left: ours is newer. Right: it chose later; its scene stays.
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({
      claimedAt: 500,
      rects: [{ x: 0, y: 0, width: 2560, height: 1440 }],
      scene: { lookId: 'premium:aurora' },
    });
    expect(of(link.asked, 'take')).toEqual([]);
    expect(desk.reclaimed).toBe(0);
  });

  it('sends nothing while ours plays: its takeover carries our desk over', () => {
    const { link, desk, share } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    desk.own = [playing(1)];
    link.connect(SEND);
    share.restored();
    link.hear(theyPlay(100));
    expect(of(link.sent, 'set')).toEqual([]);
  });

  it('(control) a share peer playing nothing gets a take, and is sent no set', async () => {
    const { link, desk, share } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    link.connect(SHARE);
    link.hear(idle());
    link.settle();
    await expect(share.launch()).resolves.toBe(true);
    share.restored();
    expect(of(link.sent, 'take')).toHaveLength(1);
    expect(of(link.asked, 'set')).toEqual([]);
  });

  it('a helper seen before it spoke: ours waits, and its first word sends instead of reclaiming', async () => {
    const { link, desk, share } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    link.settle();
    // Nobody heard yet; its helper runs (the setup's check says so).
    await expect(share.launch()).resolves.toBe(false);
    share.restored();
    link.connect(SEND);
    link.hear(idle());
    expect(desk.reclaimed).toBe(0);
    expect(of(link.sent, 'set')).toHaveLength(1);
  });
});

describe('FluidWallpapers goes', () => {
  it('ours carries its desk on, our own pack played from ours', () => {
    const { link, desk } = setup();
    link.connect(SEND);
    link.hear(
      theirState('on', [
        {
          ...theirMonitor(left, undefined, 'live', 300),
          chosenIn: 'fluideq',
          scene: { lookId: OWN_LOOK, name: 'La pista', origin: 'local' },
          play: { input: 'music', interactive: true },
        },
        theirMonitor(right, 'premium:tide', 'live', 200),
      ]),
    );
    link.breakPipe();
    const plan = last(desk.plans);
    expect(plan?.get(1)).toMatchObject({
      kind: 'choice',
      choice: { lookId: OWN_LOOK },
    });
    expect(plan?.get(2)).toMatchObject({
      kind: 'choice',
      choice: { lookId: 'premium:tide' },
    });
  });

  it('(control) a local scene that is not ours is never played in its place', () => {
    const { link, desk } = setup();
    link.connect(SEND);
    link.hear(
      theirState('on', [
        {
          ...theirMonitor(left, undefined, 'live', 300),
          scene: {
            lookId: 'member:someone/their-own',
            name: 'Theirs',
            origin: 'local',
          },
          play: { input: 'music', interactive: true },
        },
      ]),
    );
    desk.plays.add('member:someone/their-own');
    link.breakPipe();
    expect(last(desk.plans)?.get(1)).not.toMatchObject({ kind: 'choice' });
  });

  it('with its engine off, our own saved desk comes back', () => {
    const { link, desk } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 10)];
    link.connect(SEND);
    link.hear(idle());
    link.breakPipe();
    expect(last(desk.plans)?.get(1)).toEqual({ kind: 'ours' });
  });
});

describe("the person's tuning travels with each scene", () => {
  const tuned = {
    params: { glow: 0.4, speed: 2 },
    response: { attack: 30, release: 800 },
    wave: { height: 0.6, position: 0.2 },
  };

  it('rides in our state and in every set, as the window has it', async () => {
    const { link, desk, share } = setup();
    desk.tunings = { 'premium:aurora': tuned };
    desk.own = [playing(1)];
    link.connect(SEND);
    expect(last(of(link.sent, 'state'))?.monitors[0].play?.tuning).toEqual(
      tuned,
    );
    share
      .send({
        display: right,
        choice: {
          lookId: 'premium:aurora',
          wave: { height: 1, position: 0 },
          motion: 'music',
        },
        claimedAt: 9,
      })
      .catch(() => undefined);
    expect(of(link.sent, 'set')[0].play?.tuning).toEqual(tuned);
    // A look nobody tuned carries none.
    desk.own = [playing(1, 'premium:velvet')];
    desk.change();
    expect(last(of(link.sent, 'state'))?.monitors[0].play).not.toHaveProperty(
      'tuning',
    );
  });

  it('keeps every value to the rules, so a receiver never drops it whole', () => {
    expect(
      playTuningOf({
        params: { glow: 0.4, 'not ok': 1, huge: 5e9, nan: Number.NaN },
        response: { attack: -5, release: 90_000 },
        wave: { height: 2, position: -1 },
      }),
    ).toEqual({
      params: { glow: 0.4 },
      response: { attack: 0, release: MAX_TUNING_MS },
      wave: { height: 1, position: 0 },
    });
    expect(playTuningOf({ params: { 'not ok': 1 } })).toBeUndefined();
    expect(playTuningOf(undefined)).toBeUndefined();
  });

  it('leaves tunings out of a state that would not fit one line', () => {
    const { link, desk } = setup();
    const many = Array.from({ length: 16 }, (_unused, index) =>
      display(index + 1, index * 2560),
    );
    desk.displaysNow = many;
    desk.own = many.map((each) => playing(each.id));
    desk.tunings = {
      'premium:aurora': {
        params: Object.fromEntries(
          Array.from({ length: 40 }, (_unused, index) => [
            `${'p'.repeat(60)}${index}`,
            -123456.789,
          ]),
        ),
        response: { attack: 59999.123456, release: 59999.123456 },
      },
    };
    link.connect(SEND);
    const state = last(of(link.sent, 'state'));
    expect(state).toBeDefined();
    expect(Buffer.byteLength(JSON.stringify(state))).toBeLessThanOrEqual(
      MAX_LINE_BYTES,
    );
    expect(state?.monitors[0].play?.tuning).toBeDefined();
    expect(state?.monitors[15].play?.tuning).toBeUndefined();
  });
});
