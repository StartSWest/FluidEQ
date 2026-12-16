/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import useDocumentShown from '../utils/useDocumentShown';

/**
 * Scenes' Create scene, at the end of the gallery's search row: the way to the
 * Studio, which has no row of its own in the Store's rail. One button for the
 * gallery and the Help's drawing of it, so the picture cannot show another.
 *
 * It wears Tune with AI's light round its edge (`.button.is-beckoning`; Ivan,
 * 2026-12-16: "a animated border like in dps create with ai thing"), the same
 * way that key does: once each time the gallery opens, then put out on its
 * own animation's end. Lit all the time, that light was found to ask all the
 * time (Ivan, 2026-12-11, of Tune with AI).
 */
export default function CreateSceneButton({
  onCreate,
}: {
  onCreate: () => void;
}) {
  const { t } = useTranslation();
  const isShown = useDocumentShown();
  const [hasBeckoned, setHasBeckoned] = useState(false);
  const isBeckoning = !hasBeckoned && isShown;
  return (
    <button
      type="button"
      className={`button small subtle gallery-create${isBeckoning ? ' is-beckoning is-beckoning-once' : ''}`}
      title={t('lookStore.scenes.createHint')}
      onClick={onCreate}
      onAnimationEnd={(event) => {
        if (
          event.animationName === 'button-beckon-once' ||
          event.animationName === 'button-beckon-fade'
        ) {
          setHasBeckoned(true);
        }
      }}
    >
      <Glyph name="studio" />
      {t('lookStore.scenes.create')}
    </button>
  );
}
