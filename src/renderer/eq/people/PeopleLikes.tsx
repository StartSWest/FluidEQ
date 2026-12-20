/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import ForumGlyph from '../../forum/ForumGlyph';
import { useTranslation } from '../../utils/I18nContext';

interface IPeopleLikesProps {
  count: number;
  /** The notes' pill, as against the tile's inline count. */
  isPill?: boolean;
}

/**
 * A community preset's likes: the Forum's own thumb and the number, in the
 * Preset layer's violet. A like is a 👍 on the preset's forum post — the
 * vote the Forum casts, and the count GitHub's own pages show — and its
 * full label says so, for a screen reader and the pointer.
 */
const PeopleLikes = ({ count, isPill = false }: IPeopleLikesProps) => {
  const { t, locale } = useTranslation();
  const number = new Intl.NumberFormat(locale, {
    notation: count >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(count);
  const label = t('presetCommunity.likes', { count: number });
  return (
    <span
      className={`people-likes${isPill ? ' people-likes--pill' : ''}`}
      title={label}
      role="img"
      aria-label={label}
    >
      <ForumGlyph name="vote" className="people-likes__heart" />
      <span aria-hidden="true">{number}</span>
    </span>
  );
};

export default PeopleLikes;
