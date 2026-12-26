/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import log from 'electron-log/renderer';
import type { ISongIdentity } from '../../common/songIdentity';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import { songsOfKept, type TSoundKeepFor } from './soundKeepFor';

/**
 * Whether a tuning's record is the one playing: `here` while a song of it
 * plays, `away` while another record does, `none` while nothing FluidEQ can
 * name plays. A set's songs not read yet count as `here`: nothing is said
 * about another record before it is known to be one.
 */
export type TRecordPlaying = 'here' | 'away' | 'none';

/** A Library song's identity key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

export const recordPlaying = (
  record: TSoundKeepFor,
  identity: ISongIdentity | undefined,
  setSongs: ReadonlySet<string> | undefined,
): TRecordPlaying => {
  if (!identity) {
    return 'none';
  }
  let isHere: boolean;
  if (record.kind === 'album') {
    isHere = identity.albumKey === record.key;
  } else if (record.kind === 'songs') {
    isHere =
      setSongs === undefined ||
      (identity.key.startsWith(LIBRARY_KEY) &&
        setSongs.has(identity.key.slice(LIBRARY_KEY.length)));
  } else if (record.kind === 'played') {
    isHere = identity.key === record.identity.key;
  } else {
    isHere = identity.key === `${LIBRARY_KEY}${record.trackId}`;
  }
  return isHere ? 'here' : 'away';
};

/** `recordPlaying` for what plays now; `here` for a tuning with no record. */
const useRecordPlaying = (
  record: TSoundKeepFor | undefined,
): TRecordPlaying => {
  const { identity } = useNowPlayingIdentity();
  // A set's songs, read once per set: whether one of them plays. Read by
  // the set's id, not by the record, which callers build afresh each render.
  const set = record?.kind === 'songs' ? record : undefined;
  const setId = set?.setId;
  const [setSongs, setSetSongs] = useState<{
    setId: string;
    songs: ReadonlySet<string>;
  }>();
  useEffect(() => {
    if (!set) {
      return undefined;
    }
    let isCurrent = true;
    songsOfKept(set)
      .then((ids) => {
        if (isCurrent) {
          setSetSongs({ setId: set.setId, songs: new Set(ids) });
        }
        return undefined;
      })
      .catch((error: unknown) =>
        log.error('The songs of a tuning could not be read', error),
      );
    return () => {
      isCurrent = false;
    };
    // Read again for another set only: `set` is a new object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId]);
  if (!record) {
    return 'here';
  }
  return recordPlaying(
    record,
    identity,
    setSongs && setSongs.setId === setId ? setSongs.songs : undefined,
  );
};

export default useRecordPlaying;
