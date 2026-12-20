/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { clampDspSettings } from '../common/dsp/chain';
import type { IOutputDspEdit, IOutputEditor } from '../common/outputSettings';

/**
 * A rack edit from the window, taken only for the editor it was made in.
 *
 * Bound to the editor open now, by device and generation: a reply from an
 * editor that has since moved must never write its rack to the output now
 * open in the window. Every rack the window sends passes here, alone
 * (`SET_SYSTEM_DSP_CHAIN`) or riding the curve it goes with
 * (`stageOutputDsp`).
 */
const acceptOutputDspEdit = (
  candidate: unknown,
  target: IOutputEditor,
): IOutputDspEdit | undefined => {
  if (!candidate || typeof candidate !== 'object') {
    return undefined;
  }
  const payload = candidate as Partial<IOutputDspEdit>;
  if (
    payload.deviceId !== target.device.id ||
    payload.generation !== target.generation ||
    !payload.settings ||
    typeof payload.settings !== 'object'
  ) {
    return undefined;
  }
  return {
    deviceId: target.device.id,
    generation: target.generation,
    settings: clampDspSettings(payload.settings),
    legacySettings: payload.legacySettings
      ? clampDspSettings(payload.legacySettings)
      : undefined,
    savedSettings: payload.savedSettings
      ? clampDspSettings(payload.savedSettings)
      : undefined,
  };
};

export default acceptOutputDspEdit;
