/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DatabaseSync } from 'node:sqlite';
import type { ILibraryTrack } from '../../../common/library/types';
import { SCHEMA } from '../../../main/library/libraryStoreSchema';
import { createSongWaveStore } from '../../../main/library/songWaveStore';
import { createSongWaves } from '../../../main/library/songWaves';
import waveBytes from '../../utils/songWaveBytes';

const wave = (peak: number, columns = 4) =>
  waveBytes({
    lanes: [Array.from({ length: columns }, () => [peak, peak] as const)],
  });

const song = (id: string, kind: ILibraryTrack['kind'] = 'audio') =>
  ({ id, path: `C:\\Music\\${id}.flac`, kind }) as ILibraryTrack;

let database: DatabaseSync;
beforeEach(() => {
  database = new DatabaseSync(':memory:');
  database.exec(SCHEMA);
});
afterEach(() => database.close());

const kept = () =>
  database
    .prepare('SELECT track_id FROM track_waves ORDER BY track_id')
    .all()
    .map((row) => row.track_id);

describe('the waves kept beside the songs', () => {
  const file = { trackId: 'a', sizeBytes: 10, mtimeMs: 20.5 };

  it('finds a song’s by its file, and nothing once the file is another', () => {
    const store = createSongWaveStore(database);
    store.keep(file, wave(7), 1);
    expect(store.find(file, 2)).toEqual(wave(7));
    expect(store.find({ ...file, mtimeMs: 21 }, 2)).toBeUndefined();
    expect(store.find({ ...file, sizeBytes: 11 }, 2)).toBeUndefined();
    // Read again, it takes the old one's place.
    store.keep({ ...file, sizeBytes: 11 }, wave(9), 3);
    expect(kept()).toEqual(['a']);
    expect(store.find(file, 4)).toBeUndefined();
  });

  it('keeps to its size, letting go of what was not played for longest', () => {
    const size = wave(1).length;
    const store = createSongWaveStore(database, size * 2);
    store.keep({ ...file, trackId: 'a' }, wave(1), 1);
    store.keep({ ...file, trackId: 'b' }, wave(1), 2);
    // Played again: `b` is now the one longest unused.
    store.find({ ...file, trackId: 'a' }, 3);
    store.keep({ ...file, trackId: 'c' }, wave(1), 4);
    expect(kept()).toEqual(['a', 'c']);
  });
});

describe('the song the bar shows', () => {
  const setUp = () => {
    const reads: {
      path: string;
      signal: AbortSignal;
      answer: (bytes: Uint8Array | undefined) => void;
    }[] = [];
    let mtimeMs = 1;
    const songs = new Map([
      ['a', song('a')],
      ['b', song('b')],
      ['film', song('film', 'video')],
    ]);
    const waves = createSongWaves({
      track: (id) => songs.get(id),
      fileState: async (path) =>
        path.includes('gone') ? undefined : { sizeBytes: 1, mtimeMs },
      read: (path, signal) =>
        new Promise((resolve) => {
          reads.push({ path, signal, answer: resolve });
          signal.addEventListener('abort', () => resolve(undefined));
        }),
      store: createSongWaveStore(database),
      now: () => 1,
    });
    /** Until the file has been looked at and its reading begun. */
    const begun = async (count: number) => {
      while (reads.length < count) {
        // eslint-disable-next-line no-await-in-loop -- one turn of the queue at a time, until the read is asked for
        await Promise.resolve();
      }
    };
    return {
      waves,
      reads,
      begun,
      change: () => {
        mtimeMs += 1;
      },
    };
  };

  it('is read once, and found the next time it plays', async () => {
    const { waves, reads, begun } = setUp();
    const first = waves.show('a');
    // The other bar, showing the same song.
    const second = waves.show('a');
    await begun(1);
    reads[0].answer(wave(5));
    expect(await first).toEqual(wave(5));
    expect(await second).toEqual(wave(5));
    await waves.show(undefined);
    expect(await waves.show('a')).toEqual(wave(5));
    expect(reads).toHaveLength(1);
  });

  it('is given up at once for the next one, and nothing of it is kept', async () => {
    const { waves, reads, begun } = setUp();
    const first = waves.show('a');
    await begun(1);
    const second = waves.show('b');
    expect(reads[0].signal.aborted).toBe(true);
    expect(await first).toBeUndefined();
    await begun(2);
    expect(reads[1].signal.aborted).toBe(false);
    reads[1].answer(wave(6));
    expect(await second).toEqual(wave(6));
    expect(kept()).toEqual(['b']);
  });

  it('is given up when the bar shows none', async () => {
    const { waves, reads, begun } = setUp();
    const first = waves.show('a');
    await begun(1);
    await waves.show(undefined);
    expect(reads[0].signal.aborted).toBe(true);
    expect(await first).toBeUndefined();
  });

  it('is read again when its file has changed', async () => {
    const { waves, reads, begun, change } = setUp();
    const first = waves.show('a');
    await begun(1);
    reads[0].answer(wave(5));
    await first;
    await waves.show(undefined);
    change();
    const again = waves.show('a');
    await begun(2);
    reads[1].answer(wave(8));
    expect(await again).toEqual(wave(8));
  });

  it('is nothing for a video, a song it does not know or one it cannot read', async () => {
    const { waves, reads, begun } = setUp();
    expect(await waves.show('film')).toBeUndefined();
    expect(await waves.show('nobody')).toBeUndefined();
    expect(reads).toHaveLength(0);
    const broken = waves.show('a');
    await begun(1);
    reads[0].answer(undefined);
    expect(await broken).toBeUndefined();
    expect(kept()).toEqual([]);
  });
});
