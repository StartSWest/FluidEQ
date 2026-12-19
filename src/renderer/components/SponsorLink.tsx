/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import '../styles/SponsorLink.scss';

/** The maker's GitHub Sponsors page, which every build offers. */
export const GITHUB_SPONSORS_URL = 'https://github.com/sponsors/StartSWest';

/** Uses the same default-browser route as the existing support links. */
export default function SponsorLink() {
  const { t } = useTranslation();
  return (
    <a
      className="button small subtle support-sponsor"
      href={GITHUB_SPONSORS_URL}
      target="_blank"
      rel="noreferrer noopener"
    >
      <MenuIcon name="support" className="support-sponsor__heart" />
      <span>{t('support.github')}</span>
      <MenuIcon name="external" />
    </a>
  );
}
