/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { editableCurve } from '../../common/dsp/curveOrigin';
import { dspVoicingPresetId } from '../../common/dsp/presetVoicing';
import type { ErrorDescription } from '../../common/errors';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { setVoicing as setVoicingApi } from '../utils/equalizerApi';
import { setLayerBypass } from '../utils/equalizerEditApi';

/**
 * The Curve filter's own switch, for its card and for its row on the DSP
 * page's and the Gaming Lab's rails alike, so the two can never disagree
 * (the rack's stages share `dspStageSwitch` for the same reason).
 *
 * It is the Preset layer's bypass, the one its chip in Also applied turns:
 * a curve switched off is kept, unwritten, and comes back as it was. Zero
 * strength and switched off are one state there (`useActiveLayers`), so a
 * curve turned on from zero comes back at full; one left at 40% comes back
 * at 40%.
 */
const useCurveSwitch = () => {
  const { voicing, setVoicing, bypassed, refreshState, setGlobalError } =
    useFluidEqLayers();
  const isLayer = dspVoicingPresetId(voicing) !== undefined;
  const hasCurve = isLayer && editableCurve(voicing) !== undefined;
  const isBypassed = bypassed.includes('voicing');

  const setBypassed = (next: boolean) =>
    setLayerBypass('voicing', next)
      .then(() => refreshState())
      .catch((error: unknown) => setGlobalError(error as ErrorDescription));

  const toggle = () => {
    if (!hasCurve || !voicing) {
      return;
    }
    const turningOn = isBypassed;
    const lift =
      turningOn && (voicing.intensity ?? 1) <= 0
        ? setVoicingApi(voicing.profileId, 1).then(() =>
            setVoicing({ ...voicing, intensity: 1 }),
          )
        : Promise.resolve();
    lift
      .then(() => setBypassed(!turningOn))
      .catch((error: unknown) => setGlobalError(error as ErrorDescription));
  };

  return {
    /** A preset's or a game's curve is playing, switched on or not. */
    hasCurve,
    isOn: hasCurve && !isBypassed,
    isBypassed,
    setBypassed,
    toggle,
  };
};

export default useCurveSwitch;
