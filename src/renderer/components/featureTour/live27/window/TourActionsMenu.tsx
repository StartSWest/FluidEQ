/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import { PRODUCT_NAME } from '../../../../../common/branding';
import Chevron from '../../../../icons/Chevron';
import MenuIcon, { type MenuIconName } from '../../../../icons/MenuIcon';
import { useTranslation } from '../../../../utils/I18nContext';
import '../../../../styles/ActionsMenu.scss';

const PULSE = 'M4 12h3l2-6 4 12 2-6h5';

/**
 * The menu at the top of the window, as `ActionsMenu` draws it: that one
 * acts on the listener's own engine, settings and window. `look` is its
 * second column, how the window looks.
 */
export default function TourActionsMenu({ look }: { look: ReactNode }) {
  const { t } = useTranslation();
  const row = (icon: MenuIconName, words: string) => (
    <button type="button" className="workspace-header__menu-item">
      <MenuIcon name={icon} />
      {words}
    </button>
  );
  return (
    <div className="workspace-header__menu actions-menu__panel">
      <div className="actions-menu__columns">
        <div className="actions-menu__column">
          <button type="button" className="actions-menu__engine">
            <span className="actions-menu__badge" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={PULSE} />
              </svg>
              <span className="status-dot" />
            </span>
            <span className="actions-menu__engine-text">
              <span className="actions-menu__engine-title">FluidEQ Engine</span>
              <span className="actions-menu__engine-detail">
                {t('app.status.ready')}
              </span>
            </span>
            <Chevron className="actions-menu__engine-go" />
          </button>
          {row('wrench', t('app.menu.fixAudio'))}
          {row('restart', t('app.menu.restartAudio'))}
          {row('power', t('app.menu.engineKey'))}
          <hr className="actions-menu__rule" />
          {row('import', t('app.menu.importEq'))}
          {row('convolution', t('app.menu.importConvolution'))}
          <hr className="actions-menu__rule" />
          {row('chip', t('app.processes.menu'))}
          {row('reset', t('app.menu.resetSettings'))}
          {row(
            'download',
            t('app.menu.reinstallApp', { product: PRODUCT_NAME }),
          )}
          <hr className="actions-menu__rule" />
          {row('support', t('app.menu.support'))}
        </div>
        <div className="actions-menu__column is-look">{look}</div>
      </div>
    </div>
  );
}
