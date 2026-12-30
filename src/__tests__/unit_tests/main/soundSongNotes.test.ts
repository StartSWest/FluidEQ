/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * An AI assistant knows a song from another player by a note that reads back
 * as nothing, and the song's own id stays on this computer: in what Claude
 * Code is written, in what its tools answer, and in what it kept of a chat.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { buildSongIdentity } from '../../../common/songIdentity';
import {
  albumPinId,
  textOfPinId,
  withPins,
} from '../../../common/soundChat/soundPins';
import {
  playingPinOf,
  songOfPin,
} from '../../../common/soundChat/soundPlaying';
import { createSoundSongNotes } from '../../../main/soundChat/soundSongNotes';
import { createSoundTuning } from '../../../main/soundChat/soundTuning';
import createSoundLibrary from '../../../main/soundChat/soundLibrary';
import { createOutputLock } from '../../../main/soundChat/outputLock';
import {
  claudeHistoryDir,
  loadClaudeHistory,
} from '../../../main/studioChat/claudeHistory';

const NOTE = /song-[0-9a-f]{24}/;

const pinOf = (
  source: 'karaoke' | 'media' | 'system' | 'remote',
  key: string,
) => {
  const identity = buildSongIdentity(source, key, 'A Song', 'A Singer');
  if (!identity) {
    throw new Error('no identity');
  }
  return playingPinOf(identity);
};
const idOf = (...of: Parameters<typeof pinOf>) => pinOf(...of).id ?? '';

const KARAOKE_SONG = 'a song-4812345-1733900000000';
const KARAOKE = idOf('karaoke', KARAOKE_SONG);

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'song-notes-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('the note of a song from another player', () => {
  it('takes the place of every player’s id, and reads back as nothing', () => {
    const notes = createSoundSongNotes(root);
    const ids = [
      KARAOKE,
      idOf('media', 'https://example.com/watch?v=1'),
      idOf('system', 'Player.exe'),
      idOf('remote', 'LIVING-ROOM'),
    ];
    // The control: each id does read back as its song's key.
    expect(textOfPinId(ids[3]).toLowerCase()).toContain('living-room');
    const given = ids.map((id) => notes.hide(`@playing "A Song" id:${id}`));
    given.forEach((text, at) => {
      expect(text).toMatch(NOTE);
      expect(text).not.toContain(ids[at]);
      const note = NOTE.exec(text)?.[0] ?? '';
      expect(textOfPinId(note)).toBe(note);
      expect(songOfPin({ kind: 'playing', name: 'A Song', id: note })).toBe(
        undefined,
      );
      expect(notes.show(text)).toBe(`@playing "A Song" id:${ids[at]}`);
    });
    expect(new Set(given).size).toBe(ids.length);
  });

  it('is found where a message is written as JSON, after a line break too', () => {
    const notes = createSoundSongNotes(root);
    const line = JSON.stringify({ text: `keep\n${KARAOKE}\nfor me` });
    const given = notes.hide(line);
    expect(given).not.toContain(KARAOKE);
    expect(JSON.parse(notes.show(given))).toEqual(JSON.parse(line));
  });

  it('leaves a Library song, an album and the member’s words alone', () => {
    const notes = createSoundSongNotes(root);
    const album = albumPinId('An Album\u0000An Artist');
    const text = `@song "A" id:0123456789abcdef  @album "B" id:${album}\n\nsong-1 x6b`;
    expect(notes.hide(text)).toBe(text);
    expect(notes.show(text)).toBe(text);
    expect(fs.readdirSync(root)).toEqual([]);
  });

  it('is the same one always, after FluidEQ starts again too', () => {
    const before = createSoundSongNotes(root);
    const note = before.hide(KARAOKE);
    expect(before.hide(KARAOKE)).toBe(note);
    const after = createSoundSongNotes(root);
    expect(after.show(note)).toBe(KARAOKE);
    expect(after.hide(KARAOKE)).toBe(note);
  });

  it('still hides the id when its file is damaged, and leaves an unknown note', () => {
    fs.writeFileSync(path.join(root, 'song-notes.json'), '{"notes": [');
    const notes = createSoundSongNotes(root);
    const lost = `song-${'a'.repeat(24)}`;
    expect(notes.show(lost)).toBe(lost);
    expect(notes.show(notes.hide(KARAOKE))).toBe(KARAOKE);
  });

  it('takes nothing from its file that is not a song’s id', () => {
    const note = `song-${'b'.repeat(24)}`;
    fs.writeFileSync(
      path.join(root, 'song-notes.json'),
      JSON.stringify({ notes: { [note]: '","type":"other' } }),
    );
    expect(createSoundSongNotes(root).show(note)).toBe(note);
  });

  it('lets the one not used for longest go past the most it keeps', () => {
    const made = Array.from({ length: 2000 }, (_, at): [string, string] => [
      `song-${at.toString(16).padStart(24, '0')}`,
      idOf('system', `Player ${at}.exe`),
    ]);
    fs.writeFileSync(
      path.join(root, 'song-notes.json'),
      JSON.stringify({ notes: Object.fromEntries(made) }),
    );
    const notes = createSoundSongNotes(root);
    // The oldest is used again, so the second goes in its place.
    expect(notes.show(made[0][0])).toBe(made[0][1]);
    const next = notes.hide(KARAOKE);
    const after = createSoundSongNotes(root);
    expect(after.show(made[0][0])).toBe(made[0][1]);
    expect(after.show(made[1][0])).toBe(made[1][0]);
    expect(after.show(next)).toBe(KARAOKE);
  });
});

