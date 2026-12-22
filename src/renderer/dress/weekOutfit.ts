/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { WORN_LOOK_PLACES, type TWornLookPlace } from '../../common/wornLooks';
import type { IWeekWindow } from '../../common/weekWindow';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import type { IWornChoices } from '../store/wornLooksReport';

export interface ISceneHint {
  authorId: string;
  name: string;
}

/**
 * WHAT THE WINDOW WORE IN THE FREE WEEK. When the week ends the looks go, so
 * what each place had chosen is kept while it runs, with the window's picture
 * (`common/weekWindow.ts`), for the question that follows and to put the
 * window back as it was if the answer is yes. Kept for the account that wore
 * it: another one signing in on this computer never sees it.
 */
export interface IWeekOutfit {
  account: string;
  /** The week it was worn in, by its end: a later one starts again. */
  endsAt: string;
  worn: IWornChoices;
  /** The scene on the graph, as the gallery finds it again. */
  scene?: ISceneHint;
  /** The answer was yes: put on again once the account has Plus. */
  isWanted?: true;
}

const KEY = 'fluideq.weekOutfit';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const choicesOf = (value: unknown): IWornChoices | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const text = (place: TWornLookPlace) => {
    const chosen = value[place];
    return typeof chosen === 'string' ? chosen : undefined;
  };
  const graph = text('graph');
  const slider = text('slider');
  const knob = text('knob');
  return graph === undefined || slider === undefined || knob === undefined
    ? undefined
    : {
        theme: text('theme'),
        rack: text('rack'),
        graph,
        wave: text('wave'),
        meter: text('meter'),
        slider,
        knob,
      };
};

const hintOf = (value: unknown): ISceneHint | undefined =>
  isRecord(value) &&
  typeof value.authorId === 'string' &&
  typeof value.name === 'string'
    ? { authorId: value.authorId, name: value.name }
    : undefined;

export const readWeekOutfit = (account: string): IWeekOutfit | undefined => {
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
  const worn = isRecord(kept) ? choicesOf(kept.worn) : undefined;
  const scene = isRecord(kept) ? hintOf(kept.scene) : undefined;
  return isRecord(kept) &&
    worn &&
    kept.account === account &&
    typeof kept.endsAt === 'string'
    ? {
        account,
        endsAt: kept.endsAt,
        worn,
        ...(scene ? { scene } : {}),
        ...(kept.isWanted === true ? { isWanted: true } : {}),
      }
    : undefined;
};

export const writeWeekOutfit = (outfit: IWeekOutfit) =>
  writeStored(KEY, JSON.stringify(outfit));

export const forgetWeekOutfit = () => removeStored(KEY);

/** Two windows dressed alike: nothing new to picture. */
export const sameChoices = (one: IWornChoices, other: IWornChoices): boolean =>
  WORN_LOOK_PLACES.every((place) => one[place] === other[place]);

/** The week as the window remembers it, for the account signed in. */
export interface IWeekKept {
  outfit: IWeekOutfit;
  picture: IWeekWindow;
}
