/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { LIBRARY_ROOMS } from '../../../common/dsp/recordedRooms';
import {
  ROOM_SPEAKER_NAMES,
  roomRecordingKey,
} from '../../../common/dsp/roomRecording';
import { openRoom } from '../../../main/rooms/openRoom';
import {
  keepOwnRoom,
  listOwnRooms,
  ownRoomPath,
  removeOwnRoom,
} from '../../../main/rooms/ownRooms';

let dir = '';
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-rooms-'));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

/** A 32-bit float WAV, one frame of silence and then each channel's level. */
const writeWav = (name: string, levels: number[]): string => {
  const data = Buffer.alloc(levels.length * 8);
  levels.forEach((level, at) =>
    data.writeFloatLE(level, (levels.length + at) * 4),
  );
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(3, 20);
  head.writeUInt16LE(levels.length, 22);
  head.writeUInt32LE(48000, 24);
  head.writeUInt32LE(48000 * levels.length * 4, 28);
  head.writeUInt16LE(levels.length * 4, 32);
  head.writeUInt16LE(32, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([head, data]));
  return file;
};

const opened = async (picked: string[]) => {
  const room = await openRoom(picked);
  if (typeof room === 'string') {
    throw new Error(room);
  }
  return room;
};

const onWindows = process.platform === 'win32' ? describe : describe.skip;

describe('opening what a listener picked', () => {
  it('reads two files and their folder alike', async () => {
    const left = writeWav('Studio_B/A-30.wav', [0.9, 0.3]);
    const right = writeWav('Studio_B/A30.wav', [0.3, 0.9]);
    fs.writeFileSync(path.join(dir, 'Studio_B', 'notes.pdf'), 'x');
    const two = await opened([left, right]);
    const folder = await opened([path.dirname(left)]);
    expect(folder.name).toBe('Studio B');
    expect(folder.layout.speakers).toEqual(two.layout.speakers);
  });

  // Equalizer APO's own paths, a drive's: it runs on Windows alone.
  onWindows('from a recipe', () => {
    it('reads the config beside them as the files themselves', async () => {
      const left = writeWav('Studio_B/A-30.wav', [0.9, 0.3]);
      const right = writeWav('Studio_B/A30.wav', [0.3, 0.9]);
      const config = path.join(dir, 'config.txt');
      fs.writeFileSync(
        config,
        `Copy: A=L B=L D=R E=R
Channel: A B
Convolution: Studio_B\\A-30.wav
Channel: D E
Convolution: Studio_B\\A30.wav
Copy: L=A+D R=B+E`,
      );
      const recipe = await opened([config]);
      const two = await opened([left, right]);
      expect(recipe.name).toBe('config');
      expect(recipe.layout.speakers).toEqual(two.layout.speakers);
    });
  });

  it('says what is missing', async () => {
    expect(await openRoom([])).toBe('no-files');
    fs.mkdirSync(path.join(dir, 'empty'));
    expect(await openRoom([path.join(dir, 'empty')])).toBe('no-files');
    expect(await openRoom([writeWav('mono.wav', [1])])).toBe('one-ear');
    fs.writeFileSync(path.join(dir, 'a.exe'), 'x');
    expect(
      await openRoom([path.join(dir, 'a.exe'), path.join(dir, 'b.wav')]),
    ).toBe('missing-file');
  });
});

describe('the rooms a listener keeps', () => {
  const bring = async (name: string, level = 0.9, ownEars = false) => {
    const { layout } = await opened([
      writeWav('l.wav', [level, 0.3]),
      writeWav('r.wav', [0.3, level]),
    ]);
    return keepOwnRoom(dir, layout, { name, ownEars });
  };

  it('keeps a room after its files are gone, and the same one once', async () => {
    const first = await bring('  Mine  ');
    await bring('Another', 0.8, true);
    await bring('Mine again');
    expect(listOwnRooms(dir)).toEqual([
      expect.objectContaining({ name: 'Another', ownEars: true }),
      {
        key: first.key,
        name: 'Mine again',
        speakers: ['FL', 'FR'],
        ownEars: false,
      },
    ]);
    expect(fs.readdirSync(path.join(dir, 'rooms')).sort()).toHaveLength(3);
  });

  it('forgets a room and its file, and nothing outside its folder', async () => {
    const room = await bring('Mine');
    const outside = path.join(dir, 'keep.fqroom');
    fs.writeFileSync(outside, 'x');
    await removeOwnRoom(dir, room.key);
    expect(fs.existsSync(outside)).toBe(true);
    expect(listOwnRooms(dir)).toEqual([]);
    expect(fs.readdirSync(path.join(dir, 'rooms'))).toEqual(['rooms.json']);
  });

  it('shows only rooms that are whole', async () => {
    const room = await bring('Mine');
    const list = path.join(dir, 'rooms', 'rooms.json');
    const kept = JSON.parse(fs.readFileSync(list, 'utf8'));
    fs.writeFileSync(
      list,
      JSON.stringify([
        ...kept,
        { ...kept[0], key: '../../x' },
        { ...kept[0], key: 12 },
        7,
        null,
      ]),
    );
    expect(listOwnRooms(dir)).toHaveLength(1);
    fs.rmSync(ownRoomPath(dir, room.key));
    expect(listOwnRooms(dir)).toEqual([]);
  });
});

describe('the Room library', () => {
  it.each(LIBRARY_ROOMS.map((room) => [room.name, room] as const))(
    '%s is shipped as it is listed, and credited',
    (_, room) => {
      const assets = path.join(__dirname, '../../../../assets/room/recorded');
      const bytes = fs.readFileSync(path.join(assets, `${room.key}.fqroom`));
      expect(roomRecordingKey(bytes)).toBe(room.key);
      const [rate, taps, mask] = [12, 16, 20].map((at) =>
        bytes.readUInt32LE(at),
      );
      const speakers = ROOM_SPEAKER_NAMES.filter(
        (_, at) => Math.floor(mask / 2 ** at) % 2 === 1,
      );
      expect([...speakers].sort()).toEqual(Object.keys(room.speakers).sort());
      expect(bytes).toHaveLength(24 + speakers.length * 2 * taps * 4);
      expect(taps / rate).toBeGreaterThan(room.decayS);
      const licences = fs.readFileSync(
        path.join(assets, 'LICENSES.md'),
        'utf8',
      );
      expect(licences).toContain(`\`${room.key}\``);
      expect(licences).toContain(room.sourceUrl);
      expect(room.licence).toMatch(/^(CC BY(-SA)? 4\.0|Apache 2\.0)$/);
    },
  );
});
