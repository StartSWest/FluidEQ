/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';

/**
 * Where Get Plus stands while a checkout this account paid is being
 * confirmed (`plusConfirming`): the one line every place says instead of
 * offering Plus again, so nobody pays twice (Ivan, 2026-11-30: "when waiting
 * we need to display that in all get plus so user dont attempt to purchase
 * twice"). The store's own status line and spinner, as the Get Plus sheet
 * says its wait.
 */
export default function PlusConfirming({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p
      className={`store-status plus-confirming${className ? ` ${className}` : ''}`}
      role="status"
    >
      <span className="store-status__spinner" aria-hidden="true" />
      {t('subscription.status.waiting')}
    </p>
  );
}
