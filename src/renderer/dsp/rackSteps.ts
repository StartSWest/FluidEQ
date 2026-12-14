/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { clampDspSettings, type IDspSettings } from '../../common/dsp/chain';
import withListenerStages from './listenerStages';

/**
 * What the window's rack store holds, and each step that changes it, as
 * plain functions: the store takes them (`store.ts`), and so does the rack
 * worked out ahead of a step, to go to main with the curve it belongs with
 * (`dspEditAfter`). One set of rules, so the rack sent ahead is the rack the
 * store then holds.
 */
export interface IRackHeld {
  /** The rack that plays. */
  settings: IDspSettings;
  /** The listener's own while a song's rack is lent in its place. */
  own: IDspSettings | undefined;
}

export type TRackStep =
  /** `applyDspSettings`. */
  | { kind: 'apply'; settings: IDspSettings }
  /** `lendDspSettings`: the rack playing at that step, where none is named. */
  | { kind: 'lend'; settings?: IDspSettings }
  /** `endDspLoan`: the listener's own put back, or what plays kept. */
  | { kind: 'endLoan'; restore: boolean };

/**
 * A rack put on. While one is lent, the stages that are the listener's and
 * no preset's go into their own as they are set (`withListenerStages`).
 */
export const rackApplied = (held: IRackHeld, next: IDspSettings): IRackHeld => {
  const settings = clampDspSettings(next);
  return {
    settings,
    own: held.own ? withListenerStages(held.own, settings) : undefined,
  };
};

/** A song's rack lent: the listener's own kept aside the first time. */
export const rackLent = (held: IRackHeld, next: IDspSettings): IRackHeld =>
  rackApplied({ ...held, own: held.own ?? held.settings }, next);

/** A loan ended; nothing to end where nothing is lent. */
export const rackLoanEnded = (held: IRackHeld, restore: boolean): IRackHeld => {
  if (!held.own) {
    return held;
  }
  return restore
    ? rackApplied({ settings: held.settings, own: undefined }, held.own)
    : { settings: held.settings, own: undefined };
};

export const rackAfter = (held: IRackHeld, step: TRackStep): IRackHeld => {
  if (step.kind === 'apply') {
    return rackApplied(held, step.settings);
  }
  if (step.kind === 'lend') {
    return rackLent(held, step.settings ?? held.settings);
  }
  return rackLoanEnded(held, step.restore);
};
