/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type {
  ISaleFrom,
  TSalePlace,
  TStoreItem,
  TStoreStep,
} from 'common/storeSteps';

/**
 * Where in the app a purchase starts from (`common/storeSteps.ts`), said by
 * the page, the card or the band that offers it and read by whatever pays:
 * the Get Plus sheet, the free week and the credit packs. A context, because
 * those are the same three wherever they are opened, several components down
 * from the place; a dialog drawn in a portal still reads it.
 */
const SaleFromContext = createContext<ISaleFrom | undefined>(undefined);

export default function SaleFrom({
  place,
  item,
  children,
}: {
  place: TSalePlace;
  item?: TStoreItem;
  children: ReactNode;
}) {
  const from = useMemo(
    (): ISaleFrom => ({ place, ...(item ? { item } : {}) }),
    [place, item],
  );
  return (
    <SaleFromContext.Provider value={from}>{children}</SaleFromContext.Provider>
  );
}

/** Where this is, or undefined where no place names itself. */
export const useSaleFrom = (): ISaleFrom | undefined =>
  useContext(SaleFromContext);

/**
 * A step on a look or a scene, for the Store's anonymous daily counts. Main
 * decides whether it is counted, and nothing here waits on it.
 */
export const noteStoreStep = (step: TStoreStep, item: TStoreItem): void =>
  window.electron?.ipcRenderer?.noteStoreStep?.({ step, item });
