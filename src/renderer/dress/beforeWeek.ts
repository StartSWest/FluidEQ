/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { WORN_LOOK_PLACES, type TWornLookPlace } from '../../common/wornLooks';
import { packIdOf } from '../utils/controlPack';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import { isStoreLookId, STORE_LOOK_PREFIX } from '../utils/storeGraphLooks';
import { getThemeShadeSide, setThemeShadeSide } from '../utils/theme';
import {
  restoreWindowTint,
  windowTintSnapshot,
  type IWindowTintSnapshot,
} from '../utils/windowTint';
import { ownedLookPack } from '../store/lookStoreState';
import type { IWornChoices } from '../store/wornLooksReport';
import {
  bothWindowsNow,
  readBothWindows,
  restoreBothWindows,
  type IBothWindows,
} from './bothWindows';
import { isSceneLook, packsOfOutfit, wearOutfit } from './wearOutfit';
import { choicesOf } from './weekOutfit';

/**
 * THE WINDOW AS IT WAS BEFORE THE FREE WEEK. The app says "On the 20th your
 * usual one comes back", and what came back was the default theme with the
 * default colours: a theme sets the window's own Brightness and Tint, and
 * nothing had kept what it set them over.
 *
 * Kept for the account that may start a week, up to the moment it does, and
 * beside it what the window wore last in the week. A theme of Plus still on
 * when the week ends takes the whole window back, since it had dressed all of
 * it; a part of Plus takes back its own place alone; and a window in nothing
 * of Plus by then is the member's, and stays as it is.
 */
export interface IBeforeWeek {
  account: string;
  worn: IWornChoices;
  /** What each of the two windows had chosen of what a theme sets in both. */
  both: IBothWindows;
  tint: IWindowTintSnapshot;
  /** What each place wore last while the week ran. */
  week?: IWornChoices;
}

const KEY = 'fluideq.beforeWeek';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const COLOUR = /^#[0-9a-f]{6}$/;
/** A stored Tint, as `windowTintSnapshot` wrote it. */
export const tintOf = (value: unknown): IWindowTintSnapshot | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { tint, colour, secondChoice } = value;
  const isColour = (each: unknown): each is string =>
    typeof each === 'string' && COLOUR.test(each);
  return {
    tint: typeof tint === 'number' && Number.isFinite(tint) ? tint : undefined,
    colour: isColour(colour) ? colour : undefined,
    secondChoice:
      secondChoice === 'none' || isColour(secondChoice)
        ? secondChoice
        : undefined,
  };
};

export const readBeforeWeek = (account: string): IBeforeWeek | undefined => {
  const raw = readStored(KEY);
  if (raw === null) {
    return undefined;
  }
  let kept: unknown;
  try {
    kept = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(kept) || kept.account !== account) {
    return undefined;
  }
  const worn = choicesOf(kept.worn);
  const tint = tintOf(kept.tint);
  const both = readBothWindows(kept.both);
  const week = choicesOf(kept.week);
  return worn && tint && both
    ? { account, worn, tint, both, ...(week ? { week } : {}) }
    : undefined;
};

const write = (kept: IBeforeWeek) => writeStored(KEY, JSON.stringify(kept));

export const forgetBeforeWeek = () => removeStored(KEY);

/** Whether every look an outfit wears is the account's, or the app's own. */
const isTheirs = (worn: IWornChoices) =>
  packsOfOutfit(worn).every((id) => ownedLookPack(id) !== undefined);

/**
 * The window as it stands, for an account that may start its week; or the one
 * its owner left, while the theme show dresses it (`themeShow/windowBefore`).
 */
export const keepBeforeWeek = (
  account: string,
  worn: IWornChoices,
  left?: Pick<IBeforeWeek, 'both' | 'tint'>,
) => {
  // A look only tried on is not what they had.
  if (isTheirs(worn)) {
    write({
      account,
      worn,
      both: left?.both ?? bothWindowsNow(),
      tint: left?.tint ?? windowTintSnapshot(),
    });
  }
};

/** What the window wears now, in the week. */
export const noteWeekWorn = (account: string, worn: IWornChoices) => {
  const kept = readBeforeWeek(account);
  if (kept) {
    write({ ...kept, week: worn });
  }
};

/** The Store look a place wore, when it wore one. */
const packAt = (worn: IWornChoices, place: TWornLookPlace) => {
  const chosen = worn[place];
  if (chosen === undefined) {
    return undefined;
  }
  if (place === 'graph') {
    return isStoreLookId(chosen)
      ? chosen.slice(STORE_LOOK_PREFIX.length)
      : undefined;
  }
  return place === 'slider' || place === 'knob' ? packIdOf(chosen) : chosen;
};

/**
 * Puts back what the week's looks stood over, once they are the account's no
 * more. `now`: the window as the looks' going left it.
 */
export const putBackBeforeWeek = (account: string, now: IWornChoices) => {
  const kept = readBeforeWeek(account);
  const { week } = kept ?? {};
  if (!kept || !week) {
    return;
  }
  forgetBeforeWeek();
  const isGone = (place: TWornLookPlace) => {
    const id = packAt(week, place);
    return id !== undefined && ownedLookPack(id) === undefined;
  };
  const isThemeGone = isGone('theme');
  const places = WORN_LOOK_PLACES.filter(isGone);
  if (places.length === 0) {
    return;
  }
  // A theme brings the whole window; one part of a pack brings only itself.
  const back = isThemeGone
    ? kept.worn
    : places.reduce<IWornChoices>(
        (worn, place) => ({ ...worn, [place]: kept.worn[place] }),
        { ...now, theme: undefined },
      );
  const stood = bothWindowsNow();
  // A scene is the graph's own to go back to (`graphStyle.ts`).
  wearOutfit(back, !isSceneLook(back.graph));
  setThemeShadeSide(getThemeShadeSide(), {
    alongside: () => {
      restoreBothWindows(
        isThemeGone
          ? kept.both
          : {
              shade: stood.shade,
              slider: (places.includes('slider') ? kept.both : stood).slider,
              knob: (places.includes('knob') ? kept.both : stood).knob,
            },
      );
      if (isThemeGone) {
        restoreWindowTint(kept.tint);
      }
    },
  });
};
