/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { TranslationKey } from '../../../common/i18n';
import MenuIcon, { type MenuIconName } from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';

/**
 * The rest of a release on a page of its own, a line and its glyph each: a
 * list under a part's last picture took the picture's room, and the more
 * there was to say the smaller the picture got.
 */
export default function MoreSlide({
  kicker,
  lines,
  after,
}: {
  kicker: TranslationKey;
  lines: readonly (readonly [MenuIconName, TranslationKey])[];
  /** What closes the page under the list: the sound's way to the free week. */
  after?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="tour-slide tour-more">
      <header className="tour-lit__name">
        <span className="tour-slide__kicker">{t(kicker)}</span>
        <h3 className="tour-slide__title">{t('tour.v27.more.title')}</h3>
      </header>
      <ul className="tour-more__list">
        {lines.map(([icon, line]) => (
          <li key={line}>
            <MenuIcon name={icon} />
            <span>{t(line)}</span>
          </li>
        ))}
      </ul>
      {after}
    </div>
  );
}
