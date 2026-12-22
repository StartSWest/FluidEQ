/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef } from 'react';
import type { ILookPack } from '../../common/lookPack';
import { sameWornLooks, type TWornLooks } from '../../common/wornLooks';
import { packIdOf } from '../utils/controlPack';
import { useSelectedLookId } from '../utils/graphStyle';
import { useAppKnobDesign } from '../utils/knobDesign';
import { useAppSliderHandle } from '../utils/sliderHandle';
import { STORE_LOOK_PREFIX, isStoreLookId } from '../utils/storeGraphLooks';
import { areBundledLooksKnown, useLookStore } from './lookStoreState';
import { useWindowBefore } from '../themeShow/windowBefore';
import { useWornInstruments } from './wornInstruments';
import { useWornLooks } from './wornLooks';

/**
 * WHAT THE WINDOW WEARS, TOLD TO MAIN (premium 0179): main keeps it for the
 * signed-in member on the server, as a scene added is kept
 * (`main/plus/wornLookReport.ts`). Main decides whether anything is sent;
 * the window only says what it wears each time that changes, and hears
 * nothing back, so wearing a look never waits on it.
 */

/** What each place has chosen, as the stores that wear them keep it. */
export interface IWornChoices {
  theme: string | undefined;
  rack: string | undefined;
  graph: string;
  wave: string | undefined;
  meter: string | undefined;
  /** The full app's handle and knob: `pack:<id>`, or one of the app's own. */
  slider: string;
  knob: string;
}

/**
 * The Store look each place DRAWS: a chosen pack the account no longer has
 * (Plus ended, another account) is kept by the stores so it comes back,
 * but the window wears its own look meanwhile, and that is what is told.
 * The looks that come with the app are among the account's packs.
 */
export const wornLooksOf = (
  choices: IWornChoices,
  packOf: (id: string) => ILookPack | undefined,
): TWornLooks => {
  const drawn = (
    id: string | undefined,
    draws: (pack: ILookPack) => boolean,
  ): string | null => {
    const pack = id === undefined ? undefined : packOf(id);
    return pack && draws(pack) ? pack.id : null;
  };
  return {
    theme: drawn(choices.theme, (pack) => pack.theme !== undefined),
    rack: drawn(choices.rack, (pack) => pack.rack !== undefined),
    graph: drawn(
      isStoreLookId(choices.graph)
        ? choices.graph.slice(STORE_LOOK_PREFIX.length)
        : undefined,
      () => true,
    ),
    wave: drawn(choices.wave, (pack) => pack.wave !== undefined),
    meter: drawn(choices.meter, (pack) => pack.meter !== undefined),
    slider: drawn(
      packIdOf(choices.slider),
      (pack) => pack.controls?.slider !== undefined,
    ),
    knob: drawn(
      packIdOf(choices.knob),
      (pack) => pack.controls?.knob !== undefined,
    ),
  };
};

/**
 * Says what the window wears, once the Store has answered for this account
 * (before, every pack reads as missing and every place as the app's own),
 * and again each time a place changes. The Store answering again after it
 * lost the account, or the server, says it again: another account may be
 * the one signed in now. Mounted once, at the top of the window.
 *
 * While the theme show plays, what its owner wears is the window they left
 * (`windowBefore.ts`): its themes are not choices, and one every ten seconds
 * would be one write to the server every ten seconds.
 */
const useReportWornLooks = () => {
  const store = useLookStore();
  const { rack, theme } = useWornLooks();
  const instruments = useWornInstruments();
  const knob = useAppKnobDesign();
  const slider = useAppSliderHandle();
  const graph = useSelectedLookId();
  const settled =
    store.known && store.failure === undefined && areBundledLooksKnown();
  const { packs } = store;
  const own = useWindowBefore()?.worn;

  const worn = useMemo(
    () =>
      settled
        ? wornLooksOf(
            own ?? {
              theme,
              rack,
              graph,
              wave: instruments.wave,
              meter: instruments.meter,
              slider,
              knob,
            },
            (id) => packs.find((pack) => pack.id === id),
          )
        : undefined,
    [settled, own, theme, rack, graph, instruments, slider, knob, packs],
  );

  const said = useRef<TWornLooks | undefined>(undefined);
  useEffect(() => {
    if (worn === undefined) {
      said.current = undefined;
      return;
    }
    if (said.current && sameWornLooks(said.current, worn)) {
      return;
    }
    said.current = worn;
    window.electron?.ipcRenderer?.reportWornLooks?.(worn);
  }, [worn]);
};

export default useReportWornLooks;
