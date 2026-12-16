/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListing, TLookBuyFailure } from '../../common/lookStore';
import { chooseGraphLook } from '../utils/graphStyle';
import { storeLookId, useStoreGraphLooks } from '../utils/storeGraphLooks';
import { refreshLookStore, useLookStore } from './lookStoreState';
import { useLookWorn, useWornControls } from './lookWorn';
import { wearInstrument } from './wornInstruments';
import { wearRackSkin, wearWindowTheme } from './wornLooks';

/**
 * What the account can do with a look it has, wherever it is offered: a
 * look's page and its card on a shelf (Ivan, 2026-12-15: "if the elements
 * are mine already lets add a button to try right there or buy"). One
 * answer for both, so a card never offers what the page would refuse.
 */
export type TLookWear =
  /** Drawn by a newer FluidEQ: never worn here, where it would draw wrong. */
  | { state: 'newer' }
  /** Its file is still on its way. */
  | { state: 'downloading' }
  /**
   * Worn now. A theme or a graph style is changed for another, never taken
   * off to nothing, so those have no `takeOff`.
   */
  | { state: 'worn'; takeOff?: () => void }
  | { state: 'ready'; wear: () => void };

export const useLookWear = (look: ILookListing): TLookWear => {
  const { packs, newer } = useLookStore();
  const controls = useWornControls(look.id);
  const isWorn = useLookWorn(look);
  const graphLooks = useStoreGraphLooks();
  const graphId = storeLookId(look.id);
  const here = packs.some((pack) => pack.id === look.id);
  // A graph style on a form this app does not draw is a newer FluidEQ's too.
  const graphTooNew =
    look.kind === 'graph' &&
    here &&
    !graphLooks.some((each) => each.id === graphId);
  if (look.kind === 'newer' || newer.includes(look.id) || graphTooNew) {
    return { state: 'newer' };
  }
  if (!here) {
    return { state: 'downloading' };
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
        if (instrument) {
          wearInstrument(instrument, undefined);
        } else if (isControls) {
          controls.takeOff();
        } else {
          wearRackSkin(undefined);
        }
      },
    };
  }
  return {
    state: 'ready',
    wear: () => {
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
    },
  };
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
