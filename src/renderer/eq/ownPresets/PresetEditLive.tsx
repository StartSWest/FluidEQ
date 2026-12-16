/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef } from 'react';
import type { IDspSettings } from '../../../common/dsp/chain';
import { dspPresetVoicing } from '../../../common/dsp/presetVoicing';
import type { ErrorDescription } from '../../../common/errors';
import { useDspSettings } from '../../dsp/store';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { queueDraftCurve, settleDraftCurve } from './draftCurveSend';
import { draftCurveOf } from './presetEditBands';
import {
  endPresetEditSession,
  markPresetEditDirty,
  parkPresetEdit,
  readPresetEditSession,
  useLivePresetEditSession,
} from './presetEditSession';

/**
 * What makes a preset being edited audible, mounted once in the shell so it
 * lasts across the EQ page and the DSP page: every change to the draft curve
 * becomes the Preset layer — in the window at once, for every chip and line
 * that names it, and in the engine one write at a time — and any change to
 * the rack while the session lasts counts as something to keep. Renders
 * nothing. A draft parked by a pick is not heard, and nothing here acts on
 * it until Back to it plays it again.
 */
const PresetEditLive = () => {
  const session = useLivePresetEditSession();
  const { setVoicing, setGlobalError } = useFluidEqLayers();
  const dsp = useDspSettings();
  const presetId = session?.presetId;
  const base = session?.base;
  const bands = session?.bands;

  const curve = useMemo(
    () => (base && bands ? draftCurveOf(base, bands) : undefined),
    [base, bands],
  );

  useEffect(() => {
    if (presetId === undefined || !curve) {
      return;
    }
    const layer = dspPresetVoicing(presetId, curve);
    setVoicing(layer);
    queueDraftCurve({
      profileId: layer.profileId,
      curve,
      onError: (error) => setGlobalError(error as ErrorDescription),
    });
  }, [curve, presetId, setGlobalError, setVoicing]);

  // The rack the draft was last heard with: what a parked draft keeps.
  const heardRack = useRef<IDspSettings | undefined>(undefined);

  // Another preset picked while a copy is open — the presets, the chain's
  // picker, the title plate, the amp's — and what was picked keeps playing.
  // A draft with changes is kept, parked, with the rack it was heard with,
  // its bar offering Back to it, Save and Discard where the presets are
  // (Ivan, 2026-12-15: "is not switching to other presets ... while editing
  // the curve, not good, we need something there to keep the draft but be
  // able to navigate"); one with nothing to keep, or a Gaming profile's, is
  // closed as before (2026-12-03: the bar said "Editing Pop Rock (copy)"
  // over Dance-pop). Not Discard: that puts back the sound from before the
  // session, over the pick. The rack names the session's id all session
  // long, and an edit of it names none (`''`, the rack modified), so only a
  // pick names another. The curve still waiting to go out is dropped, or it
  // would land on the engine after the pick's.
  const pickedId = dsp.presetId;
  useEffect(() => {
    if (presetId === undefined || pickedId === '' || pickedId === presetId) {
      return;
    }
    settleDraftCurve(true).catch(() => undefined);
    const open = readPresetEditSession();
    if (open && open.isDirty && !open.gaming && heardRack.current) {
      parkPresetEdit(heardRack.current);
      return;
    }
    endPresetEditSession();
  }, [pickedId, presetId]);

  // The rack the session started on, read on the render that began it: the
  // session puts its rack on in the same turn it opens (`usePresetEditActions`).
  const startRack = useRef<{ presetId: string; rack: IDspSettings }>(undefined);
  useEffect(() => {
    if (presetId === undefined) {
      startRack.current = undefined;
      heardRack.current = undefined;
      return;
    }
    // A pick's rack is the pick's, never the draft's (the effect above).
    if (dsp.presetId !== '' && dsp.presetId !== presetId) {
      return;
    }
    heardRack.current = dsp;
    if (startRack.current?.presetId !== presetId) {
      startRack.current = { presetId, rack: dsp };
    } else if (startRack.current.rack !== dsp) {
      markPresetEditDirty();
    }
  }, [dsp, presetId]);

  return null;
};

export default PresetEditLive;
