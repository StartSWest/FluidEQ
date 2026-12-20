/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { editableCurve } from '../../common/dsp/curveOrigin';
import { dspVoicingPresetId } from '../../common/dsp/presetVoicing';
import type { ErrorDescription } from '../../common/errors';
import { yoursGamingProfileId } from '../../common/gaming';
import { persistDspSettings, readDspSettings } from '../dsp/store';
import { settleDraftCurve } from '../eq/ownPresets/draftCurveSend';
import { flatCurve } from '../eq/ownPresets/presetEditBands';
import {
  endPresetEditSession,
  readPresetEditSession,
  startPresetEditSession,
  type IPresetEditRestore,
} from '../eq/ownPresets/presetEditSession';
import useEditSessionThrowAway from '../eq/ownPresets/useEditSessionThrowAway';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { saveGamingProfile, updateGamingProfile } from '../utils/gamingApi';
import { updateGameProfile } from './gameProfiles';
import { sayGameCopyChanged, sayGamingProfilesChanged } from './useGamingData';

/** The id a curve is written under when nothing names one. */
const CUSTOM_CURVE_ID = 'custom';

export interface IGamingEditStart {
  gameId: string;
  gameName: string;
  /** The copy's name: "{profile} (copy)", or the profile's own. */
  name: string;
  /** One of the listener's own, edited in place; absent for a copy. */
  yoursId?: string;
}

/**
 * Opening, keeping and throwing away a Gaming profile edited in the Lab
 * (frame 5 of the approved "One Curve filter" mockup): the preset copy's
 * session, bar and violet card, saving a profile instead of a preset.
 *
 * The game's copy is the sound on while it lasts, so the rack is the Lab's
 * as it stands — nothing is put on to begin — and the draft curve plays as
 * the game's own curve layer, under the layer's own id, so the profile keeps
 * the curve where a pick of it puts one. Save writes what the copy plays
 * into the profile, by the same requests as the Save menu: a new profile of
 * the listener's own, which the game then starts from, or the one being
 * edited. Discard puts the rack and the layer back as they were, and the
 * game's copy with them, since the copy is what plays.
 */
const useGamingProfileEdit = () => {
  const { voicing, setGlobalError } = useFluidEqLayers();
  const throwAway = useEditSessionThrowAway();
  const [isBusy, setBusy] = useState(false);

  const open = (start: IGamingEditStart, before: IPresetEditRestore) => {
    const rack = before.dsp;
    startPresetEditSession(
      {
        presetId:
          dspVoicingPresetId(before.voicing) ??
          (rack.presetId || rack.modifiedFrom || CUSTOM_CURVE_ID),
        name: start.name,
        isNew: start.yoursId === undefined,
        curve: editableCurve(before.voicing) ?? flatCurve(),
        gaming: {
          gameId: start.gameId,
          gameName: start.gameName,
          ...(start.yoursId === undefined ? {} : { yoursId: start.yoursId }),
        },
      },
      before,
    );
  };

  /**
   * The copy opened on what the game plays now. A session still open — a
   * preset's, left on the DSP page — is thrown away first, and what it put
   * back is what this one starts from.
   */
  const begin = (start: IGamingEditStart): Promise<void> => {
    if (!readPresetEditSession()) {
      open(start, { dsp: readDspSettings(), voicing });
      return Promise.resolve();
    }
    return throwAway().then((before) =>
      open(start, before ?? { dsp: readDspSettings(), voicing }),
    );
  };

  /** The game's sound as it was before the session; nothing kept. */
  const discard = async () => {
    if (!readPresetEditSession()?.gaming || isBusy) {
      return;
    }
    setBusy(true);
    try {
      await throwAway();
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      setBusy(false);
    }
  };

  /** What the game's copy plays now, kept as the profile. */
  const save = async () => {
    const session = readPresetEditSession();
    const target = session?.gaming;
    if (!session || !target || isBusy) {
      return;
    }
    setBusy(true);
    try {
      // Main reads the profile from the sound playing: the draft's last
      // curve has to have landed there, and the rack with it.
      await settleDraftCurve(false);
      persistDspSettings();
      if (target.yoursId === undefined) {
        const saved = await saveGamingProfile(
          target.gameId,
          session.name,
          target.gameName,
        );
        updateGameProfile(target.gameId, {
          profileId: yoursGamingProfileId(saved.id),
        });
      } else {
        await updateGamingProfile(target.yoursId, target.gameId);
      }
      endPresetEditSession();
      sayGamingProfilesChanged();
      sayGameCopyChanged();
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      setBusy(false);
    }
  };

  return { begin, discard, save, throwAway, isBusy };
};

export default useGamingProfileEdit;
