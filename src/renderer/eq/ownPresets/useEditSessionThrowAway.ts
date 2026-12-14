/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoicingSettings } from '../../../common/constants';
import {
  dspPresetVoicing,
  dspVoicingCurve,
  dspVoicingPresetId,
} from '../../../common/dsp/presetVoicing';
import { resolveDspPresetCurve } from '../../dsp/dspPresetCatalog';
import type { IOutputDspEdit } from '../../../common/outputSettings';
import {
  applyDspSettings,
  dspEditAfter,
  persistDspSettings,
} from '../../dsp/store';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { setVoicing as setVoicingApi } from '../../utils/equalizerApi';
import { settleDraftCurve } from './draftCurveSend';
import {
  endPresetEditSession,
  readPresetEditRestore,
  readPresetEditSession,
  type IPresetEditRestore,
} from './presetEditSession';

/**
 * Throwing away whatever session is open — a preset's or a Gaming profile's
 * (`presetEditSession.ts`): the rack and the layer that played before it put
 * back, and the session closed, nothing kept. Shared by both Discards and by
 * a session begun over another one, which throws the open one away first.
 *
 * Answers what was put back, so whoever opens the next session records that
 * as its "before": the window's own copy of the layer is still the draft's
 * until the next render.
 */
const useEditSessionThrowAway = () => {
  const { setVoicing } = useFluidEqLayers();

  /**
   * The layer that played before, played again. A preset's curve is sent as
   * it was heard; any other voicing by its own name and strength. The rack
   * put back rides the same message, so the engine hears both at once.
   */
  const putBack = async (
    before: IVoicingSettings | undefined,
    rack: IOutputDspEdit | undefined,
  ) => {
    const presetOfLayer = dspVoicingPresetId(before);
    if (!before?.profileId) {
      await setVoicingApi('', 1, undefined, rack);
      setVoicing({ profileId: '', intensity: 1 });
      return;
    }
    if (presetOfLayer === undefined) {
      await setVoicingApi(before.profileId, before.intensity, undefined, rack);
      setVoicing(before);
      return;
    }
    const curve =
      (before.intensity === 1
        ? resolveDspPresetCurve(presetOfLayer)
        : undefined) ?? dspVoicingCurve(before);
    if (!curve) {
      await setVoicingApi('', 1, undefined, rack);
      setVoicing({ profileId: '', intensity: 1 });
      return;
    }
    await setVoicingApi(before.profileId, 1, curve, rack);
    setVoicing(dspPresetVoicing(presetOfLayer, curve));
  };

  return async (): Promise<IPresetEditRestore | undefined> => {
    const restore = readPresetEditRestore();
    if (!readPresetEditSession() || !restore) {
      return undefined;
    }
    await settleDraftCurve(true);
    try {
      await putBack(
        restore.voicing,
        dspEditAfter({ kind: 'apply', settings: restore.dsp }),
      );
    } finally {
      // Put back whether or not the layer could be: main took the rack with
      // the layer's message, and the rack was always restored first.
      applyDspSettings(restore.dsp);
      persistDspSettings();
    }
    endPresetEditSession();
    return restore;
  };
};

export default useEditSessionThrowAway;
