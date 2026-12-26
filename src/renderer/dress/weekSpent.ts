/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import type { TTrialSpent } from 'common/plusTrial';

/** What the panel says to an account with no free week left. */
const WEEK_SPENT: Record<
  TTrialSpent,
  { title: TranslationKey; body: TranslationKey }
> = {
  ended: {
    title: 'subscription.trial.endedTitle',
    body: 'subscription.trial.endedBody',
  },
  had: { title: 'dress.had.title', body: 'dress.had.body' },
};

export default WEEK_SPENT;
