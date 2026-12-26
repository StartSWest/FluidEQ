/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import GetPlusDialog from './GetPlusDialog';
import { closePlusSheet, usePlusSheet } from './plusSheet';
import SaleFrom from './saleFrom';

/**
 * The window's one Get Plus sheet (`plusSheet.ts`), at the top of the window,
 * where nothing that Plus changes can take it away.
 */
export default function PlusSheetHost() {
  const sheet = usePlusSheet();
  if (!sheet) {
    return null;
  }
  const { plan, keep, from } = sheet;
  const dialog = (
    <GetPlusDialog plan={plan} keep={keep} onClose={closePlusSheet} />
  );
  return from ? (
    <SaleFrom place={from.place} item={from.item}>
      {dialog}
    </SaleFrom>
  ) : (
    dialog
  );
}
