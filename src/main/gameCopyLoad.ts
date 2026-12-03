/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import foldGameBands from '../common/dsp/gameCurveFold';
import { doesPresetExist, fetchPreset, savePreset } from './flush';
import { gameCopyAsItLoads, gameCopyName, gameOriginName } from './gameSound';

/**
 * A game's two files made what every game's copy holds as it loads
 * (`gameCopyAsItLoads`): Game mode on, and its own bands and Tone in its
 * curve, where the Gaming Lab shows and edits them (Ivan, 2026-12-02, "One
 * Curve filter": the Lab's EQ part is gone, and bands already added to a game
 * move into its curve so nothing is lost).
 *
 * The copy as it was made is folded the same way, because "tuned" is measured
 * against it part by part (`tunedGameParts`): folded alone, the copy's curve
 * and bands both differed from it, and a game nobody had touched since the
 * change was called tuned in two places.
 *
 * True when the copy itself changed, so a copy already playing is played
 * again from its file: the live sound is the copy as it was, and its next
 * write would put back what was just moved.
 */
const settleGameCopyFiles = async (
  gameId: string,
  dir: string,
): Promise<boolean> => {
  const copy = gameCopyName(gameId);
  const origin = gameOriginName(gameId);
  const settled = gameCopyAsItLoads(fetchPreset(copy, dir));
  const originFolded = doesPresetExist(origin, dir)
    ? foldGameBands(fetchPreset(origin, dir))
    : undefined;
  await Promise.all([
    settled ? savePreset(copy, settled, dir, 'game-load') : undefined,
    originFolded
      ? savePreset(origin, originFolded, dir, 'game-load')
      : undefined,
  ]);
  return settled !== undefined;
};

export default settleGameCopyFiles;
