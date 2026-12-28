/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The section of a bug report that says why the engine is not being heard.
 *
 * Written against the report that could not answer it: a machine with the
 * engine installed, chosen and attached, an RME output playing without any
 * EQ on it, and a report whose entire audio content was the engine's name.
 * Each case here is one of the states that report could have been in, and
 * the assertions are on the sentence a reader would have to act on.
 */

import { describeAudioEngine } from 'common/engineReport';
import type { IAudioDevice } from 'common/constants';
import type { IFluidEngineStatus } from 'common/audioEngine';
import type { IEngineHealth } from 'common/engineHealth';

const output: IAudioDevice = {
  id: 'rme',
  name: 'Analog (1+2) (RME ADI-2 DAC)',
  guid: '{9E7B1C2A-0000-0000-0000-00000000ABCD}',
  isDefault: true,
  isActive: true,
  isEqualizerApoAttached: false,
  isFluidEngineAttached: true,
  canHostEffects: true,
  effectsEnabled: true,
  sampleRate: 96000,
};

const installed: IFluidEngineStatus = {
  installed: true,
  dllVersion: '1.7.0.0',
  configDir: 'C:/ProgramData/FluidEQ/engine/config',
  endpoints: [{ guid: output.guid, attached: true, backupExists: true }],
};

const health = (outputs: IEngineHealth['outputs'] = []): IEngineHealth => ({
  outputs,
});

describe('describeAudioEngine', () => {
  it('says the engine was never loaded when it has written nothing', () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: installed,
      health: health(),
    });
    expect(text).toContain('Analog (1+2) (RME ADI-2 DAC) (playing now)');
    expect(text).toContain('FluidEQ Engine=yes');
    expect(text).toContain('never loaded on this output');
    expect(text).toContain('build 1.7.0.0');
  });

  it('names the output’s channel count when Windows said it', () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [{ ...output, channels: 8 }],
      fluid: installed,
      health: health(),
    });
    expect(text).toContain('96000 Hz, 8 channels');
    // And says nothing about it when Windows did not: no "0 channels".
    expect(
      describeAudioEngine({
        engine: 'fluid',
        devices: [output],
        fluid: installed,
        health: health(),
      }),
    ).not.toContain('channels');
  });

  it("carries the engine's own reason for passing sound through", () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: installed,
      health: health([
        {
          endpoint: output.guid,
          locked: true,
          processing: false,
          owner: false,
          problems: [],
          reason: 'FluidEQ is not running',
        },
      ]),
    });
    expect(text).toContain('Windows is running it=yes');
    expect(text).toContain('sees FluidEQ=no');
    expect(text).toContain('passing through: FluidEQ is not running');
  });

  it('says how long the engine’s blocks take, in the engine log’s words', () => {
    // GitHub issue 30: sound cutting in and out as Exciter bands were added,
    // and no report that could say whether the engine had been too slow.
    const playing = {
      endpoint: output.guid,
      locked: true,
      processing: true,
      owner: true,
      problems: [],
    };
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: installed,
      health: health([
        {
          ...playing,
          load: { blocks: 102, overHalf: 1, slowestMs: 6.05, periodMs: 11 },
        },
      ]),
    });
    // `describe_timing` in block_timing.cpp writes the same words to the
    // engine's log (`how_long_blocks_take` in status_test.cpp).
    expect(text).toContain(
      '  Engine load: slowest block 6.05 ms of its 11.00 ms (55%), ' +
        '1 of 102 over half',
    );
    // Without a voice cleaner the line ends there, as the engine's does.
    expect(text).not.toContain('voice cleaner');
    // A mic's cleaner adds how often it was late, in the log's own words.
    expect(
      describeAudioEngine({
        engine: 'fluid',
        devices: [output],
        fluid: installed,
        health: health([
          {
            ...playing,
            load: {
              blocks: 102,
              overHalf: 1,
              slowestMs: 6.05,
              periodMs: 11,
              voiceLate: 3,
              voiceHops: 1,
            },
          },
        ]),
      }),
    ).toContain('1 of 102 over half, voice cleaner 3 late (1 hop ahead)');
    // Positive control: an engine that times nothing gets no line.
    expect(
      describeAudioEngine({
        engine: 'fluid',
        devices: [output],
        fluid: installed,
        health: health([playing]),
      }),
    ).not.toContain('Engine load');
  });

  it('says what stops Windows loading the engine at all', () => {
    // The state a user's machine was in: installed, attached, enhancements
    // on, and never once created — where the answer is machine-wide, not
    // about the output.
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: { ...installed, unsignedAllowed: false, everRan: false },
      health: health(),
    });
    expect(text).toContain('Windows allows it to load: no');
    expect(text).toContain('has ever run here: no');
  });

  it('says who sits in each effect slot, and how many are free', () => {
    // Ivan's own machine: THX in SFX and MFX, FluidEQ alone in EFX, and
    // Equalizer APO in the old single values Windows ignores.
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: {
        ...installed,
        endpoints: [
          {
            guid: output.guid,
            attached: true,
            backupExists: true,
            effects: [
              {
                slot: 'sfx',
                from: 'list',
                clsid: '{THX}',
                name: 'THX Spatial',
              },
              {
                slot: 'mfx',
                from: 'list',
                clsid: '{THX2}',
                name: 'THX Spatial',
              },
              {
                slot: 'efx',
                from: 'list',
                clsid: '{OURS}',
                name: 'FluidEQ Engine',
              },
              {
                slot: 'sfx',
                from: 'single',
                clsid: '{APO}',
                name: 'Equalizer APO',
              },
              { slot: 'efx', from: 'single', clsid: '{APO2}', name: '' },
            ],
            emptySlots: 0,
          },
        ],
      },
      health: health(),
    });
    expect(text).toContain(
      'Slots: SFX: THX Spatial · MFX: THX Spatial · EFX: FluidEQ Engine — 0 of 3 slots free',
    );
    expect(text).toContain(
      'old single values: SFX: Equalizer APO, EFX: {APO2}',
    );
    // The control for the line below: a slot with its mode says nothing.
    expect(text).not.toContain('processing mode');
  });

  it('says when the engine sits in a slot Windows never reaches', () => {
    // A Sound BlasterX G6: Creative's effects in the single values, the
    // engine in the EFX one, and no processing mode beside it.
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: {
        ...installed,
        endpoints: [
          {
            guid: output.guid,
            attached: true,
            backupExists: true,
            slot: 'efx-single',
            modeMissing: true,
            effects: [
              {
                slot: 'efx',
                from: 'single',
                clsid: '{OURS}',
                name: 'FluidEQ Engine',
              },
            ],
            emptySlots: 2,
          },
        ],
      },
      health: health(),
    });
    expect(text).toContain(
      "the engine's slot (efx-single) has no processing mode, so Windows " +
        'never reaches it',
    );
  });

  it('shows Windows skipping effects on the output', () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [{ ...output, effectsEnabled: false }],
      fluid: installed,
      health: health(),
    });
    expect(text).toContain('enhancements on=no');
  });

  it('answers unknown where Windows and the helper said nothing', () => {
    const text = describeAudioEngine({
      engine: null,
      devices: [
        { ...output, canHostEffects: null, isEqualizerApoAttached: null },
      ],
      health: health(),
    });
    expect(text).toContain('Engine in use: none chosen');
    expect(text).toContain('FluidEQ Engine installed: unknown');
    expect(text).toContain('effects possible=unknown');
    expect(text).toContain('Equalizer APO=unknown');
  });

  it('matches an endpoint however either side spelled its id', () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: {
        ...installed,
        endpoints: [
          {
            guid: output.guid.toLowerCase().replace(/[{}]/g, ''),
            attached: true,
            backupExists: true,
          },
        ],
      },
      health: health([
        {
          endpoint: output.guid.toLowerCase(),
          locked: true,
          processing: true,
          owner: true,
          problems: [],
        },
      ]),
    });
    expect(text).toContain('FluidEQ Engine=yes');
    expect(text).toContain('changing the sound=yes');
  });

  it('says so when Windows lists no outputs at all', () => {
    expect(
      describeAudioEngine({
        engine: 'fluid',
        devices: [],
        fluid: installed,
        health: health(),
      }),
    ).toContain('Outputs: none Windows would list');
  });
});

