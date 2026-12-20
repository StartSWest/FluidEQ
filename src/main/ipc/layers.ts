/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { getCurveEqMode, getBandQ, getMainBandQ } from '../../common/eqMode';
import { DEFAULT_CURVE_SMOOTHING } from '../../common/eqShape';
import { APO_LAYERS, IState, TApoLayer } from '../../common/constants';
import { ErrorCode } from '../../common/errors';
import ChannelEnum from '../../common/channels';
import {
  getVoicingProfile,
  voicingIntensityCeiling,
} from '../../common/voicing';
import { dspPresetVoicing } from '../../common/dsp/presetVoicing';
import { clampPresetCurve } from '../../common/dsp/presetCurveClamp';
import { getDriverProfile } from '../../common/driver';
import {
  DEFAULT_EQ_CUTS,
  hasEqCut,
  isEqCut,
  isEqCutSlope,
} from '../../common/eqCuts';
import { sanitizeSmartEqSettings } from '../../common/smartEq';
import { isToneValues, toTone } from '../../common/tone';
import { toPunch } from '../../common/punch';
import onWindowMessage from './windowMessages';

/**
 * A smaller reach than the bands have, and that is worth seeing.
 *
 * These five channels set which named profile a layer is using and whether it
 * is bypassed. They never touch the layout machinery the band handlers need,
 * so they do not receive it.
 */
export interface ILayersIpcDeps {
  state: IState;
  handleUpdate: (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum | string,
    syncActiveProfile?: boolean,
    useActiveSessionOverride?: boolean,
  ) => Promise<void>;
  handleError: (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum | string,
    errorCode: ErrorCode,
    message?: string,
    action?: string,
  ) => void;
  /**
   * Take a layer back out of the bypass list, because it is being edited.
   *
   * Setting a profile on a bypassed layer means the user wants to hear it, so
   * the A/B switch lets go of it rather than silently discarding the change.
   */
  applyingLayer: (layer: TApoLayer) => void;
  /**
   * The rack a curve brings with it, taken before the curve's flush so the
   * two are written together (`engineServices.ts`). Without it the rack
   * reaches the engine through its own message only.
   */
  stageOutputDsp?: (candidate: unknown) => void;
}

/**
 * Voicing, headphone, driver, Smart EQ, and the A/B bypass.
 *
 * The features stacked on top of the user's own bands. Each is one named
 * profile plus an intensity, and each writes its own Equalizer APO include —
 * which is why bypassing one is implemented by not writing it rather than by
 * zeroing it.
 */
