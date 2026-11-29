/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { karaokeLyricsTranslationOptions } from '../karaoke/karaokeLyricsTranslation';
import { useTranslation } from '../utils/I18nContext';
import Dropdown from '../widgets/Dropdown';
import type { ILyricsTranslation } from './useLyricsTranslation';

/**
 * The song's lyrics language, in the Lyrics tab's foot beside the file the
 * words came from: the original as recorded, then each language the Karaoke
 * Maker keeps for the song, by its own name — the stage's choice, kept for
 * the song (`songLanguageChoice.ts`). One press to open, one to pick.
 *
 * In the foot and not floated over the lines as the stage's chip is: in a
 * pane this narrow a chip at a corner of the lines covered the end of the
 * line passing under it. It wears the Library's quiet dropdown face, the one
 * a video's subtitle language wore in this same row.
 */
const LibraryLyricsLanguage = ({
  translation,
}: {
  translation: ILyricsTranslation;
}) => {
  const { t } = useTranslation();
  if (!translation.languages.length) {
    return null;
  }
  return (
    <div className="library-lyrics__language">
      <Dropdown
        name={t('karaoke.translation.picker')}
        options={karaokeLyricsTranslationOptions(
          translation.originalLanguage,
          translation.languages,
          t('karaoke.translation.original'),
        )}
        value={translation.language}
        isDisabled={false}
        placement="up"
        // Sized by the language names it lists, never the trigger's width.
        menuClassName="language-picker-menu"
        handleChange={translation.choose}
      />
    </div>
  );
};

export default LibraryLyricsLanguage;
