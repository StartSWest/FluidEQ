/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from './chainSettings';

/**
 * THE STAGES THAT CAN BE HEARD ALONE, and switching every one of them off.
 *
 * A monitor ("Listen to what it adds", "Voices only") is a thing of the
 * moment: left on, the whole output plays that stage's part and nothing
 * else, with the switch that did it on a page nobody is looking at. So it
 * goes when its page is left, never comes back at a start, and never travels
 * in a saved or shared preset.
 *
 * One list for all of those. Each kept its own, written out by hand, and a
 * new stage had to be remembered in five places: Bass Forge and Bass Punch
 * were forgotten once, and Dialogue in all five, so "Voices only" was still
 * on after a restart and in presets given to other people.
 */
export type TMonitoredStage = {
  [Stage in keyof IDspSettings]-?: IDspSettings[Stage] extends {
    isolate: boolean;
  }
    ? Stage
    : never;
}[keyof IDspSettings];

/** Written as a record so a stage given a monitor does not compile until it is here. */
const MONITORED: Record<TMonitoredStage, true> = {
  denoise: true,
  deEsser: true,
  dialogue: true,
  eq: true,
  knobEq: true,
  footsteps: true,
  exciter: true,
  bassForge: true,
  bassPunch: true,
};

export const isMonitoredStage = (stage: string): stage is TMonitoredStage =>
  Object.keys(MONITORED).includes(stage);

export const MONITORED_STAGES: readonly TMonitoredStage[] =
  Object.keys(MONITORED).filter(isMonitoredStage);

/** Whether any stage is heard alone. */
export const isMonitoring = (rack: IDspSettings): boolean =>
  MONITORED_STAGES.some((stage) => rack[stage].isolate);

/** The rack with every monitor off: a new one, the stages' dials as they were. */
export const withoutMonitors = (rack: IDspSettings): IDspSettings => ({
  ...rack,
  denoise: { ...rack.denoise, isolate: false },
  deEsser: { ...rack.deEsser, isolate: false },
  dialogue: { ...rack.dialogue, isolate: false },
  eq: { ...rack.eq, isolate: false },
  knobEq: { ...rack.knobEq, isolate: false },
  footsteps: { ...rack.footsteps, isolate: false },
  exciter: { ...rack.exciter, isolate: false },
  bassForge: { ...rack.bassForge, isolate: false },
  bassPunch: { ...rack.bassPunch, isolate: false },
});
