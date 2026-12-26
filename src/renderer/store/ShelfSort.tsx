/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import { useTranslation } from '../utils/I18nContext';

const ORDERS = [
  ['liked', 'lookStore.sort.liked'],
  ['new', 'lookStore.sort.new'],
] as const satisfies readonly (readonly [string, TranslationKey])[];
export type TShelfOrder = (typeof ORDERS)[number][0];

/**
 * A shelf's two orders, the Scenes gallery's own control at the head's right,
 * before its search. A shelf opens on what is liked most (Ivan, 2026-12-25);
 * its parade, over the cards, is still of its newest.
 */
export default function ShelfSort({
  order,
  onPick,
}: {
  order: TShelfOrder;
  onPick: (order: TShelfOrder) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="segmented gallery-sorts look-store__sorts"
      role="group"
      aria-label={t('plus.gallery.sort')}
    >
      {ORDERS.map(([id, name]) => (
        <button
          key={id}
          type="button"
          className={`segmented__option${order === id ? ' is-selected' : ''}`}
          aria-pressed={order === id}
          onClick={() => onPick(id)}
        >
          {t(name)}
        </button>
      ))}
    </div>
  );
}