export const registerLayersIpc = ({
  state,
  handleUpdate,
  handleError,
  applyingLayer,
  stageOutputDsp,
}: ILayersIpcDeps) => {
  onWindowMessage(ChannelEnum.RESET_EQ_MODE, async (event) => {
    state.eqMode = 'normal';
    state.curveEqMode = 'normal';
    state.isEqDoubleOn = false;
    state.eqBandQ = 'off';
    state.mainBandQ = 'off';
    state.curveBandQ = 'off';
    state.curveSmoothing = DEFAULT_CURVE_SMOOTHING;
    await handleUpdate(event, ChannelEnum.RESET_EQ_MODE, false, true);
  });

  // A cut's slope, from its dial on the Tone panel, saved into the output's
  // profile like the Tone beside it.
  //
  // The cut went into the live state alone, and the engine never heard it:
  // every flush renders an output from its saved profile, so the device file
  // and its `-cuts.txt` followed whatever cut the profile last held, and the
  // dial's turn reached them only when some other edit saved the whole profile
  // (Ivan, 2026-11-16: "it's shut down unless I tune something"). This handler
  // still treated the cuts as one setting for every output after they became
  // each output's own (`eqCuts.ts`).
  onWindowMessage(ChannelEnum.SET_EQ_CUT, async (event, arg) => {
    const channel = ChannelEnum.SET_EQ_CUT;
    const [cut, slope] = Array.isArray(arg) ? arg : [];
    if (!isEqCut(cut) || !isEqCutSlope(slope)) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    const next = { ...(state.eqCuts ?? DEFAULT_EQ_CUTS), [cut]: slope };
    state.eqCuts = hasEqCut(next) ? next : undefined;
    await handleUpdate(event, channel, false, true);
  });

  // Punch, from its dial and its two shapes under Auto normalize: the
  // output's own, saved into its profile as the cuts above are, because every
  // flush renders an output from its saved profile (`punch.ts`).
  onWindowMessage(ChannelEnum.SET_PUNCH, async (event, arg) => {
    const channel = ChannelEnum.SET_PUNCH;
    const punch = toPunch(arg?.[0]);
    if (punch === undefined) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    state.punch = punch;
    await handleUpdate(event, channel, false, true);
  });

  // The Tone panel's three dials, a layer of the profile's own (`tone.ts`).
  // Null takes the tone off, which is what the chip's × does.
  onWindowMessage(ChannelEnum.SET_TONE, async (event, arg) => {
    const channel = ChannelEnum.SET_TONE;
    const values: unknown = arg?.[0];
    if (values !== null && !isToneValues(values)) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    applyingLayer('tone');
    state.tone = toTone(values);
    await handleUpdate(event, channel, false, true);
  });

  onWindowMessage(ChannelEnum.SET_EQ_DOUBLE, async (event, arg) => {
    const channel = ChannelEnum.SET_EQ_DOUBLE;
    const enabled: unknown = arg?.[0];
    if (typeof enabled !== 'boolean') {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    state.mainBandQ = getMainBandQ(state);
    state.eqBandQ = getBandQ(state, 'eq');
    state.curveBandQ = getBandQ(state, 'curves');
    state.curveEqMode = getCurveEqMode(state);
    state.isEqDoubleOn = enabled;
    state.eqMode = enabled ? 'double' : 'normal';
    await handleUpdate(event, channel, false, true);
  });

  onWindowMessage(ChannelEnum.SET_EQ_MODE, async (event, arg) => {
    const channel = ChannelEnum.SET_EQ_MODE;
    const mode: unknown = arg?.[0];
    const scope: unknown = arg?.[1] ?? 'eq';
    if (scope !== 'eq' && scope !== 'curves') {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    if (mode !== 'normal' && mode !== 'double' && mode !== 'studio') {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    state.mainBandQ = getMainBandQ(state);
    state.eqBandQ = getBandQ(state, 'eq');
    state.curveBandQ = getBandQ(state, 'curves');
    state.curveEqMode = getCurveEqMode(state);
    if (scope === 'curves') {
      state.curveEqMode = mode;
    } else {
      state.eqMode = mode;
      state.isEqDoubleOn = mode === 'double';
    }
    await handleUpdate(event, channel, false, true);
  });

  onWindowMessage(ChannelEnum.SET_EQ_SHAPE, async (event, arg) => {
    const channel = ChannelEnum.SET_EQ_SHAPE;
    const [scope, kind, value] = Array.isArray(arg) ? arg : [];
    const validQ = ['off', 'proportional', 'asymmetric'].includes(value);
    const validSmoothing = ['off', 'twelfth', 'third'].includes(value);
    if (
      (scope !== 'eq' && scope !== 'curves') ||
      (kind !== 'q' && kind !== 'smoothing') ||
      (kind === 'q' ? !validQ : scope !== 'curves' || !validSmoothing)
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    if (kind === 'smoothing') {
      state.curveSmoothing = value;
    } else if (scope === 'eq') {
      state.mainBandQ = value;
    } else {
      state.curveBandQ = value;
    }
    await handleUpdate(event, channel, false, true);
  });

  onWindowMessage(ChannelEnum.SET_VOICING, async (event, arg) => {
    const channel = ChannelEnum.SET_VOICING;
    const profileId: string = arg[0];
    const intensity: number = arg[1];

    const dspEq: unknown = arg[2];
    // A preset's rack, sent with its curve (`dspEditAfter` in the window's
    // store), taken only once the voicing is known good.
    const rack: unknown = arg[3];
    if (
      typeof profileId === 'string' &&
      profileId.startsWith('dsp:') &&
      profileId.length > 4 &&
      profileId.length <= 120 &&
      dspEq !== null &&
      typeof dspEq === 'object' &&
      !Array.isArray(dspEq) &&
      Number.isFinite(intensity) &&
      intensity >= 0 &&
      intensity <= voicingIntensityCeiling(true)
    ) {
      applyingLayer('voicing');
      // As many bands as the main EQ takes, not the rack's budget: the curve
      // plays here (`presetCurveClamp.ts`). At the strength it is sent with,
      // so the Curve card's edits keep the Strength it shows.
      state.voicing = {
        ...dspPresetVoicing(profileId.slice(4), clampPresetCurve(dspEq)),
        intensity,
      };
      stageOutputDsp?.(rack);
      await handleUpdate(event, channel, false, true);
      return;
    }

    const isExistingApoOverride =
      profileId !== '' &&
      state.voicing?.profileId === profileId &&
      Boolean(state.voicing.apoOverride);
    if (
      typeof profileId !== 'string' ||
      (profileId !== '' &&
        !getVoicingProfile(profileId) &&
        !isExistingApoOverride) ||
      !Number.isFinite(intensity)
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    applyingLayer('voicing');
    // The voicing is a layer of its own, so this never touches state.filters.
    state.voicing = {
      profileId,
      intensity: Math.min(
        voicingIntensityCeiling(isExistingApoOverride),
        Math.max(0, intensity),
      ),
      ...(isExistingApoOverride
        ? { apoOverride: state.voicing?.apoOverride }
        : {}),
    };
    stageOutputDsp?.(rack);

    await handleUpdate(event, channel, false, true);
  });

  /*
   * How much of the published correction to apply, and whether to keep it.
   *
   * Only the strength travels, never the filters: those arrive once when a
   * measurement is applied and are not something the renderer should be able to
   * rewrite. Undefined clears the layer outright, which is what the chip's X
   * means — and unlike the old behaviour it takes nothing of the user's with it.
   */
  onWindowMessage(ChannelEnum.SET_HEADPHONE, async (event, arg) => {
    const channel = ChannelEnum.SET_HEADPHONE;
    const intensity: unknown = arg?.[0];

    if (intensity === undefined || intensity === null) {
      applyingLayer('headphone');
      state.headphone = undefined;
      state.headset = undefined;
      state.headsetTarget = undefined;
      state.headsetSource = undefined;
      await handleUpdate(event, channel, false, true);
      return;
    }

    if (typeof intensity !== 'number' || !Number.isFinite(intensity)) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    if (!state.headphone) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    applyingLayer('headphone');
    state.headphone = {
      ...state.headphone,
      intensity: Math.min(1, Math.max(0, intensity)),
    };

    await handleUpdate(event, channel, false, true);
  });

  onWindowMessage(ChannelEnum.SET_DRIVER, async (event, arg) => {
    const channel = ChannelEnum.SET_DRIVER;
    const profileId: string = arg[0];
    const intensity: number = arg[1];

    const isExistingApoOverride =
      state.driver?.profileId === profileId &&
      Boolean(state.driver.apoOverride);
    if (
      typeof profileId !== 'string' ||
      (profileId !== '' &&
        !getDriverProfile(profileId) &&
        !isExistingApoOverride) ||
      !Number.isFinite(intensity)
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    applyingLayer('driver');
    // Its own layer, like the voicing: never touches state.filters, so the
    // user's bands survive switching driver types and switching back.
    state.driver = {
      profileId,
      intensity: Math.min(
        voicingIntensityCeiling(isExistingApoOverride),
        Math.max(0, intensity),
      ),
      ...(isExistingApoOverride
        ? { apoOverride: state.driver?.apoOverride }
        : {}),
    };

    await handleUpdate(event, channel, false, true);
  });

  /**
   * Store what Smart EQ measured, as a layer of its own.
   *
   * Same contract as the voicing and the driver: this never touches
   * state.filters. Smart EQ used to write its answer straight into the user's
   * bands, which meant a measurement silently overwrote a tuning somebody had
   * built by hand and there was no way to undo one without losing the other. As a
   * layer the two are independent in both directions — clearing the reference
   * leaves the correction standing, and clearing the correction leaves the bands
   * and the reference alone.
   *
   * An empty or unusable payload removes the layer, which is how the "Also
   * applied" chip clears it.
   */
  onWindowMessage(ChannelEnum.SET_SMART_EQ, async (event, arg) => {
    const channel = ChannelEnum.SET_SMART_EQ;
    const settings = arg?.[0];

    if (
      settings !== undefined &&
      settings !== null &&
      typeof settings !== 'object'
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    applyingLayer('smart');
    state.smartEq = sanitizeSmartEqSettings(settings);
    await handleUpdate(event, channel, false, true);
  });

  /**
   * Take a layer out of the config, or put it back, without touching its
   * settings.
   *
   * The whole of it is a list of feature names the writer skips. There is nothing
   * to stash and nothing to reconstruct, so there is no half-applied state to
   * land in — which is exactly what went wrong when the bands were switched off
   * by clearing them one at a time and restoring them one at a time.
   *
   * The preamp follows for free: it is measured over what was actually written,
   * so switching a boosting layer off gives its headroom straight back.
   */
  onWindowMessage(ChannelEnum.SET_LAYER_BYPASS, async (event, arg) => {
    const channel = ChannelEnum.SET_LAYER_BYPASS;
    const feature = arg?.[0];
    const isBypassed = arg?.[1];

    if (
      !APO_LAYERS.includes(feature as TApoLayer) ||
      typeof isBypassed !== 'boolean'
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    // Rebuilt from APO_FEATURES rather than pushed onto, so the list keeps one
    // order and cannot collect duplicates however often the switch is pressed.
    const wanted = new Set(state.bypassed ?? []);
    if (isBypassed) {
      wanted.add(feature as TApoLayer);
    } else {
      wanted.delete(feature as TApoLayer);
    }
    const bypassed = APO_LAYERS.filter((entry) => wanted.has(entry));
    state.bypassed = bypassed.length ? [...bypassed] : undefined;

    await handleUpdate(event, channel, false, true);
  });
};
