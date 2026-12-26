/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import {
  plusConfirming,
  usePlusSubscription,
} from '../plus/plusSubscriptionStore';
import { usePlusTrial, useTrialEndedCardUp } from '../plus/plusTrialStore';
import { useNoticeTurn } from '../utils/noticeTurn';
import { openDress, useDressView } from './dressView';
import { useWeekKnown } from './weekStore';
import { takeWindowNow } from './windowNow';

/**
 * THE FREE WEEK HAS ENDED: THE APP SAYS SO AND ASKS (Ivan, 2026-12-21: "que
 * no sea que se quite el look y ya no hagamos nada. Que le pregunto al
 * usuario si quiere continuar y suscribirse"). The looks are gone from the
 * window by now, so the question stands beside the window they dressed.
 *
 * It is asked where that window was dressed, in the panel and its large view
 * (`dressCase.ts`'s `over`), and no longer in a dialog of its own. This opens
 * it: on whichever tab FluidEQ is on, once a week that ended, in its turn after
 * the notices that carry something to do. It is the same ending as the Scenes
 * page's card (`PlusTrialEndedCard`) and never both at once: answered or put
 * away in either, it is in both. One already answered does not come back by
 * itself, and is there whenever the panel is opened (`DressKey`).
 */
export default function WeekOver() {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const isCardUp = useTrialEndedCardUp();
  // Its window's picture first: the question opens with it or without it.
  const isWeekKnown = useWeekKnown();
  const isOpen = useDressView() !== undefined;
  // The week asked about here: main says a moment later that it was put away,
  // and until it has the ending still reads as due.
  const [askedFor, setAskedFor] = useState<string>();
  const endsAt = trial?.ended?.endsAt;
  // Nor while a payment is being confirmed: this is no question for somebody
  // who has just paid.
  const isDue =
    plus !== undefined &&
    endsAt !== undefined &&
    endsAt !== askedFor &&
    trial?.ended?.answered === false &&
    !plus.subscribed &&
    !plus.suspended &&
    !plusConfirming(plus) &&
    isWeekKnown &&
    !isCardUp &&
    !isOpen;
  const mayAsk = useNoticeTurn('trialEnded', isDue);
  const canAsk = mayAsk && isDue;
  // Their window first, before the panel is in it. The card may arrive with
  // this and only then say it is up, so whether to ask is asked again after.
  const [isPictured, setIsPictured] = useState(false);
  useEffect(() => {
    if (!canAsk) {
      setIsPictured(false);
      return undefined;
    }
    let isLive = true;
    takeWindowNow()
      .then(() => {
        if (isLive) {
          setIsPictured(true);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isLive = false;
    };
  }, [canAsk]);
  useEffect(() => {
    if (canAsk && isPictured) {
      setAskedFor(endsAt);
      openDress();
    }
  }, [canAsk, isPictured, endsAt]);
  return null;
}
