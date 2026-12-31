/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { usePlaybackOwner } from './playbackOwner';
import { useTransportIdentitySources } from './transportSource';

/**
 * Which of the app's own players are at work: making sound, or between one
 * item and the next.
 *
 * NOT WHO OWNS THE SOUND ALONE. A song that ends gives the sound up before
 * the next one has it (`playbackHandoff.ts`), for as long as the next takes
 * to start, and its player is as much at work then as at any other moment.
 * Read from the owner only, the window put away was let go of in that gap,
 * and the Library stopped after every song (Ivan, 2026-12-27: "ahora las
 * canciones no continúan"). The player says it itself, in what it publishes:
 * playing, or held for what comes next.
 */
const usePlayersAtWork = (): Record<
  'library' | 'karaoke' | 'media',
  boolean
> => {
  const owner = usePlaybackOwner();
  const said = useTransportIdentitySources();
  const isAtWork = (player: 'library' | 'karaoke' | 'media') =>
    owner === player ||
    said[player]?.isPlaying === true ||
    said[player]?.retainWhenHidden === true;
  return {
    library: isAtWork('library'),
    karaoke: isAtWork('karaoke'),
    media: isAtWork('media'),
  };
};

export default usePlayersAtWork;
