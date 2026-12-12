/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';

/**
 * Scenes' Create scene, beside the gallery's bar: the way to the Studio, which
 * has no row of its own in the Store's rail. One button for the gallery and
 * the Help's drawing of it, so the picture cannot show another.
 */
export default function CreateSceneButton({
  onCreate,
}: {
  onCreate: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="button small subtle gallery-create"
      title={t('lookStore.scenes.createHint')}
      onClick={onCreate}
    >
      <Glyph name="studio" />
      {t('lookStore.scenes.create')}
    </button>
  );
}
