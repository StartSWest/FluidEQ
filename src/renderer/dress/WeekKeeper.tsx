/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState } from 'react';
import type { TLookFetchFailure } from 'common/lookStore';
import { useAccount } from '../account/accountStore';
import { usePlusSubscription } from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import { bringLook, lookFetch, useFailedLooks } from '../store/lookFetch';
import { isBundledLook, useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { useWindowBefore } from '../themeShow/windowBefore';
import bringScene, { sceneHint } from './bringScene';
import { useDressView } from './dressView';
import { useThemeShade } from '../utils/theme';
import { useWindowTintKey } from '../utils/windowTint';
import {
  forgetBeforeWeek,
  keepBeforeWeek,
  noteWeekWorn,
  putBackBeforeWeek,
} from './beforeWeek';
import useWornChoices from './useWornChoices';
import {
  isDressed,
  isSceneLook,
  packsOfOutfit,
  wearOutfit,
} from './wearOutfit';
import { sameChoices } from './weekOutfit';
import { dropWeek, keepWeek, loadWeek, useWeekKept } from './weekStore';
import { noteWeekTheme } from './weekThemes';

/** Why a look will not come however often it is asked for. */
const NEVER_COMES: ReadonlySet<TLookFetchFailure> = new Set([
  'not-theirs',
  'refused',
]);

/** Nothing over the window: its picture is of the window, not of a dialog. */
const isWindowClear = () =>
  document.visibilityState === 'visible' &&
  document.querySelector('[aria-modal="true"]') === null &&
  document.querySelector('.graph-wrapper') !== null;

/**
 * Keeps the window as it is dressed in the free week, and puts it back on
 * when somebody says yes at its end. Mounted once; draws nothing.
 *
 * The picture is taken as the pointer or the focus leaves the window, when a
 * look has settled on it and nobody is about to press anything, and only
 * when the window is dressed otherwise than in the picture already kept.
 */
export default function WeekKeeper() {
  const account = useAccount();
  const id = account.status === 'signed-in' ? account.identity?.id : undefined;
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const endsAt = plus?.trial ? trial?.active?.endsAt : undefined;
  const worn = useWornChoices();
  // While the theme show dresses the window, what is theirs is the one they
  // left: neither the show's picture is kept nor its themes noted.
  const left = useWindowBefore();
  const kept = useWeekKept();
  const isPanelOpen = useDressView() !== undefined;
  const { packs, plusMember, known, failure } = useLookStore();
  const shade = useThemeShade();
  const tint = useWindowTintKey();
  const { locale } = useTranslation();

  useEffect(() => {
    loadWeek(id).catch(() => undefined);
  }, [id]);

  const pictured =
    kept !== undefined &&
    kept.outfit.endsAt === endsAt &&
    sameChoices(kept.outfit.worn, worn);
  const isTaking = useRef(false);
  useEffect(() => {
    if (
      id === undefined ||
      endsAt === undefined ||
      pictured ||
      isPanelOpen ||
      left !== undefined ||
      !plusMember
    ) {
      return undefined;
    }
    const take = () => {
      if (isTaking.current || !isWindowClear() || !isDressed(worn)) {
        return;
      }
      isTaking.current = true;
      const scene = sceneHint(worn.graph, locale);
      keepWeek({ account: id, endsAt, worn, ...(scene ? { scene } : {}) })
        .catch(() => false)
        .finally(() => {
          isTaking.current = false;
        });
    };
    window.addEventListener('blur', take);
    document.documentElement.addEventListener('mouseleave', take);
    return () => {
      window.removeEventListener('blur', take);
      document.documentElement.removeEventListener('mouseleave', take);
    };
  }, [id, endsAt, pictured, isPanelOpen, left, plusMember, worn, locale]);

  // The window before the week, up to the moment it starts; then what is
  // worn in it; and, the looks gone with it, what they stood over again.
  const isSettled = known && failure === undefined;
  const mayStart = trial?.offerable === true;
  const isOver = trial?.spent === 'ended' && plus?.subscribed === false;
  useEffect(() => {
    if (id === undefined || !isSettled) {
      return;
    }
    if (mayStart && !plusMember) {
      keepBeforeWeek(id, left?.worn ?? worn, left);
    } else if (endsAt !== undefined && plusMember) {
      const theirs = left?.worn ?? worn;
      noteWeekWorn(id, theirs);
      if (theirs.theme !== undefined && !isBundledLook(theirs.theme)) {
        noteWeekTheme(id, endsAt, theirs.theme);
      }
    } else if (isOver && !plusMember) {
      putBackBeforeWeek(id, worn);
    }
  }, [
    id,
    isSettled,
    mayStart,
    endsAt,
    isOver,
    plusMember,
    left,
    worn,
    shade,
    tint,
  ]);

  // Plus of their own: the week has done its work. The window goes back on
  // first when that was the answer, each of its looks brought here before.
  const isPaid = plus?.subscribed === true && plus.trial === undefined;
  const failedLooks = useFailedLooks();
  // Each look asked for once here, whatever became of it earlier. Online
  // again is worth asking about; so is the next launch.
  const askedFor = useRef(new Set<string>());
  const [timesOnline, setTimesOnline] = useState(0);
  useEffect(() => {
    const again = () => {
      askedFor.current.clear();
      setTimesOnline((times) => times + 1);
    };
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, []);
  useEffect(() => {
    if (isPaid) {
      forgetBeforeWeek();
    }
    if (!isPaid || !kept || !plusMember) {
      return;
    }
    if (!kept.outfit.isWanted) {
      dropWeek();
      return;
    }
    const wanted = kept.outfit.worn;
    const missing = packsOfOutfit(wanted).filter(
      (pack) => !packs.some((each) => each.id === pack),
    );
    const unasked = missing.filter((pack) => !askedFor.current.has(pack));
    if (unasked.length > 0) {
      unasked.forEach((pack) => {
        askedFor.current.add(pack);
        bringLook(pack);
      });
      return;
    }
    // One that never will be here is not waited for: a look withdrawn since
    // kept the whole window somebody had just paid for from going back on.
    // One that did not come this time is: worn without it, the window would
    // be put back in part and what it was thrown away.
    const isWaiting = missing.some((pack) => {
      const fetch = lookFetch(pack);
      return !(fetch?.state === 'failed' && NEVER_COMES.has(fetch.reason));
    });
    if (isWaiting) {
      return;
    }
    const wear = (isSceneHere: boolean) => {
      wearOutfit(wanted, isSceneHere);
      dropWeek();
    };
    if (isSceneLook(wanted.graph)) {
      bringScene(wanted.graph, kept.outfit.scene)
        .then(wear)
        .catch(() => wear(false));
    } else {
      wear(true);
    }
  }, [isPaid, kept, plusMember, packs, failedLooks, timesOnline]);
  return null;
}
