/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { Fragment } from 'react';
import { useTranslation } from '../utils/I18nContext';
import type { ICap, IShownCombo } from './keyWriting';

/** A mouse in a cap's height, before what is done with it. */
const MouseMark = () => (
  <svg
    className="keys-cap__mouse"
    viewBox="0 0 11 14"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="1" y="1" width="9" height="12" rx="4.5" />
    <path d="M5.5 3.6v3" />
  </svg>
);

/**
 * Keys drawn as keys, in the app's own quiet button: under a worn theme that
 * is a key of the theme's material, so these are too.
 */
export const KeyCaps = ({ caps }: { caps: readonly ICap[] }) => (
  <span className="keys-combo">
    {caps.map(({ id, text, isMouse }) => (
      <kbd key={id} className="button small subtle keys-cap">
        {isMouse && <MouseMark />}
        {text}
      </kbd>
    ))}
  </span>
);

/** Every way to do one thing, with "or" between them. */
export const KeyCombos = ({ combos }: { combos: readonly IShownCombo[] }) => {
  const { t } = useTranslation();
  return (
    <span className="keys-combos">
      {combos.map(({ caps }, at) => (
        <Fragment key={caps.map(({ id }) => id).join('+')}>
          {at > 0 && <span className="keys-combos__or">{t('keys.or')}</span>}
          <KeyCaps caps={caps} />
        </Fragment>
      ))}
    </span>
  );
};
