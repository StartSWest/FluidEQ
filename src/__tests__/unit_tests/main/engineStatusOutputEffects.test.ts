/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's own effects, as the helper reports them (Ivan, 2026-12-02:
 * "same way we were able to disable mic brand FX ... disable headset
 * branding FX, THX or what ever thing comes with that headset software").
 *
 * The Output card's switch goes by the helper's reading and nothing guessed:
 * what Windows runs on the output (`runs`), whether the switch took its own
 * effects off, and what it took. Main used to read those three for
 * microphones alone and drop them from an output, and a dropped `runs` is
 * exactly how the card decides a helper is too old to say anything — the
 * switch would never have appeared, with nothing failing.
 *
 * Read through `parseFluidEngineStatus`, from a document shaped like the
 * helper's own (`setup/main.cpp`, `endpoint_json`).
 */

import { parseFluidEngineStatus } from 'main/engineStatus';

const GUID = '{8C8D5019-FE92-46FD-9AB2-0CFBA72BB986}';

const outputs = (...endpoints: Record<string, unknown>[]) =>
  parseFluidEngineStatus(JSON.stringify({ installed: true, endpoints }))
    .endpoints;

describe("an output's own effects in the status", () => {
  it('reads what runs there, each as the helper names it', () => {
    const [output] = outputs({
      guid: GUID,
      attached: true,
      backupExists: true,
      runs: [
        { clsid: '{OURS}', name: 'FluidEQ Engine', kind: 'endpoint' },
        {
          clsid: '{THX}',
          name: 'THX Spatial Audio',
          maker: 'Razer Inc.',
          description: 'THX Spatial Audio APO',
          file: 'THXAudioAPO.dll',
          version: '2.1.0.5',
          windows: false,
          kind: 'stream',
        },
        // Blank text is absent; a kind main does not know is dropped.
        {
          clsid: '{WM}',
          name: 'WM LFX APO',
          maker: 'Microsoft Corporation',
          description: ' ',
          windows: true,
          kind: 'everywhere',
        },
        // A class that registered no name is still listed, unnamed.
        { clsid: '{BARE}' },
        // Not of the documented shape: dropped, the rest kept.
        { name: 'no clsid' },
        'junk',
      ],
      ownEffectsOff: false,
    });
    expect(output).toEqual({
      guid: GUID,
      attached: true,
      backupExists: true,
      runs: [
        { clsid: '{OURS}', name: 'FluidEQ Engine', kind: 'endpoint' },
        {
          clsid: '{THX}',
          name: 'THX Spatial Audio',
          maker: 'Razer Inc.',
          description: 'THX Spatial Audio APO',
          file: 'THXAudioAPO.dll',
          version: '2.1.0.5',
          kind: 'stream',
        },
        {
          clsid: '{WM}',
          name: 'WM LFX APO',
          maker: 'Microsoft Corporation',
          windows: true,
        },
        { clsid: '{BARE}', name: '' },
      ],
    });
  });

  it('reads that the switch took them off, and what it took', () => {
    const [output] = outputs({
      guid: GUID,
      attached: true,
      backupExists: true,
      runs: [{ clsid: '{OURS}', name: 'FluidEQ Engine' }],
      ownEffectsOff: true,
      ownEffectsTaken: [
        { clsid: '{THX}', name: 'THX Spatial Audio', maker: 'Razer Inc.' },
      ],
    });
    expect(output.ownEffectsOff).toBe(true);
    expect(output.ownEffectsTaken).toEqual([
      { clsid: '{THX}', name: 'THX Spatial Audio', maker: 'Razer Inc.' },
    ]);
    // Control: what runs is still its own answer, not folded into the other.
    expect(output.runs).toEqual([{ clsid: '{OURS}', name: 'FluidEQ Engine' }]);
  });

  it('says nothing of own effects for a helper that did not report them', () => {
    const [old, strange] = outputs(
      // A helper from before the switch: no runs, nothing taken.
      { guid: GUID, attached: true, backupExists: true },
      // Off said as anything but true is not off; a list that is not a list
      // is no reading.
      {
        guid: '{0F1B4C7D-2A33-4E5F-8C90-ABCDEF123456}',
        attached: true,
        runs: 'THX',
        ownEffectsOff: 'true',
        ownEffectsTaken: {},
      },
    );
    expect(old).toEqual({ guid: GUID, attached: true, backupExists: true });
    expect('runs' in old).toBe(false);
    expect(strange).toEqual({
      guid: '{0F1B4C7D-2A33-4E5F-8C90-ABCDEF123456}',
      attached: true,
      backupExists: false,
    });
  });

  it('keeps an empty reading apart from no reading', () => {
    // Nothing runs on this output at all, and the helper said so: the card
    // hides for "nothing to switch", not for "helper too old".
    const [output] = outputs({ guid: GUID, attached: false, runs: [] });
    expect(output.runs).toEqual([]);
  });

  /**
   * The helper's own word that it has the two commands. An output's `runs`
   * cannot say it: every helper since the microphone's switch has written
   * `runs` for outputs too, and going by that offered the output's switch
   * over a helper that could only print its usage text.
   */
  it('reads that the helper can switch them only from its own word', () => {
    const read = (extra: Record<string, unknown>) =>
      parseFluidEngineStatus(
        JSON.stringify({
          installed: true,
          endpoints: [{ guid: GUID, attached: true, runs: [] }],
          ...extra,
        }),
      );
    expect(read({ outputOwnEffects: true }).outputOwnEffects).toBe(true);
    // The helper from before: reports the output's effects, says nothing.
    const before = read({});
    expect('outputOwnEffects' in before).toBe(false);
    expect(before.endpoints[0].runs).toEqual([]);
    // Anything but true is not its word.
    expect('outputOwnEffects' in read({ outputOwnEffects: 'true' })).toBe(
      false,
    );
    expect('outputOwnEffects' in read({ outputOwnEffects: 1 })).toBe(false);
  });

  it('reads a microphone the same way, with its name', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [],
        microphones: [
          {
            guid: GUID,
            name: 'Headset Microphone',
            attached: true,
            backupExists: true,
            runs: [{ clsid: '{OURS}', name: 'FluidEQ Engine' }],
            ownEffectsOff: true,
            ownEffectsTaken: [{ clsid: '{RAZER}', name: 'Razer Voice' }],
          },
        ],
      }),
    );
    expect(status.microphones).toEqual([
      {
        guid: GUID,
        name: 'Headset Microphone',
        attached: true,
        backupExists: true,
        runs: [{ clsid: '{OURS}', name: 'FluidEQ Engine' }],
        ownEffectsOff: true,
        ownEffectsTaken: [{ clsid: '{RAZER}', name: 'Razer Voice' }],
      },
    ]);
  });
});