describe('the tools Claude Code calls in a chat', () => {
  /** A tuning's own door, called as its Claude Code calls it. */
  const callThe = async (
    name: string,
    args: Record<string, unknown>,
    notes = createSoundSongNotes(path.join(root, 'notes')),
  ) => {
    const looked: string[] = [];
    const tuning = createSoundTuning({
      key: 'k',
      name: () => 'A Song',
      folder: path.join(root, 'tuning'),
      factsFile: path.join(root, 'facts.json'),
      ask: async () => ({
        ok: true,
        value: { music: { song: 'A Song', track: KARAOKE } },
      }),
      songs: createSoundLibrary(
        () => undefined,
        async (songId) => {
          looked.push(songId);
          return undefined;
        },
      ),
      notes,
      output: createOutputLock({ changed: () => undefined }),
      replySignal: () => undefined,
      progress: () => undefined,
      version: '0',
    });
    const { url, key } = await tuning.address();
    const answer = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${key}`,
        Connection: 'close',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    });
    const said = await answer.text();
    await tuning.dispose();
    return { said, looked };
  };

  it('are answered with the song’s note', async () => {
    const { said } = await callThe('read_sound', {});
    expect(said).toMatch(NOTE);
    expect(said).not.toContain(KARAOKE);
  });

  it('find the Karaoke’s song by its note, and by the id an older chat has', async () => {
    const notes = createSoundSongNotes(path.join(root, 'notes'));
    const byNote = await callThe(
      'measure_track',
      { track: notes.hide(KARAOKE) },
      notes,
    );
    expect(byNote.looked).toEqual([KARAOKE_SONG]);
    const byId = await callThe('measure_track', { track: KARAOKE }, notes);
    expect(byId.looked).toEqual([KARAOKE_SONG]);
    // The control: a note nobody made finds nothing.
    const other = await callThe(
      'measure_track',
      { track: `song-${'c'.repeat(24)}` },
      notes,
    );
    expect(other.looked).toEqual([]);
  });
});

it('a chat read back from what Claude Code kept has the song’s own id', async () => {
  const env = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = root;
  try {
    const folder = path.join(root, 'work');
    const session = '11111111-2222-4333-8444-555555555555';
    const notes = createSoundSongNotes(root);
    const asked = withPins([pinOf('karaoke', KARAOKE_SONG)], 'Tune it');
    const line = (type: string, content: unknown) =>
      JSON.stringify({
        type,
        cwd: folder,
        sessionId: session,
        uuid: type,
        message: { role: type, content },
      });
    fs.mkdirSync(claudeHistoryDir(folder), { recursive: true });
    fs.writeFileSync(
      path.join(claudeHistoryDir(folder), `${session}.jsonl`),
      [
        line('user', notes.hide(asked)),
        line('assistant', [{ type: 'text', text: 'Done.' }]),
      ].join('\n'),
    );
    const read = await loadClaudeHistory(folder, session, notes.show);
    expect(read?.entries[0]).toMatchObject({ kind: 'me', text: asked });
    // The control: as Claude Code kept it, the song is a note.
    const kept = await loadClaudeHistory(folder, session);
    expect(JSON.stringify(kept?.entries)).toMatch(NOTE);
  } finally {
    if (env === undefined) {
      delete process.env.CLAUDE_CONFIG_DIR;
    } else {
      process.env.CLAUDE_CONFIG_DIR = env;
    }
  }
});
