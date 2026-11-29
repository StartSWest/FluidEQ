/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import {
  alignKaraokeTranslationsToLines,
  karaokeSongKeyOfId,
} from '../../common/karaoke/songTranslations';
import { IKaraokeSong } from '../../common/karaoke/types';
import { useKaraokeSongTranslations } from './songTranslationsStore';

/**
 * The song the stage draws, with every language the Maker keeps for it.
 *
 * A song only carried its translations after "Use in player", and only until
 * it was opened again — from the list, from the Library, after a restart —
 * because the song is rebuilt from its files and the files hold one language.
 * So the stage offered no language for a song that had three. The Maker's
 * draft is where they live; laid under the song's own lines here, they are
 * on the stage however the song was opened, and the draft's newest wins over
 * a copy applied earlier. A song with none in its draft keeps whatever it
 * carries.
 */
const useStageTranslations = (
  song: IKaraokeSong | undefined,
): IKaraokeSong | undefined => {
  const translations = useKaraokeSongTranslations(
    song === undefined ? undefined : karaokeSongKeyOfId(song.id),
  );
  return useMemo(() => {
    if (song === undefined || translations === undefined) {
      return song;
    }
    const aligned = alignKaraokeTranslationsToLines(song.lines, translations);
    return aligned.length ? { ...song, translations: aligned } : song;
  }, [song, translations]);
};

export default useStageTranslations;
