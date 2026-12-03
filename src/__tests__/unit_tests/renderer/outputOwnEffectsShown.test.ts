/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * When the Output card offers the switch for an output's own effects, and
 * what it lists.
 *
 * Two mistakes this decides against, both silent. Offering it where the
 * FluidEQ Engine is not processing the output — under Equalizer APO, or on
 * an output the engine is not on — would take off the only things working
 * there. And hiding it once the effects are off because the engine changed
 * would leave somebody's THX switched off with nothing on screen to put it
 * back.
 */

import {
  FLUID_ENGINE_CLSID,
  type IFluidEngineEndpoint,
  type IOwnEffect,
} from '../../../common/audioEngine';
import { outputOwnEffects as decide } from '../../../renderer/utils/outputOwnEffects';

const OURS: IOwnEffect = { clsid: FLUID_ENGINE_CLSID, name: 'FluidEQ Engine' };
const THX: IOwnEffect = {
  clsid: '{11111111-2222-3333-4444-555555555555}',
  name: 'THX Spatial Audio',
  maker: 'Razer Inc.',
};
const WINDOWS: IOwnEffect = {
  clsid: '{62DC1A93-AE24-464C-A43E-452F824C4250}',
  name: 'WM LFX APO',
  windows: true,
};

const output = (
  extra: Partial<IFluidEngineEndpoint>,
): IFluidEngineEndpoint => ({
  guid: '{6C0D3E8E-7C57-4C1A-9E32-5F2B7A4C11D0}',
  attached: true,
  backupExists: true,
  ...extra,
});

const HIDDEN = { shown: false, on: false, effects: [] };

/** As the card asks, over a helper that has said it has the commands. */
const outputOwnEffects = (
  endpoint: Parameters<typeof decide>[0],
  engine: Parameters<typeof decide>[1],
  effectsEnabled: boolean,
) => decide(endpoint, engine, effectsEnabled, true);

describe("the Output card's own-effects switch", () => {
  /**
   * Ivan's window, 2026-12-02: the app had landed and the helper beside it
   * was the one from before. That helper reports what runs on every output
   * — it always did — and has no command to act on it, so the switch was
   * there and every press printed the helper's usage text and failed.
   */
  it('is never offered over a helper that has not said it can switch it', () => {
    // Exactly what the older helper reports for an output with THX on it.
    const reported = output({ runs: [THX, OURS, WINDOWS] });
    expect(decide(reported, 'fluid', true, false)).toEqual(HIDDEN);
    // Nor the off state, which only such a helper's successor can have made.
    expect(
      decide(
        output({ runs: [OURS], ownEffectsOff: true, ownEffectsTaken: [THX] }),
        'fluid',
        true,
        false,
      ),
    ).toEqual(HIDDEN);
    // Control: the same reading from a helper that has the commands.
    expect(decide(reported, 'fluid', true, true).shown).toBe(true);
  });

  it('lists what runs beside the engine, and never the engine itself', () => {
    expect(
      outputOwnEffects(output({ runs: [THX, OURS, WINDOWS] }), 'fluid', true),
    ).toEqual({ shown: true, on: true, effects: [THX, WINDOWS] });
  });

  it('knows the engine by its class id whatever the case', () => {
    const lower = { ...OURS, clsid: FLUID_ENGINE_CLSID.toLowerCase() };
    expect(
      outputOwnEffects(output({ runs: [lower, THX] }), 'fluid', true).effects,
    ).toEqual([THX]);
  });

  it('says nothing with no reading of the output', () => {
    // An output connected since the helper ran.
    expect(outputOwnEffects(undefined, 'fluid', true)).toEqual(HIDDEN);
    // A helper from before the switch reports no `runs` at all.
    expect(outputOwnEffects(output({}), 'fluid', true)).toEqual(HIDDEN);
    // Control: the same output with a reading is shown.
    expect(
      outputOwnEffects(output({ runs: [THX, OURS] }), 'fluid', true).shown,
    ).toBe(true);
  });

  it('stays away where nothing but the engine runs', () => {
    expect(outputOwnEffects(output({ runs: [OURS] }), 'fluid', true)).toEqual(
      HIDDEN,
    );
    expect(outputOwnEffects(output({ runs: [] }), 'fluid', true)).toEqual(
      HIDDEN,
    );
  });

  it('is not offered where the FluidEQ Engine is not what processes it', () => {
    const running = output({ runs: [THX, OURS] });
    // Control first: this output, under the engine, is offered.
    expect(outputOwnEffects(running, 'fluid', true).shown).toBe(true);
    // Equalizer APO chosen, or no engine chosen yet.
    expect(outputOwnEffects(running, 'apo', true)).toEqual(HIDDEN);
    expect(outputOwnEffects(running, null, true)).toEqual(HIDDEN);
    // The engine not on this output.
    expect(
      outputOwnEffects(output({ runs: [THX], attached: false }), 'fluid', true),
    ).toEqual(HIDDEN);
    // Windows' enhancements off: nothing runs there, whatever is registered.
    expect(outputOwnEffects(running, 'fluid', false)).toEqual(HIDDEN);
  });

  it('lists what was taken off, for as long as it is off', () => {
    const off = output({
      runs: [OURS],
      ownEffectsOff: true,
      ownEffectsTaken: [THX, WINDOWS],
    });
    const shownOff = { shown: true, on: false, effects: [THX, WINDOWS] };
    expect(outputOwnEffects(off, 'fluid', true)).toEqual(shownOff);
    // Still there to be put back under Equalizer APO, with the engine taken
    // off the output, and with Windows' enhancements off.
    expect(outputOwnEffects(off, 'apo', true)).toEqual(shownOff);
    expect(
      outputOwnEffects({ ...off, attached: false, runs: [] }, 'apo', true),
    ).toEqual(shownOff);
    expect(outputOwnEffects(off, 'fluid', false)).toEqual(shownOff);
  });

  it('lists nothing taken when the helper names none', () => {
    expect(
      outputOwnEffects(
        output({ runs: [OURS], ownEffectsOff: true }),
        'fluid',
        true,
      ),
    ).toEqual({ shown: true, on: false, effects: [] });
  });

  it('reads them as on again when a driver registered over the record', () => {
    // A driver update put THX back while the record still says off: it runs,
    // so the switch is on and a press takes it off once more.
    const back = output({
      runs: [THX, OURS],
      ownEffectsOff: true,
      ownEffectsTaken: [THX, WINDOWS],
    });
    expect(outputOwnEffects(back, 'fluid', true)).toEqual({
      shown: true,
      on: true,
      effects: [THX],
    });
  });
});
