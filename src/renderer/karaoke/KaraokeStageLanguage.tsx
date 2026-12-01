/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IKaraokeSong } from '../../common/karaoke/types';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import Dropdown from '../widgets/Dropdown';
import {
  karaokeLyricsTranslationOptions,
  useKaraokeLyricsTranslationSelection,
} from './karaokeLyricsTranslation';

/**
 * The language the stage shows the words in, in the stage's bar beside what
 * it shows and what stands behind it (Ivan, 2026-11-29: "put that on top
 * ... in the bar"): the original as recorded, then each language the Karaoke
 * Maker keeps for the song by its own name. One press to open, one to pick,
 * while singing. The choice is kept for the song (`songLanguageChoice.ts`)
 * and the words below read the same one. Nothing is drawn for a song with
 * no other language.
 */
const KaraokeStageLanguage = ({ song }: { song: IKaraokeSong }) => {
  const { t } = useTranslation();
  const {
    originalLanguage,
    translations,
    translationLanguage,
    setTranslationLanguage,
  } = useKaraokeLyricsTranslationSelection(song);
  if (!translations.length) {
    return null;
  }
  return (
    <div className="karaoke-stage-bar__language">
      <Dropdown
        name={t('karaoke.translation.picker')}
        // The globe names the control, and stays when a narrow bar folds
        // the language's name away, as it folds the Maker's label
        // (`_karaokeStage.scss`).
        leading={<MenuIcon name="language" className="karaoke-button__icon" />}
        options={karaokeLyricsTranslationOptions(
          originalLanguage,
          translations,
          t('karaoke.translation.original'),
        ).map((option) => ({
          ...option,
          display: (
            <span className="karaoke-stage-bar__language-name">
              {option.display}
            </span>
          ),
        }))}
        value={translationLanguage}
        isDisabled={false}
        // Sized by the language names it lists, never the trigger's width.
        menuClassName="language-picker-menu"
        handleChange={setTranslationLanguage}
      />
    </div>
  );
};

export default KaraokeStageLanguage;
