/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { IDspSettings, IEqSettings } from '../../../common/dsp/chain';
import type { ErrorDescription } from '../../../common/errors';
import { resolveDspPreset } from '../../dsp/dspPresetCatalog';
import { openDspSection } from '../../dsp/openSection';
import { releaseRackHold } from '../../dsp/rackHeldForApo';
import {
  applyDspSettings,
  persistDspSettings,
  readDspSettings,
} from '../../dsp/store';
import {
  addUserDspPreset,
  findUserDspPreset,
  updateUserDspPreset,
} from '../../dsp/userDspPresets';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { isFeatureOn } from '../../utils/features';
import openPresetTab from '../openPresetTab';
import { flatCurve } from './presetEditBands';
import { settleDraftCurve } from './draftCurveSend';
import { openPresetEditPage } from './presetEditPages';
import {
  endPresetEditSession,
  readPresetEditSession,
  sessionCurve,
  startPresetEditSession,
  type IPresetEditRestore,
} from './presetEditSession';
import useEditSessionThrowAway from './useEditSessionThrowAway';

export interface IPresetEditStart {
  presetId: string;
  name: string;
  isNew: boolean;
  curve: IEqSettings;
  rack: IDspSettings;
}

/**
 * Opening, keeping and throwing away a preset being edited
 * (`presetEditSession.ts`). Opening one lands on the DSP page's Curve filter,
 * where the copy is edited; Save and Discard end on the EQ page's Preset tab,
 * where the preset just made or left stands in Yours.
 */
const usePresetEditActions = () => {
  const { voicing, setGlobalError } = useFluidEqLayers();
  const throwAway = useEditSessionThrowAway();
  const [isBusy, setBusy] = useState(false);

  const open = (start: IPresetEditStart, before: IPresetEditRestore) => {
    startPresetEditSession(start, before);
    // The rack is the DSP page's own while the session lasts: what it plays
    // is what Save keeps. Off under Equalizer APO for a quick pick, so the
    // hold that keeps it off is let go here, where it is edited on purpose.
    releaseRackHold();
    applyDspSettings({
      ...start.rack,
      enabled: true,
      presetId: start.presetId,
    });
    persistDspSettings();
    // With the DSP part switched off there is no DSP page: the curve is
    // edited on the EQ page's Preset tab, where it plays, and the rack put on
    // above is only what Save keeps again, untouched (`EqPresetTab`).
    if (!isFeatureOn('dsp')) {
      openPresetTab();
      return;
    }
    openDspSection('curve');
    openPresetEditPage('dsp');
  };

  /**
   * The draft's rack and curve put on, and the DSP page on its Curve, where
   * both are edited (Ivan, 2026-12-02, "One Curve filter"). A session still
   * open — a Gaming profile's, left in the Lab — is thrown away first, as a
   * pick over it would throw it away, and what it put back is the new
   * session's "before".
   */
  const begin = (start: IPresetEditStart) => {
    if (!readPresetEditSession()) {
      open(start, { dsp: readDspSettings(), voicing });
      return;
    }
    throwAway()
      .then((before) =>
        open(start, before ?? { dsp: readDspSettings(), voicing }),
      )
      .catch((error: unknown) => setGlobalError(error as ErrorDescription));
  };

  /**
   * One of the listener's own, as it was kept: its rack as a pick would put
   * it on (the listener's crossfade, level and head kept), and its curve, or
   * a flat one to shape where it was kept before curves left the rack.
   */
  const beginExisting = (presetId: string) => {
    const saved = findUserDspPreset(presetId);
    const rack = saved && resolveDspPreset(saved.id, readDspSettings());
    if (!saved || !rack) {
      return;
    }
    begin({
      presetId: saved.id,
      name: saved.name,
      isNew: false,
      curve: saved.curve ?? flatCurve(),
      rack,
    });
  };

  const finish = () => {
    endPresetEditSession();
    openPresetTab();
  };

  /** Everything as it was before the session; nothing kept. */
  const discard = async () => {
    if (!readPresetEditSession() || isBusy) {
      return;
    }
    setBusy(true);
    try {
      if (await throwAway()) {
        finish();
      }
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      setBusy(false);
    }
  };

  /**
   * The curve as shaped and the rack as the DSP page holds it, kept together;
   * the preset then stays on, chosen, as a pick would leave it.
   */
  const save = async () => {
    const session = readPresetEditSession();
    // A Gaming profile is kept by the Lab's own Save (`useGamingProfileEdit`).
    if (!session || session.gaming || isBusy) {
      return;
    }
    setBusy(true);
    try {
      const curve = sessionCurve(session);
      await settleDraftCurve(false);
      const rack = readDspSettings();
      const saved = session.isNew
        ? await addUserDspPreset(session.name, rack, curve, session.presetId)
        : await updateUserDspPreset(session.presetId, rack, curve);
      if (saved) {
        applyDspSettings({ ...readDspSettings(), presetId: saved.id });
        persistDspSettings();
      }
      finish();
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      setBusy(false);
    }
  };

  return { begin, beginExisting, discard, save, isBusy };
};

export default usePresetEditActions;
