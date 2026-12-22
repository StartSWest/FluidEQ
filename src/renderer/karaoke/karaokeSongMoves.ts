/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  karaokeMakerDraftIdOf,
  karaokeSongKeyOfId,
  karaokeSongKeysNear,
} from '../../common/karaoke/songTranslations';

/**
 * Songs whose file the tag editor wrote while this window was open: each old
 * id and the one it became. What is already on the stage keeps the id it
 * opened with, and what it stores has to go where the next opening looks.
 */
const moves = new Map<string, string>();

export const noteKaraokeSongMove = (from: string, to: string): void => {
  // Undo gives a file its old id back: nothing may still lead away from it.
  moves.delete(to);
  moves.set(from, to);
};

/**
 * The id a song's entry stands under in `stored`: the song's own now, the
 * neighbour an older FluidEQ stored it by, or either as the Maker names it,
 * which is what a song put on from there was stored by. The song's own when
 * there is none.
 */
export const storedKaraokeSongId = (
  songId: string,
  isStored: (id: string) => boolean,
): string => {
  let id = karaokeSongKeyOfId(songId);
  for (let to = moves.get(id); to !== undefined; to = moves.get(id)) {
    id = to;
  }
  const near = karaokeSongKeysNear(id);
  return [...near, ...near.map(karaokeMakerDraftIdOf)].find(isStored) ?? id;
};
