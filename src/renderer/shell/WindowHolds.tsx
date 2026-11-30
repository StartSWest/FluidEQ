/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The holds the window's own jobs put on it (`useWindowHold.ts`): a web
 * player or Karaoke playing — their sound comes from this page — the Library
 * playing, whose queue and native host this page drives, and the game
 * profiles while they are on, whose sound this page puts on when a game
 * comes to the front (`useGameSound.ts`). Renders nothing.
 *
 * And the page's first word to main, said once everything mounted before it
 * has registered its own holds: effects run in the order things are mounted,
 * and this is mounted last.
 */
import { useEffect } from 'react';
import { usePlaybackOwner } from '../audio/playbackOwner';
import { useGameProfiles, useGamesEnabled } from '../games/useGameSound';
import { announceWindowHolds, useWindowHold } from './useWindowHold';

export default function WindowHolds() {
  const owner = usePlaybackOwner();
  const gamesEnabled = useGamesEnabled();
  const games = useGameProfiles();
  useWindowHold('player', owner === 'media' || owner === 'karaoke');
  useWindowHold('library', owner === 'library');
  useWindowHold('games', gamesEnabled && games.length > 0);
  useEffect(() => announceWindowHolds(), []);
  return null;
}
