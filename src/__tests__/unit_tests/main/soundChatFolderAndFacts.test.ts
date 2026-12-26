/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * Two things a Tune with AI chat lost on its way to an answer (2026-12-18):
 * the folder its Claude Code's brief is written to, named for a YouTube
 * song's whole key and so longer than Windows lets a folder's name be, and
 * what its conversation had measured, held in memory alone and gone with a
 * restart of main.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { SOUND_CHAT_KEY } from '../../../common/soundChat/soundChat';
import {
  soundChatKeyOf,
  soundRecordOfPin,
} from '../../../common/soundChat/soundChatKeys';
import chatFolderName from '../../../main/studioChat/chatFolderName';
import createSoundFacts from '../../../main/soundChat/soundFacts';

/** The id the pin of the song in that chat carried, as it was sent. */
const YOUTUBE_SONG_ID =
  'x6d656469613a68747470733a2f2f7777772e796f75747562652e636f6d2f77617463683f6c6973743d524466355f776e386d65786d4d26763d785f52595a734f66704b5923696c6c69742028ec9584ec9dbceba6bf29206e6f74206375746520616e796d6f7265206f6666696369616c206d761f494c4c49542028ec9584ec9dbceba6bf2920274e4f54204355544520414e594d4f5245e28099204f6666696369616c204d561f48594245204c4142454c53';

/** Windows' limit on one name in a path. */
const NAME_MOST = 255;

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sound-facts-'));

describe("a chat's folder name", () => {
  const key = soundChatKeyOf(
    soundRecordOfPin({ kind: 'playing', id: YOUTUBE_SONG_ID }),
  );

  it("is that chat's folder, and fits a folder name on Windows", () => {
    expect(chatFolderName(key)).toBe('fluideq%3Asound-record-abd1274247c4c775');
    expect(chatFolderName(key).length).toBeLessThanOrEqual(NAME_MOST);
    // Control: named for its whole key, as the brief's folder was, it does
    // not fit, and Windows refuses to make it.
    expect(encodeURIComponent(key).length).toBeGreaterThan(NAME_MOST);
  });

  it("keeps a scene's and the general tuning's folders where they always were", () => {
    expect(chatFolderName('lake scene')).toBe('lake%20scene');
    expect(chatFolderName(SOUND_CHAT_KEY)).toBe('fluideq%3Asound');
  });

  it('can be made where the whole key cannot', () => {
    const root = tmp();
    try {
      fs.mkdirSync(path.join(root, chatFolderName(key)));
      expect(() =>
        fs.mkdirSync(path.join(root, encodeURIComponent(key))),
      ).toThrow();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('what a tuning has measured and heard', () => {
  it('outlives main: a tuning made again from the same file still knows it', () => {
    const root = tmp();
    try {
      const file = path.join(root, 'facts', 'record-1.json');
      const before = createSoundFacts(file);
      before.noteMeasured();
      const after = createSoundFacts(file);
      expect(after.measured()).toBe(true);
      expect(after.heard()).toBe(false);
      // Control: another tuning's file knows nothing of it.
      expect(
        createSoundFacts(path.join(root, 'facts', 'record-2.json')).measured(),
      ).toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('is forgotten with the conversation, for the next start too', () => {
    const root = tmp();
    try {
      const file = path.join(root, 'facts', 'record-1.json');
      const facts = createSoundFacts(file);
      facts.noteHeard();
      expect(createSoundFacts(file).heard()).toBe(true);
      facts.forget();
      expect(facts.heard()).toBe(false);
      expect(createSoundFacts(file).heard()).toBe(false);
      expect(fs.existsSync(file)).toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
