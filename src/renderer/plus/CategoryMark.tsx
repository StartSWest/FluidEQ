/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusCategory } from 'common/plusGallery';
import PAINTINGS from './categoryPaintings';

/**
 * A category's mark: a wallpaper in miniature (`categoryPaintings.tsx`).
 * Twenty-two names in one panel are a wall of text; twenty-two little
 * pictures are found at a glance (the gallery's category panel, Ivan,
 * 2026-12-16: "better categories filter like the ones with icons we have in
 * wallpapers"). Decorative: the control that holds it carries the name.
 */
export default function CategoryMark({
  category,
  className = 'category-mark',
}: {
  category: TPlusCategory;
  className?: string;
}) {
  const { sky, scene } = PAINTINGS[category];
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ background: `linear-gradient(180deg, ${sky[0]}, ${sky[1]})` }}
    >
      <svg viewBox="0 0 48 30" preserveAspectRatio="xMidYMid slice">
        {scene}
      </svg>
    </span>
  );
}
