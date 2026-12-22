/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import { useAccount } from '../account/accountStore';
import { usePlusSubscription } from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import { bringLook } from '../store/lookFetch';
import { useLookStore } from '../store/lookStoreState';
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
      if (left === undefined) {
        keepBeforeWeek(id, worn);
      }
    } else if (endsAt !== undefined && plusMember) {
      noteWeekWorn(id, left?.worn ?? worn);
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
    if (missing.length > 0) {
      missing.forEach(bringLook);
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
  }, [isPaid, kept, plusMember, packs]);
  return null;
}
