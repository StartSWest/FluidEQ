/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import {
  isSongSetId,
  readSongSet,
  songSetId,
  type ISoundSongSet,
} from '../../common/soundChat/soundSongSet';
import writeFileAtomically from '../atomicWrite';

/**
 * The sets of songs Tune with AI was asked to tune (`soundSongSet.ts`), each
 * under its short id, in one small file beside the tunings' folders. The pin
 * names the set by that id, so a conversation come back to - after a
 * restart, from Past chats - still measures, and still keeps for, the same
 * songs.
 */

const FILE = 'song-sets.json';
/** Most sets kept: past it the oldest asked for goes. */
const MOST = 300;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const createSoundSongSets = (
  folder: string,
  logger?: { warn(message: string): void },
) => {
  const file = path.join(folder, FILE);
  let sets: Map<string, ISoundSongSet> | undefined;

  /** The file, read once; a file that is not ours is no sets at all. */
  const known = (): Map<string, ISoundSongSet> => {
    if (sets) {
      return sets;
    }
    sets = new Map();
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      // None asked for yet.
      return sets;
    }
    const kept = isRecord(raw) && isRecord(raw.sets) ? raw.sets : {};
    Object.entries(kept).forEach(([id, value]) => {
      const set = readSongSet(value);
      if (set && isSongSetId(id)) {
        sets?.set(id, set);
      }
    });
    return sets;
  };

  return {
    /** The set kept, under its id: the same set always has the same one. */
    put: (raw: unknown): string | undefined => {
      const set = readSongSet(raw);
      if (!set) {
        return undefined;
      }
      const id = songSetId(set);
      const all = known();
      // Asked for again, it is the newest: the oldest go first.
      all.delete(id);
      all.set(id, set);
      [...all.keys()].slice(0, Math.max(0, all.size - MOST)).forEach((old) => {
        all.delete(old);
      });
      try {
        fs.mkdirSync(folder, { recursive: true });
        writeFileAtomically(
          file,
          JSON.stringify({ sets: Object.fromEntries(all) }),
        );
      } catch (error) {
        logger?.warn(`A set of songs to tune was not kept: ${String(error)}`);
      }
      return id;
    },
    read: (id: unknown): ISoundSongSet | undefined =>
      typeof id === 'string' ? known().get(id) : undefined,
  };
};

export type TSoundSongSets = ReturnType<typeof createSoundSongSets>;
