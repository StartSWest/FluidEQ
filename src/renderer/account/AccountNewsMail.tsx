/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import NewsMailCheck from '../plus/NewsMailCheck';
import { usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';

/**
 * Emails of what is new in Plus, in the account panel: a yes given anywhere
 * is taken back here as easily as it was given, without waiting for one of
 * them to arrive. Nothing where the server offers none.
 */
export default function AccountNewsMail() {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  if (!trial?.mail) {
    return null;
  }
  return (
    <div className="account-news-mail">
      <NewsMailCheck place="account" label={t('plusNews.mailPlus')} />
      <p className="account-news-mail__hint">{t('plusNews.mailHint')}</p>
    </div>
  );
}
