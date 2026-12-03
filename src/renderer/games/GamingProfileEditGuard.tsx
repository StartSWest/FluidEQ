/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import {
  endPresetEditSession,
  usePresetEditSession,
} from '../eq/ownPresets/presetEditSession';
import { useLoadedGame } from './gameSoundStore';

/**
 * Closes a Gaming profile's session once its game's sound is no longer the
 * one on — the game quit and the music came back, or another game's sound
 * was put on — so no bar is left offering to save a copy nobody hears.
 *
 * Closed without putting anything back: by then the sound has moved on, and
 * the rack and layer the session began over were the game's, which written
 * now would land on whatever plays instead. What was shaped stays in that
 * game's copy, as any tuning in the Lab does ("what you change stays with
 * this game"). A press in the Lab — a pick, a reset, Unload — throws the
 * copy away first (`GamingGamePanel`), while its game is still on.
 *
 * Mounted once beside \`PresetEditLive\`, so it holds whichever page is open.
 * Renders nothing.
 */
const GamingProfileEditGuard = () => {
  const session = usePresetEditSession();
  const { gameId } = useLoadedGame();
  const editedGame = session?.gaming?.gameId;
  useEffect(() => {
    if (editedGame !== undefined && editedGame !== gameId) {
      endPresetEditSession();
    }
  }, [editedGame, gameId]);
  return null;
};

export default GamingProfileEditGuard;
