/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { TLibraryPlanId } from 'common/subscription';
import GetPlusDialog from './GetPlusDialog';
import PlusConfirming from './PlusConfirming';
import PlusMark from './PlusMark';
import { plusConfirming, usePlusSubscription } from './plusSubscriptionStore';

interface IGetPlusButtonProps {
  /** What it says: Get Plus, or Get Plus again after it ended. */
  label: string;
  /** The app's own button classes, loud or quiet as the place recommends. */
  className: string;
  /** The plan the sheet starts on, for a press on one plan's price. */
  plan?: TLibraryPlanId;
}

/**
 * A way into the Get Plus sheet, wherever Scenes offers Plus - and, while a
 * checkout this account paid is being confirmed, the line that says so in
 * its place, so no place offers a second purchase.
 */
export default function GetPlusButton({
  label,
  className,
  plan,
}: IGetPlusButtonProps) {
  const plus = usePlusSubscription();
  const [open, setOpen] = useState(false);
  return (
    <>
      {plusConfirming(plus) ? (
        <PlusConfirming />
      ) : (
        <button
          type="button"
          className={`${className} plus-get`}
          onClick={() => setOpen(true)}
        >
          <PlusMark />
          {label}
        </button>
      )}
      {/* A sheet open when the paid return lands stays, and says the wait
          itself; it is not this button's to take away. */}
      {open && <GetPlusDialog plan={plan} onClose={() => setOpen(false)} />}
    </>
  );
}
