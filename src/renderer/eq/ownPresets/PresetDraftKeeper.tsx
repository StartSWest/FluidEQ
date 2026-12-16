/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import { useDspSettings } from '../../dsp/store';
import {
  findUserDspPreset,
  useUserDspPresetsState,
} from '../../dsp/userDspPresets';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { reportError } from '../../utils/logger';
import { useOutputEditor } from '../../utils/outputEditor';
import {
  howDraftReturns,
  keptDraftOf,
  parseKeptDraft,
  PRESET_DRAFT_KEY,
} from './presetDraftKept';
import {
  readPresetEditRestore,
  readPresetEditSession,
  reopenPresetEdit,
  usePresetEditSession,
} from './presetEditSession';

const forget = () => {
  try {
    window.localStorage.removeItem(PRESET_DRAFT_KEY);
  } catch (error) {
    reportError('Forgetting the kept preset draft', error);
  }
};

/**
 * A preset's draft kept across closing FluidEQ (Ivan, 2026-12-15: it "must
 * survive closing FluidEQ and come back the same after reopening it").
 * Mounted once beside `PresetEditLive`; renders nothing.
 *
 * Written down at every change of the draft, its rack while it plays and
 * the output it is edited on, and forgotten when it is saved or discarded:
 * one `localStorage` value, which is replaced whole, never half-written.
 *
 * Brought back once at launch, when the output and its rack have come from
 * main and the listener's own presets are read, since how it returns
 * depends on all three (`howDraftReturns`). Until then nothing is written,
 * so the launch's empty session never erases the draft it is about to
 * bring back; and if the presets cannot be read, the kept draft waits,
 * untouched, rather than being judged against a list that is not there.
 */
const PresetDraftKeeper = () => {
  const session = usePresetEditSession();
  const rack = useDspSettings();
  const { voicing } = useFluidEqLayers();
  const outputId = useOutputEditor().editor?.device.id;
  const presets = useUserDspPresetsState();
  const [isBack, setBack] = useState(false);

  useEffect(() => {
    if (isBack || outputId === undefined || !presets.isLoaded) {
      return;
    }
    setBack(true);
    // Something opened before the draft could come back keeps its place;
    // the kept one is replaced by it below, as any later edit replaces it.
    if (readPresetEditSession()) {
      return;
    }
    let text: string | null = null;
    try {
      text = window.localStorage.getItem(PRESET_DRAFT_KEY);
    } catch (error) {
      reportError('Reading the kept preset draft', error);
    }
    const kept = parseKeptDraft(text);
    if (!kept) {
      return;
    }
    const returns = howDraftReturns(kept, {
      outputId,
      rackPresetId: rack.presetId,
      voicing,
      hasPreset: (id) => findUserDspPreset(id) !== undefined,
    });
    // A dropped draft is forgotten by the write below: no draft is open.
    if (returns.kind === 'drop') {
      return;
    }
    reopenPresetEdit(
      kept,
      returns.kind === 'playing'
        ? { before: returns.before }
        : { parked: { rack: returns.rack } },
    );
  }, [isBack, outputId, presets.isLoaded, rack.presetId, voicing]);

  useEffect(() => {
    if (!isBack || outputId === undefined) {
      return;
    }
    const kept = keptDraftOf(session, readPresetEditRestore(), outputId, rack);
    if (!kept) {
      forget();
      return;
    }
    try {
      window.localStorage.setItem(PRESET_DRAFT_KEY, JSON.stringify(kept));
    } catch (error) {
      reportError('Keeping the preset draft for the next launch', error);
    }
  }, [isBack, outputId, rack, session]);

  return null;
};

export default PresetDraftKeeper;
