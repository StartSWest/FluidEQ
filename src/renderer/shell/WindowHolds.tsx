/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The holds the window's own work puts on its page (`useWindowHold.ts`,
 * `common/windowHold.ts`), for what is read off the window's stores. What is
 * known only where it happens holds the page from there: the capture taken as
 * work (`useLiveOutputSpectrum.ts`), the desk lights
 * (`DynamicLightingLoop.tsx`), Share Audio's links (`RemoteAudioContext.tsx`)
 * and the Karaoke Maker's models (`useMakerJobControls.ts`). Renders nothing.
 *
 * And the page's first word to main, said after everything mounted before it
 * has registered its own holds: effects run in the order things are mounted,
 * and this is mounted last.
 *
 * NOT BEFORE WHAT THE HOLDS ARE READ FROM HAS ARRIVED. The window's state and
 * the list of kept sounds come from main a moment after the page is up, and a
 * page that said "nothing holds me" before them would be let go from under an
 * Auto normalize or a song's sound it had not heard of yet: a FluidEQ that
 * starts in the tray is put away from its first line. Until then main counts
 * the page as loading, which holds it (`main/windowUnload.ts`).
 */
import { useEffect } from 'react';
import { usePlaybackOwner } from '../audio/playbackOwner';
import { useSongSoundIndex } from '../audio/songSoundIndex';
import { useSongSoundParts } from '../audio/songSoundSession';
import { useGameProfiles, useGamesEnabled } from '../games/useGameSound';
import { useSmartEq } from '../soundChat/smartEqStore';
import { useStudioChatWorkOf } from '../studio/chat/studioChatStore';
import { useContinuousEq } from '../utils/continuousEq';
import { useFluidEqShell } from '../utils/FluidEqContext';
import { announceWindowHolds, useWindowHold } from './useWindowHold';

/** Every chat there is: the Studio's by project, Tune with AI's by tuning. */
const anyChat = () => true;

export default function WindowHolds() {
  const owner = usePlaybackOwner();
  const gamesEnabled = useGamesEnabled();
  const games = useGameProfiles();
  const isSmartEqRunning = useContinuousEq();
  const kept = useSongSoundIndex();
  const parts = useSongSoundParts();
  const chatWork = useStudioChatWorkOf(anyChat);
  const smartPhase = useSmartEq().run?.phase;
  const { isLoading } = useFluidEqShell();
  const hasArrived = !isLoading && kept.index !== undefined;

  // Playing, and not paused: each of the two keeps its own place and is
  // back at it when the page is (`common/outOfSight.ts`).
  useWindowHold('player', owner === 'media' || owner === 'karaoke');
  useWindowHold('library', owner === 'library');
  useWindowHold('games', gamesEnabled && games.length > 0);
  useWindowHold('smart-eq', isSmartEqRunning);
  useWindowHold(
    'songs',
    (parts.songs && kept.songs.size > 0) ||
      (parts.albums && kept.albums.size > 0),
  );
  // Heard here from another computer: the sound is its link's.
  useWindowHold('share-audio', owner === 'remote');
  useWindowHold(
    'chat',
    chatWork === 'working' ||
      chatWork === 'waiting' ||
      smartPhase === 'measuring' ||
      smartPhase === 'building' ||
      smartPhase === 'checking',
  );
  useEffect(() => {
    if (hasArrived) {
      announceWindowHolds();
    }
  }, [hasArrived]);
  return null;
}
