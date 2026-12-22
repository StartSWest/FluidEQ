/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A stage heard alone goes when its page is left, never comes back at a start
 * and never travels in a preset (`common/dsp/monitors.ts`). Which stages have
 * a monitor is read off the defaults here, not off the list under test: a
 * stage added later and left out of it fails this.
 */

import { clampDspSettings, DSP_DEFAULTS } from '../../../common/dsp/chain';
import { portableDspChainSettings } from '../../../common/dsp/dspChainPresetFile';
import {
  isMonitoring,
  MONITORED_STAGES,
  withoutMonitors,
} from '../../../common/dsp/monitors';
import { restoreOutputSound } from '../../../main/outputSoundPersistence';

const STAGES = Object.entries(DSP_DEFAULTS)
  .filter(
    ([, stage]) =>
      typeof stage === 'object' && stage !== null && 'isolate' in stage,
  )
  .map(([name]) => name);

/** The default rack with one stage on and heard alone. */
const heardAlone = (stage: string) =>
  clampDspSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    [stage]: {
      ...Reflect.get(DSP_DEFAULTS, stage),
      enabled: true,
      isolate: true,
    },
  });

it('knows every stage that can be heard alone, Dialogue among them', () => {
  expect([...MONITORED_STAGES].sort()).toEqual([...STAGES].sort());
  expect(STAGES).toContain('dialogue');
});

it.each(STAGES)('%s is not left heard alone', (stage) => {
  const rack = heardAlone(stage);
  // The control: it was, and nothing but the monitor changes.
  expect(isMonitoring(rack)).toBe(true);
  const off = withoutMonitors(rack);
  expect(isMonitoring(off)).toBe(false);
  expect(Reflect.get(off, stage)).toEqual({
    ...Reflect.get(rack, stage),
    isolate: false,
  });
  // A start, and a chain saved or shared.
  expect(isMonitoring(restoreOutputSound({ dsp: rack }).dsp ?? rack)).toBe(
    false,
  );
  expect(isMonitoring(portableDspChainSettings(rack))).toBe(false);
});
