/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The rack a curve message carries is the rack the store then holds.
 *
 * A pick used to reach the engine as two writes, the curve first and the
 * rack 90 to 480 ms later (engine.log, 2026-12-14), so the new curve played
 * under the old rack. The rack now rides the curve's own message
 * (`dspEditAfter`), worked out before the store takes the step; if the two
 * disagreed, main would write one rack with the curve and the store's own
 * send a moment later would write another: the two writes again.
 */
import { showOutputEditor } from '__tests__/utils/outputEditorFixture';
import ChannelEnum from '../../../common/channels';
import type { IOutputDspEdit } from '../../../common/outputSettings';
import { DSP_DEFAULTS, IDspSettings } from '../../../common/dsp/chain';
import { DSP_PRESETS } from '../../../common/dsp/presets';
import {
  adoptOutputDsp,
  applyDspSettings,
  dspEditAfter,
  endDspLoan,
  lendDspSettings,
  persistDspSettings,
} from '../../../renderer/dsp/store';
import { resetRackGate } from '../../../renderer/dsp/rackPlacement';
import { resetSystemDspChain } from '../../../renderer/dsp/systemChain';

/** Every rack edit the store sent main, in order. */
let editsSent: IOutputDspEdit[] = [];
let generation = 0;

const presetRack = (id: string): IDspSettings => {
  const preset = DSP_PRESETS.find((candidate) => candidate.id === id);
  if (!preset) {
    throw new Error(`No preset ${id}`);
  }
  return preset.settings;
};

const ROCK = presetRack('rock');
const REPAIR = presetRack('lossy-repair');

/** Main's side of `SET_SYSTEM_DSP_CHAIN`: every send written, answered a microtask later. */
const installBridge = (): void => {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>();
  window.electron = {
    ipcRenderer: {
      sendMessage: (channel: string, values: unknown[], requestId?: number) => {
        if (channel !== ChannelEnum.SET_SYSTEM_DSP_CHAIN) {
          return;
        }
        editsSent.push(values[1] as IOutputDspEdit);
        Promise.resolve().then(() =>
          [...(listeners.get(channel) ?? [])].forEach((listener) =>
            listener({ result: 'written' }, requestId),
          ),
        );
      },
      on: (channel: string, listener: (...args: unknown[]) => void) => {
        const onChannel = listeners.get(channel) ?? new Set();
        onChannel.add(listener);
        listeners.set(channel, onChannel);
        return () => onChannel.delete(listener);
      },
    },
  } as unknown as typeof window.electron;
};

const lastSent = (): IOutputDspEdit | undefined =>
  editsSent[editsSent.length - 1];

beforeEach(() => {
  resetRackGate({ eqLoaded: true });
  installBridge();
  generation += 1;
  const snapshot = showOutputEditor(undefined, undefined, generation);
  adoptOutputDsp({ ...snapshot, dsp: DSP_DEFAULTS });
  // The store is a module singleton: every case starts from the defaults,
  // owned outright, with the record and the de-duplication cleared.
  endDspLoan(false);
  applyDspSettings(DSP_DEFAULTS);
  persistDspSettings();
  editsSent = [];
  resetSystemDspChain();
});

describe('The rack a curve message carries', () => {
  it('is the rack a pick then holds and sends', () => {
    const carried = dspEditAfter({ kind: 'apply', settings: ROCK });
    // The control: carried before the step, it is not the rack held now.
    expect(carried?.settings).not.toEqual(dspEditAfter()?.settings);
    expect(carried?.settings.presetId).toBe(ROCK.presetId);

    applyDspSettings(ROCK);
    persistDspSettings();

    expect(lastSent()).toEqual(carried);
  });

  it('is a song lending its rack, the listener’s own kept as what is saved', () => {
    applyDspSettings(ROCK);
    persistDspSettings();
    const carried = dspEditAfter({ kind: 'lend', settings: REPAIR });
    expect(carried?.settings.presetId).toBe(REPAIR.presetId);
    expect(carried?.savedSettings?.presetId).toBe(ROCK.presetId);

    lendDspSettings(REPAIR);

    expect(lastSent()).toEqual(carried);
  });

  it('is the listener’s own back when a song gives its rack back', () => {
    applyDspSettings(ROCK);
    persistDspSettings();
    lendDspSettings(REPAIR);
    const carried = dspEditAfter({ kind: 'endLoan', restore: true });
    expect(carried?.settings.presetId).toBe(ROCK.presetId);

    endDspLoan(true);

    expect(lastSent()).toEqual(carried);
  });

  it('is the next song’s rack when one song follows another, the listener’s own still saved', () => {
    applyDspSettings(ROCK);
    persistDspSettings();
    lendDspSettings(REPAIR);
    const carried = dspEditAfter(
      { kind: 'endLoan', restore: true },
      { kind: 'lend', settings: DSP_DEFAULTS },
    );
    expect(carried?.savedSettings?.presetId).toBe(ROCK.presetId);

    endDspLoan(true);
    lendDspSettings(DSP_DEFAULTS);

    expect(lastSent()).toEqual(carried);
  });
});
