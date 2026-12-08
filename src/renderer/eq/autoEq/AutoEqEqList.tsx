/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { searchMatcher, searchTerms } from 'common/searchText';
import { useTranslation } from '../../utils/I18nContext';
import { useSongSoundIndex } from '../../audio/songSoundIndex';
import { useLiveSongSound } from '../../audio/songSoundSession';
import { useSavedEqStates } from '../../audio/savedEqActions';
import AutoEqEqRow from './AutoEqEqRow';
import usePresenceList from '../../utils/usePresenceList';
import { orderSavedEqs, rowStateOf } from './savedEqOrder';

/**
 * Every saved EQ, the one on first and then the newest, each with the panel's
 * own row (Load, Update, Rename, Duplicate, Delete): Manage saved EQs…, in
 * the menu of the saved EQ's name in the bands toolbar (Ivan, 2026-11-20:
 * "put that inside the same save EQ menu"; it moved with loading to the name
 * on 2026-11-27). Narrowed by the search its owner holds.
 */
const AutoEqEqList = ({ search }: { search: string }) => {
  const { t } = useTranslation();
  const { eqs } = useSongSoundIndex();
  const live = useLiveSongSound();
  const states = useSavedEqStates(eqs);
  // The app's one smart search: "jpop" finds J-pop (`common/searchText.ts`).
  const isFound = searchMatcher(search);
  const isSearching = searchTerms(search).length > 0;
  const shown = orderSavedEqs(eqs, states).filter((eq) => isFound(eq.name));
  // A saved EQ added grows into the list, one deleted folds out of it.
  const { rows, onRowAnimationEnd } = usePresenceList(shown, (eq) => eq.id);
  return (
    <ul className="eq-auto-eqs eq-auto-eqs--all">
      {rows.map(({ key, item: eq, phase }) => (
        <AutoEqEqRow
          key={key}
          eq={eq}
          state={rowStateOf(eq, states)}
          canPutOn={!!live}
          phase={phase}
          onAnimationEnd={onRowAnimationEnd(key)}
        />
      ))}
      {shown.length === 0 && (
        <li className="eq-auto-eqs__empty">
          {t(isSearching ? 'autoEq.manage.noMatch' : 'autoEq.eqs.empty')}
        </li>
      )}
    </ul>
  );
};

export default AutoEqEqList;
