/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { dspVoicingPresetId } from '../../common/dsp/presetVoicing';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import { reportError } from '../utils/logger';
import useMainOutputEditor from '../utils/useMainOutputEditor';
import { useIsMainEdited } from '../utils/useMainEditorWhile';
import { readOutputEditor } from '../utils/outputEditor';
import { resolveDspPreset } from './dspPresetCatalog';
import { keepHeldRackWithPreset } from './presetRackWithChip';
import {
  holdRackForApo,
  rackHeldForApo,
  releaseRackHold,
} from './rackHeldForApo';
import { applyDspSettings, persistDspSettings, readDspSettings } from './store';

/**
 * A preset is one choice on both engines: its curve plays on either, its
 * rack only where a rack can run for the whole machine.
 *
 * The curve is the Preset layer of the main EQ and crosses an engine switch
 * by itself. The rack does not: Equalizer APO has none, so there a preset
 * picked for the whole machine leaves it off (`useDspPresetSelection`).
 * Without this, a switch to the FluidEQ Engine brought the curve back
 * without the rest of the preset, and a switch to Equalizer APO left a rack
 * on that APO cannot play — which then ran on the Library player alone.
 *
 * Only at a switch, and only for the preset the Preset layer names: a rack
 * switched off by hand stays off, and one switched on by hand under
 * Equalizer APO — for the Library player — stays on. The hold is written
 * down so it outlives a restart between the two switches.
 *
 * Headless, beside the window's other always-on engines: a switch is made in
 * a dialog over any page.
 *
 * The main output's rack: a switch with a second output left in "Edit sound"
 * returns the editor to the main output first and follows the switch once
 * the window has it. Taken on the edited output, it held the second output's
 * rack off and left the main output's playing on an engine that has none.
 */
const RackFollowsEngine = () => {
  // Follows the answer `AppContent` holds rather than asking again.
  const status = useKnownAudioEngineStatus();
  const { voicing, bypassed } = useFluidEqLayers();
  const engine = status?.engine ?? null;
  const previous = useRef(engine);
  const isMainEdited = useIsMainEdited();
  const enterMainEditor = useMainOutputEditor();
  /** A switch not yet followed, waiting for the main output to be edited. */
  const owed = useRef<typeof engine>(null);

  useEffect(() => {
    const was = previous.current;
    previous.current = engine;
    if (was !== null && engine !== null && was !== engine) {
      owed.current = engine;
    }
    if (owed.current === null || owed.current !== engine) {
      return;
    }
    if (!isMainEdited) {
      enterMainEditor().catch((error: unknown) => {
        owed.current = null;
        reportError(
          'Could not follow the engine switch on the main output',
          error,
        );
      });
      return;
    }
    owed.current = null;
    const settings = readDspSettings();
    if (engine === 'apo') {
      const picked = settings.presetId;
      if (
        settings.enabled &&
        picked !== '' &&
        dspVoicingPresetId(voicing) === picked
      ) {
        holdRackForApo(picked);
        applyDspSettings({ ...settings, enabled: false, gameMode: false });
        persistDspSettings();
      }
      return;
    }
    const held = rackHeldForApo();
    releaseRackHold();
    if (
      engine === 'fluid' &&
      held !== undefined &&
      held === settings.presetId &&
      !settings.enabled
    ) {
      // Silenced on its chip in Also applied: the rack stays out with its
      // preset and comes back with the chip, or the switch would bring half
      // of a preset back behind a chip drawn switched off.
      if (
        bypassed.includes('voicing') &&
        dspVoicingPresetId(voicing) === held
      ) {
        keepHeldRackWithPreset(
          readOutputEditor().editor?.device.id ?? '',
          held,
        );
        return;
      }
      // The whole rack again, Game mode and all, rather than the switch alone:
      // the hold cleared what APO cannot use.
      const next = resolveDspPreset(held, settings);
      if (next) {
        applyDspSettings(next);
        persistDspSettings();
      }
    }
  }, [engine, voicing, bypassed, isMainEdited, enterMainEditor]);

  return null;
};

export default RackFollowsEngine;
