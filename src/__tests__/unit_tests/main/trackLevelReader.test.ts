/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { spawn } from 'child_process';
import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import readTrackLevel, {
  parseTrackLevel,
} from '../../../main/library/trackLevelReader';

jest.mock('child_process', () => ({ spawn: jest.fn() }));

/** What `song_level_test.cpp` holds the host to write, byte for byte. */
const WRITTEN =
  '{"integratedLufs":-18.25,"truePeakDbtp":-0.5,' +
  '"maxShortTermLufs":-15.125,"foldTrimDb":-1.5,' +
  '"leadInMs":1000,"endMs":180000}\n';

const LEVEL = {
  version: 3,
  integratedLufs: -18.25,
  truePeakDbtp: -0.5,
  maxShortTermLufs: -15.125,
  foldTrimDb: -1.5,
  edges: { leadInMs: 1000, endMs: 180000 },
};

describe('a song measured by the player’s own program', () => {
  it('is asked for by its path and read as the Library keeps it', async () => {
    const host = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
    });
    (spawn as jest.Mock).mockReturnValue(host);
    const level = readTrackLevel(
      'host.exe',
      'D:\\Music\\Björk 7.1.wav',
      new AbortController().signal,
    );
    host.stdout.on('end', () => host.emit('close', 0));
    host.stdout.end(WRITTEN);
    expect(await level).toEqual(LEVEL);
    expect(host.stdin.read().toString('utf8')).toBe('D:\\Music\\Björk 7.1.wav');
    expect((spawn as jest.Mock).mock.calls[0].slice(0, 2)).toEqual([
      'host.exe',
      ['--song-level', '--parent-pid', String(process.pid)],
    ]);
  });

  it('is nothing from a host built before it could, or with a number missing', () => {
    expect(parseTrackLevel(WRITTEN)).toEqual(LEVEL);
    // It says hello as itself and leaves when its stdin ends.
    expect(parseTrackLevel('\u0007\u0007\u0007')).toBeUndefined();
    expect(parseTrackLevel('')).toBeUndefined();
    expect(parseTrackLevel('null')).toBeUndefined();
    expect(
      parseTrackLevel(WRITTEN.replace('"foldTrimDb":-1.5,', '')),
    ).toBeUndefined();
    expect(parseTrackLevel(WRITTEN.replace('-1.5', '"-1.5"'))).toBeUndefined();
  });
});
