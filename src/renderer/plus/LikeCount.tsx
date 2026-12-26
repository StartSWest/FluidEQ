/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';

/** A heart and how many like it, as a language writes a short number. */
export default function LikeCount({ likes }: { likes: number }) {
  const { locale } = useTranslation();
  return (
    <>
      <Glyph name="heart" />
      <span className="gallery-like__count">
        {new Intl.NumberFormat(locale, { notation: 'compact' }).format(likes)}
      </span>
    </>
  );
}
