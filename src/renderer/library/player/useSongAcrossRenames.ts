/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef } from 'react';
import {
  currentTrackIdOf,
  type TTrackRenames,
} from '../../../common/library/trackRenames';
import type { ILibraryTrack } from '../../../common/library/types';
import { readDspInputAnalysis, setDspInputAnalysis } from '../../dsp/store';

/**
 * Whether `trackId` is the song `element` already holds, under the id it had
 * before a rename. When it is, every element holding it is told its new id
 * and the measuring shown for it follows it, and nothing is loaded: the
 * loader would start it again from the top.
 *
 * A measuring that was running stops with the old id's load (its cleanup),
 * and is shown as idle rather than left counting; the song is measured at
 * its next play.
 */
export const adoptRenamedSong = (
  elementTracks: Map<HTMLMediaElement, string>,
  element: HTMLMediaElement | undefined,
  trackId: string | undefined,
  renames: ReadonlyMap<string, string>,
): boolean => {
  const held = element ? elementTracks.get(element) : undefined;
  if (
    held === undefined ||
    trackId === undefined ||
    held === trackId ||
    currentTrackIdOf(renames, held) !== trackId
  ) {
    return false;
  }
  elementTracks.forEach((id, other) => {
    if (id === held) {
      elementTracks.set(other, trackId);
    }
  });
  const shown = readDspInputAnalysis();
  if (shown.trackId === held) {
    setDspInputAnalysis(
      shown.status === 'analyzing'
        ? { trackId, status: 'idle', fraction: 0, analysis: shown.analysis }
        : { ...shown, trackId },
    );
  }
  return true;
};

export interface ISongAcrossRenames {
  /** The song on the deck: the one read for its id, or, while its old id
   * reads as gone and its new one is not read yet, the song as it was. */
  track: ILibraryTrack | undefined;
  /**
   * The path the song on the deck had before a tag write renamed it, while
   * it is that song: the engine already plays it from the new name
   * (`deckRelease.ts`), and only has to be told the file moved
   * (`renamedFrom` in `nativeMirrorTypes.ts`).
   */
  renamedFromPath: string | undefined;
}

/**
 * The song playing stays the song playing when a tag write renames it.
 *
 * A rename gives a song a new id, and the player keys everything on the id.
 * Between the Library forgetting the old id and the player reading the new
 * one, the song read as removed, which stops it; and once the new id was
 * read, the player loaded it as a new song, from its start. `renames` holds
 * which id became which, noted before the queue moves.
 */
export const useSongAcrossRenames = (
  read: ILibraryTrack | undefined,
  trackId: string | undefined,
  renames: TTrackRenames,
): ISongAcrossRenames => {
  const lastRef = useRef<ILibraryTrack | undefined>(undefined);
  const renamedRef = useRef<{ id: string; path: string } | undefined>(
    undefined,
  );
  const last = lastRef.current;
  const track =
    read ??
    (trackId !== undefined && renames.has(trackId) && last?.id === trackId
      ? last
      : undefined);
  if (
    track !== undefined &&
    last !== undefined &&
    last.id !== track.id &&
    currentTrackIdOf(renames, last.id) === track.id
  ) {
    renamedRef.current = { id: track.id, path: last.path };
  }
  if (track !== undefined) {
    lastRef.current = track;
  }
  const renamed = renamedRef.current;
  return {
    track,
    renamedFromPath:
      renamed !== undefined && renamed.id === track?.id
        ? renamed.path
        : undefined,
  };
};
