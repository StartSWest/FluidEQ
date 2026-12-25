/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import { lookPackName } from '../../common/lookPack';
import {
  lookIsTheirs,
  type ILookListing,
  type TLookBuyFailure,
  type TLookFetchFailure,
} from '../../common/lookStore';
import type { TSkinPage } from '../../common/skinPhotos';
import { useTranslation } from '../utils/I18nContext';
import { chooseGraphLook } from '../utils/graphStyle';
import { useDrawnStyles } from '../utils/drawnStyles';
import { storeLookId, useStoreGraphLooks } from '../utils/storeGraphLooks';
import { dressWhole, useDressing } from './lookDrawings';
import { bringLook, useLookFetch } from './lookFetch';
import { refreshLookStore, useLookStore } from './lookStoreState';
import { useLookWorn, useWornControls } from './lookWorn';
import { takeOffPiece } from './takeOffPiece';
import { wearInstrument } from './wornInstruments';
import { announceWorn, isSeenFromStore } from './wornArrival';
import { wearRackSkin, wearWindowTheme, wornWindowTheme } from './wornLooks';

/**
 * What the account can do with a look it has, wherever it is offered: a
 * look's page and its card on a shelf (Ivan, 2026-12-15: "if the elements
 * are mine already lets add a button to try right there or buy"). One
 * answer for both, so a card never offers what the page would refuse.
 */
export type TLookWear =
  /** Drawn by a newer FluidEQ: never worn here, where it would draw wrong. */
  | { state: 'newer' }
  /**
   * Its file is not on this computer yet: `bring` asks for it, `fetching`
   * while it comes, `failure` when it could not.
   */
  | {
      state: 'downloading';
      fetching: boolean;
      failure?: TLookFetchFailure;
      bring: () => void;
      /**
       * It was pressed, its file is here, and what it draws with is coming: it
       * goes on by itself once all of it is (`lookDrawings.ts`). From 0 to 1.
       */
      dressing?: number;
    }
  /**
   * Worn now. A theme or a graph style is changed for another, never taken
   * off to nothing, so those have no `takeOff`.
   */
  | { state: 'worn'; takeOff?: () => void }
  | {
      state: 'ready';
      /**
       * Puts it on, then opens the page it is seen on (the look's page): a
       * DSP skin's, the filter whose photo was looked at.
       */
      wear: (photo?: TSkinPage) => void;
      /**
       * Puts it on and stays: a card on a shelf (Ivan, 2026-12-16: "wear it
       * button should wear it right there instead of opening the details"),
       * which then reads "Worn now" where it stands.
       */
      wearHere: () => void;
    };

type TReadyWear = Extract<TLookWear, { state: 'ready' }>;

export const useLookWear = (look: ILookListing): TLookWear => {
  const { locale } = useTranslation();
  const { packs, newer } = useLookStore();
  const controls = useWornControls(look.id);
  const isWorn = useLookWorn(look);
  const graphLooks = useStoreGraphLooks();
  const drawnStyles = useDrawnStyles();
  const graphId = storeLookId(look.id);
  const here = packs.some((pack) => pack.id === look.id);
  const fetch = useLookFetch(look.id);
  const dressing = useDressing(look.id);
  // A graph style on a form this app does not draw is a newer FluidEQ's too.
  const graphTooNew =
    look.kind === 'graph' &&
    here &&
    !graphLooks.some((each) => each.id === graphId) &&
    !drawnStyles.some((each) => each.lookId === graphId);
  if (look.kind === 'newer' || newer.includes(look.id) || graphTooNew) {
    return { state: 'newer' };
  }
  if (!here) {
    return {
      state: 'downloading',
      fetching: fetch?.state === 'fetching',
      ...(fetch?.state === 'failed' ? { failure: fetch.reason } : {}),
      bring: () => bringLook(look.id),
    };
  }
  const instrument =
    look.kind === 'wave' || look.kind === 'meter' ? look.kind : undefined;
  const isControls = look.kind === 'knob' || look.kind === 'slider';
  if (isWorn) {
    if (look.kind === 'theme' || look.kind === 'graph') {
      return { state: 'worn' };
    }
    return {
      state: 'worn',
      takeOff: () => {
        if (isControls) {
          controls.takeOff();
        } else {
          takeOffPiece(instrument ?? 'rack', wornWindowTheme());
        }
      },
    };
  }
  const putOn = () => {
    if (look.kind === 'theme') {
      wearWindowTheme(look.id);
    } else if (look.kind === 'graph') {
      chooseGraphLook(graphId);
    } else if (isControls) {
      controls.wear();
    } else if (instrument) {
      wearInstrument(instrument, look.id);
    } else {
      wearRackSkin(look.id);
    }
  };
  // The window stays as it is until all of the look is on this computer.
  const dress = (then?: () => void) => {
    dressWhole(
      packs.find((pack) => pack.id === look.id),
      () => {
        putOn();
        then?.();
      },
    );
  };
  if (dressing) {
    return {
      state: 'downloading',
      fetching: !dressing.hasFailed,
      ...(dressing.hasFailed ? { failure: 'failed' } : {}),
      bring: () => dress(),
      dressing: dressing.part,
    };
  }
  return {
    state: 'ready',
    wear: (photo) =>
      // Then the page where it is seen, with the way back (`wornArrival.ts`).
      dress(() => announceWorn(look, lookPackName(look.names, locale), photo)),
    wearHere: () => dress(),
  };
};

