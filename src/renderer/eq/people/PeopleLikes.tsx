/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';

interface IPeopleLikesProps {
  count: number;
  /** The notes' pill, as against the tile's inline count. */
  isPill?: boolean;
}

/**
 * A shared preset's likes: a heart and the number, in the Preset layer's
 * violet. Named in full for a screen reader and the pointer — what a like is
 * (a rating of four or five stars) is said there, because the stars are
 * where a like comes from.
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
      <MenuIcon name="support" className="people-likes__heart" />
      <span aria-hidden="true">{number}</span>
    </span>
  );
};

export default PeopleLikes;
