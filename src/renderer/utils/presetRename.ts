/* FluidEQ — GPL-3.0-or-later */
import type { TranslationKey } from 'common/i18n/en';
import { isRestrictedPresetName } from 'common/utils';

/**
 * Why a profile name is refused, as the key of the line the name field shows.
 *
 * These were English sentences, shown as written in every language while their
 * translations sat unused in the dictionaries. The field prints whatever
 * `validate` returns, so the sentence is translated where it is shown.
 */
export const PRESET_NAME_ERRORS = {
  EMPTY: 'profiles.error.empty',
  RESTRICTED: 'profiles.error.restricted',
  DUPLICATE: 'profiles.error.duplicate',
} as const satisfies Record<string, TranslationKey>;

/**
 * Why `newName` cannot replace `oldName` among `names`, or nothing when it
 * can. One rule for every place a profile is renamed — the main output's list
 * and a second output's picker — because main refuses the same names
 * (`RENAME_PRESET`), and a field that accepts what main then refuses says
 * nothing about why the name did not change.
 *
 * Duplicates follow the file system, as main's check does: on a case-blind
 * one "apple" → "Apple" is the same profile with new capitals, and "banana"
 * → "Apple" beside an "apple" is taken.
 */
export const presetRenameProblem = (
  oldName: string,
  newName: string,
  names: readonly string[],
  isCaseSensitiveFs: boolean,
): TranslationKey | undefined => {
  if (!newName) {
    return PRESET_NAME_ERRORS.EMPTY;
  }
  const same = isCaseSensitiveFs
    ? (name: string) => name === newName
    : (name: string) =>
        name.toLocaleLowerCase() === newName.toLocaleLowerCase();
  if (names.some((name) => name !== oldName && same(name))) {
    return PRESET_NAME_ERRORS.DUPLICATE;
  }
  if (isRestrictedPresetName(newName)) {
    return PRESET_NAME_ERRORS.RESTRICTED;
  }
  return undefined;
};