/**
 * A shelf card's Wear: a look the Store shows once it is on stays there, any
 * other opens the page it is seen on, as its own page's Wear does
 * (`isSeenFromStore`).
 */
export const wearFromCard = (
  look: ILookListing,
  ready: TReadyWear,
  photo?: TSkinPage,
) => {
  if (isSeenFromStore(look.kind)) {
    ready.wearHere();
  } else {
    ready.wear(photo);
  }
};

/**
 * A card's Wear pressed before its file was here: the file is asked for, and
 * the look is put on the moment it arrives, where it stands unless the card
 * says otherwise, so one press does it. One at a time.
 */
let wearOnArrival:
  { id: string; putOn: (ready: TReadyWear) => void } | undefined;

export const wearWhenHere = (
  id: string,
  putOn: (ready: TReadyWear) => void = (ready) => ready.wearHere(),
) => {
  wearOnArrival = { id, putOn };
};

export const useWearOnArrival = (look: ILookListing, wear: TLookWear) => {
  const ready = wear.state === 'ready' ? wear : undefined;
  useEffect(() => {
    if (ready && wearOnArrival?.id === look.id) {
      const { putOn } = wearOnArrival;
      wearOnArrival = undefined;
      putOn(ready);
    }
  }, [look.id, ready]);
};

/**
 * The look whose page asked for Plus to wear it (its key opens the Plus
 * sheet, where the free week starts under the terms it shows): once the
 * look is the account's and its file is here, it is put on, as Wear does.
 * One at a time, and forgotten when its page closes.
 */
let wearOnceTheirs: string | undefined;

export const wearWhenTheirs = (id: string) => {
  wearOnceTheirs = id;
};

export const useWearOnceTheirs = (look: ILookListing) => {
  const wear = useLookWear(look);
  const { plusMember } = useLookStore();
  const theirs = lookIsTheirs(look, plusMember, Date.now());
  useEffect(() => {
    if (wearOnceTheirs === look.id && theirs && wear.state === 'ready') {
      wearOnceTheirs = undefined;
      wear.wear();
    }
  }, [look.id, theirs, wear]);
  useEffect(
    () => () => {
      if (wearOnceTheirs === look.id) {
        wearOnceTheirs = undefined;
      }
    },
    [look.id],
  );
};

/** Buys a look with the account's credits, and asks the Store again once it is theirs. */
export const buyLook = async (
  look: ILookListing,
): Promise<{ ok: true } | { ok: false; reason: TLookBuyFailure }> => {
  const api = window.electron?.ipcRenderer;
  if (!api?.buyLookPack) {
    return { ok: false, reason: 'unavailable' };
  }
  const outcome = await api.buyLookPack(look.id, look.price);
  if (outcome.ok) {
    await refreshLookStore();
  }
  return outcome.ok ? { ok: true } : outcome;
};
