/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Dropdown from '../widgets/Dropdown';
import { useTranslation } from '../utils/I18nContext';
import { karaokeLyricsTranslationOptions } from './karaokeLyricsTranslation';

interface ILyricsLanguagePickerProps {
  /** The value that means the song as recorded. */
  originalLanguage: string;
  /** Every other language the song carries. None, and the picker is not drawn. */
  languages: readonly { language: string }[];
  value: string;
  onChange: (language: string) => void;
  /** The chosen language has nothing to show yet: said under the picker. */
  isEmpty?: boolean;
}

/**
 * The song's language, chosen where its words are: a chip at the corner of
 * the lyrics, one press to open and one to pick — never two clicks deep in a
 * menu while somebody is singing. The original first, as recorded, then each
 * language by its own name (`karaokeLanguageName`). Drawn over the Karaoke
 * stage's canvas, on the choice kept for the song (`songLanguageChoice.ts`);
 * the Library's Lyrics tab offers the same choice in its foot
 * (`LibraryLyricsLanguage`).
 */
const LyricsLanguagePicker = ({
  originalLanguage,
  languages,
  value,
  onChange,
  isEmpty = false,
}: ILyricsLanguagePickerProps) => {
  const { t } = useTranslation();
  const hasLanguages = languages.length > 0;
  if (!hasLanguages && !isEmpty) {
    return null;
  }
  return (
    <div className="karaoke-lyrics__translation-picker">
      {hasLanguages && (
        <Dropdown
          name={t('karaoke.translation.picker')}
          options={karaokeLyricsTranslationOptions(
            originalLanguage,
            languages,
            t('karaoke.translation.original'),
          )}
          value={value}
          isDisabled={false}
          placement="up"
          // Sized by the language names it lists, never the chip's width:
          // "As recorded" broke onto two lines in a menu as narrow as "español".
          menuClassName="language-picker-menu"
          handleChange={onChange}
        />
      )}
      {isEmpty && (
        <p className="karaoke-lyrics__translation-empty">
          {t('karaoke.translation.empty')}
        </p>
      )}
    </div>
  );
};

export default LyricsLanguagePicker;
