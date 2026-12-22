/* FluidEQ — GPL-3.0-or-later */

import { useRef, useState } from 'react';
import type { IDspSettings } from '../../common/dsp/chain';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import type { ErrorDescription } from '../../common/errors';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { setVoicing as setVoicingApi } from '../utils/equalizerApi';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import {
  activeDspPresetId,
  resolveDspPreset,
  resolveDspPresetCurve,
} from './dspPresetCatalog';
import { noteUsedPresets } from './lastUsedPresets';
import { holdRackForApo, releaseRackHold } from './rackHeldForApo';
import { dspEditAfter, readDspOutputKey } from './store';
import { dspPresetVoicing } from '../../common/dsp/presetVoicing';

/**
 * Put a preset on: its tone into the main EQ, its rack into the rack.
 *
 * The tone is the Preset layer, played by either engine after everything
 * else and drawn on the EQ page (`presetCurve.ts`), so a preset sounds the
 * same through both. A preset with no tone of its own, and None, take the
 * layer away rather than leaving the last preset's curve under a new rack;
 * so does any other voicing, the one tonal layer this replaces. The two
 * reach the engine as one change: the rack rides the curve's message.
 *
 * `quick` is a pick made for the whole machine — the equaliser page's picker
 * and a game's sound. Under Equalizer APO, which has no rack, that leaves the
 * rack off and says so (`rackHeldForApo.ts`), and a switch to the FluidEQ
 * Engine puts it on (`RackFollowsEngine`). The DSP page's own picker sets the
 * rack either way: under APO that page is the Library player's rack.
 */
export const useDspPresetSelection = (
  current: IDspSettings,
  onChange: (next: IDspSettings) => void,
  onCommit: () => void,
  quick = false,
) => {
  const { voicing, setVoicing, setGlobalError } = useFluidEqLayers();
  // Read at the press, from the answer the window keeps current. Asking main
  // on mount instead ran the engine helper again every time a picker holding
  // this mounted — the equaliser's toolbar, the DSP page's bar, a game's row —
  // and a mount's answer is no fresher at the press than the window's.
  const status = useKnownAudioEngineStatus();
  const [selecting, setSelecting] = useState(false);
  const selection = useRef(0);
  const apply = async (id: string) => {
    const next = resolveDspPreset(id, current);
    if (!next) {
      return;
    }
    // What is leaving too, a preset a song or a chat put on among them: it
    // is what a press of None is most often wanted back from.
    noteUsedPresets([
      activeDspPresetId(current, voicing) || rackModifiedFrom(current),
      id,
    ]);
    selection.current += 1;
    const revision = selection.current;
    // The rack here belongs to whichever output is open: one opened while
    // the curve was on its way must not be given this preset.
    const output = readDspOutputKey();
    const isWanted = () =>
      revision === selection.current && output === readDspOutputKey();
    const heldForApo = quick && status?.engine === 'apo' && id !== 'none';
    const rack = heldForApo
      ? { ...next, enabled: false, gameMode: false }
      : next;
    // The rack goes to main with the curve, so both land in one write
    // (`dspEditAfter`); the store takes it only once main has answered, and
    // sends the same rack again, which writes nothing new. Every caller hands
    // in the store's own `applyDspSettings` and `persistDspSettings`.
    const carried = dspEditAfter({ kind: 'apply', settings: rack });
    const putCurveOn = async () => {
      const curve = resolveDspPresetCurve(id);
      if (curve) {
        setSelecting(true);
        const layer = dspPresetVoicing(id, curve);
        await setVoicingApi(layer.profileId, 1, curve, carried);
        if (isWanted()) {
          setVoicing(layer);
        }
      } else if (voicing?.profileId || voicing?.apoOverride) {
        setSelecting(true);
        await setVoicingApi('', 1, undefined, carried);
        if (isWanted()) {
          setVoicing({ profileId: '', intensity: 1 });
        }
      }
    };
    try {
      await putCurveOn().catch((error: unknown) =>
        setGlobalError(error as ErrorDescription),
      );
      // Put on even where the curve failed: main takes the rack before the
      // curve's write (an engine that cannot be written to fails after), so
      // the window holds it too, or the two disagree until the next rack edit.
      if (isWanted()) {
        if (heldForApo) {
          holdRackForApo(next.presetId);
        } else {
          releaseRackHold();
        }
        onChange(rack);
        onCommit();
      }
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      if (revision === selection.current) {
        setSelecting(false);
      }
    }
  };
  return { apply, selecting };
};
