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
  askToFinishDraftFirst,
  endPresetEditSession,
  readPresetEditSession,
  resumePresetEdit,
  sessionCurve,
  setPresetEditAside,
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

  /**
   * Where a draft is edited: the DSP page's Curve. With the DSP part
   * switched off there is no DSP page: the curve is edited in place of the
   * presets, on the Preset tab where Edit was pressed (`PresetCurveEdit`),
   * and the rack is only what Save keeps again, untouched. Nothing else is
   * opened or shown, so closing the editor leaves the window as Edit found
   * it.
   */
  const showEditor = () => {
    if (!isFeatureOn('dsp')) {
      return;
    }
    openDspSection('curve');
    openPresetEditPage('dsp');
  };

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
    showEditor();
  };

  /**
   * Back to a draft kept meanwhile (Ivan, 2026-12-15: "keep the draft but
   * be able to navigate"): one parked by a pick is played again, its rack
   * and its curve, over what plays now, which Discard then puts back; one
   * put aside is shown again. Either way its editor is opened.
   */
  const backTo = () => {
    const session = readPresetEditSession();
    if (!session || session.gaming) {
      return;
    }
    if (session.parked) {
      const before = { dsp: readDspSettings(), voicing };
      releaseRackHold();
      applyDspSettings({
        ...session.parked.rack,
        enabled: true,
        presetId: session.presetId,
      });
      persistDspSettings();
      resumePresetEdit(before);
    } else {
      setPresetEditAside(false);
    }
    showEditor();
  };

  /**
   * The draft's rack and curve put on, and the DSP page on its Curve, where
   * both are edited (Ivan, 2026-12-02, "One Curve filter"). Edit on the
   * preset whose draft is kept goes back to that draft; on another preset
   * over a changed draft, the draft's bar asks for it to be kept or dropped
   * first, so it is never lost unasked. A session with nothing to keep — or
   * a Gaming profile's, left in the Lab — is thrown away first, as a pick
   * over it would throw it away, and what it put back is the new session's
   * "before".
   */
  const begin = (start: IPresetEditStart) => {
    const kept = readPresetEditSession();
    if (!kept) {
      open(start, { dsp: readDspSettings(), voicing });
      return;
    }
    if (!kept.gaming && kept.presetId === start.presetId) {
      backTo();
      return;
    }
    if (!kept.gaming && kept.isDirty) {
      askToFinishDraftFirst();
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
    // With DSP off the editor stood where the presets were and closes back
    // into them; there is no DSP page to come back from.
    if (isFeatureOn('dsp')) {
      openPresetTab();
    }
  };

  /**
   * Everything as it was before the session; nothing kept. A parked draft
   * plays nothing and has nothing to put back: what plays is what was
   * picked over it, and it stays. Answers whether the session closed.
   */
  const discard = async (): Promise<boolean> => {
    const session = readPresetEditSession();
    if (!session || isBusy) {
      return false;
    }
    if (session.parked) {
      endPresetEditSession();
      return true;
    }
    setBusy(true);
    try {
      if (await throwAway()) {
        finish();
        return true;
      }
      return false;
    } catch (error) {
      setGlobalError(error as ErrorDescription);
      return false;
    } finally {
      setBusy(false);
    }
  };

  /**
   * The curve as shaped and the rack as the DSP page holds it, kept together;
   * the preset then stays on, chosen, as a pick would leave it. A parked
   * draft is kept into its own preset alone, with the rack it was heard
   * with, and what plays — what was picked over it — is left as it is.
   * Answers whether it was kept and the session closed.
   */
  const save = async (): Promise<boolean> => {
    const session = readPresetEditSession();
    // A Gaming profile is kept by the Lab's own Save (`useGamingProfileEdit`).
    if (!session || session.gaming || isBusy) {
      return false;
    }
    setBusy(true);
    try {
      const curve = sessionCurve(session);
      const { parked } = session;
      if (!parked) {
        await settleDraftCurve(false);
      }
      const rack = parked ? parked.rack : readDspSettings();
      const saved = session.isNew
        ? await addUserDspPreset(session.name, rack, curve, session.presetId)
        : await updateUserDspPreset(session.presetId, rack, curve);
      if (parked) {
        endPresetEditSession();
        return true;
      }
      if (saved) {
        applyDspSettings({ ...readDspSettings(), presetId: saved.id });
        persistDspSettings();
      }
      finish();
      return true;
    } catch (error) {
      setGlobalError(error as ErrorDescription);
      return false;
    } finally {
      setBusy(false);
    }
  };

  /** With DSP off: the editor put aside to browse, the draft still playing. */
  const putAside = () => setPresetEditAside(true);

  return { begin, beginExisting, backTo, putAside, discard, save, isBusy };
};

export default usePresetEditActions;
