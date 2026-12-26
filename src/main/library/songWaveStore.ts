/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The waves already read, kept beside the Library's songs on this computer.
 *
 * A row is a song's wave for one state of its file: its size and the time it
 * was written, the identity a loudness measurement is kept by too. A file that
 * changed finds nothing here, is read again and takes its old row's place.
 *
 * Kept to a size and not to a time, the ones not played for longest going
 * first: a wave is some 4 KB, so the limit is about two thousand songs, and a
 * song that lost its own is a second's reading the next time it plays.
 */
import type { DatabaseSync } from 'node:sqlite';
import { isSongWave } from '../../common/library/songWave';

const MOST_BYTES = 8 * 1024 * 1024;

export interface ISongFile {
  trackId: string;
  sizeBytes: number;
  mtimeMs: number;
}

export interface ISongWaveStore {
  /** The wave of this very file, noted as used `at` that moment. */
  readonly find: (file: ISongFile, at: number) => Uint8Array | undefined;
  readonly keep: (file: ISongFile, wave: Uint8Array, at: number) => void;
}

export const createSongWaveStore = (
  database: DatabaseSync,
  mostBytes: number = MOST_BYTES,
): ISongWaveStore => {
  const select = database.prepare(
    `SELECT wave FROM track_waves
     WHERE track_id = ? AND size_bytes = ? AND mtime_ms = ?`,
  );
  const touch = database.prepare(
    'UPDATE track_waves SET used_at = ? WHERE track_id = ?',
  );
  const insert = database.prepare(
    `INSERT OR REPLACE INTO track_waves
       (track_id, size_bytes, mtime_ms, used_at, wave)
     VALUES (?, ?, ?, ?, ?)`,
  );
  // Newest first, adding up as it goes: whatever starts past the limit goes.
  const trim = database.prepare(
    `DELETE FROM track_waves WHERE track_id IN (
       SELECT track_id FROM (
         SELECT track_id,
                SUM(LENGTH(wave)) OVER (ORDER BY used_at DESC, track_id)
                  AS total
         FROM track_waves
       ) WHERE total > ?
     )`,
  );
  return {
    find: ({ trackId, sizeBytes, mtimeMs }, at) => {
      const kept = select.get(trackId, sizeBytes, mtimeMs)?.wave;
      if (typeof kept !== 'object' || kept === null) {
        return undefined;
      }
      const wave = new Uint8Array(kept);
      // One an older build wrote in a layout this one does not draw is no
      // wave, and the reading that follows takes its place.
      if (!isSongWave(wave)) {
        return undefined;
      }
      touch.run(at, trackId);
      return wave;
    },
    keep: ({ trackId, sizeBytes, mtimeMs }, wave, at) => {
      insert.run(trackId, sizeBytes, mtimeMs, at, wave);
      trim.run(mostBytes);
    },
  };
};