/**
 * Issue 114: "Access denied" putting the engine on a microphone, and a
 * report with every output in it and not one word about a microphone.
 */
describe('the microphones in describeAudioEngine', () => {
  const quadcast = {
    guid: '{E60B4850-0000-0000-0000-00000000ABCD}',
    name: 'Microphone (HyperX QuadCast S)',
    attached: false,
    backupExists: true,
    effects: [],
    emptySlots: 3,
    effectsKey: false,
  };
  const report = (
    fluid: Partial<IFluidEngineStatus>,
    outputs: IEngineHealth['outputs'] = [],
  ) =>
    describeAudioEngine({
      engine: 'fluid',
      devices: [output],
      fluid: { ...installed, ...fluid },
      health: health(outputs),
    });
  /** What comes after the outputs, so none of it can be an output's line. */
  const micsOf = (text: string) => text.slice(text.indexOf('Microphones'));

  it('says a refused one has no effects key, and which device it is', () => {
    const mics = micsOf(report({ microphones: [quadcast] }));
    expect(mics).toContain(`- ${quadcast.name} ${quadcast.guid}`);
    expect(mics).toContain('FluidEQ Engine=no');
    expect(mics).toContain('has an effects key in Windows=no');
    // Nobody put the engine here, so that it never ran here is no news.
    expect(mics).not.toContain('Engine says');
  });

  it('tells one that has the key, and one nobody was asked about', () => {
    const { effectsKey, ...older } = quadcast;
    expect(effectsKey).toBe(false);
    expect(
      report({ microphones: [{ ...quadcast, effectsKey: true }] }),
    ).toContain('has an effects key in Windows=yes');
    expect(report({ microphones: [older] })).not.toContain('effects key');
  });

  it('carries what the engine says from inside one it is on', () => {
    const attached = { ...quadcast, attached: true, effectsKey: true };
    expect(micsOf(report({ microphones: [attached] }))).toContain(
      'never loaded on this microphone',
    );
    const mics = micsOf(
      report({ microphones: [attached] }, [
        {
          endpoint: quadcast.guid.toLowerCase(),
          locked: true,
          processing: false,
          owner: true,
          problems: [],
          reason: 'no config.txt in the configuration directory',
        },
      ]),
    );
    expect(mics).toContain('Windows is running it=yes');
    expect(mics).toContain('passing through: no config.txt');
    expect(mics).not.toContain('never loaded');
  });

  it('tells none, not listed and not asked apart', () => {
    expect(report({ microphones: [] })).toContain(
      'Microphones: none Windows would list',
    );
    expect(
      report({ microphones: [], microphonesError: 'Element not found.' }),
    ).toContain('Microphones: could not be listed (Element not found.)');
    expect(report({})).toContain('Microphones: unknown');
  });

  it('lists them where Windows lists no outputs', () => {
    const text = describeAudioEngine({
      engine: 'fluid',
      devices: [],
      fluid: { ...installed, microphones: [quadcast] },
      health: health(),
    });
    expect(text).toContain('Outputs: none Windows would list');
    expect(micsOf(text)).toContain(quadcast.name);
  });
});
