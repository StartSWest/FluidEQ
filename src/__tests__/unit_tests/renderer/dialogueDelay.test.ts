/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DSP_DEFAULTS } from 'common/dsp/chainDefaults';
import type { IEngineLatency } from 'common/engineHealth';
import withDialogueDelay, {
  dialogueVoiceFrames,
} from 'renderer/dsp/dialogueDelay';

const rack = (dialogue: boolean, ai: boolean, denoise: boolean) => ({
  ...DSP_DEFAULTS,
  enabled: true,
  dialogue: { ...DSP_DEFAULTS.dialogue, enabled: dialogue, ai },
  denoise: { ...DSP_DEFAULTS.denoise, enabled: denoise },
});

/** What engine 1.38 said on 2026-12-23, Denoise off and Dialogue's AI on. */
const said: IEngineLatency = {
  rate: 48000,
  frames: 4512,
  parts: [
    { stage: 'leveler', frames: 0, active: true },
    { stage: 'restoration', frames: 4320, active: false },
    { stage: 'deEsser', frames: 96, active: true },
    { stage: 'exciter', frames: 0, active: true },
    { stage: 'guard', frames: 96, active: true },
  ],
};
const listOf = ({ parts }: IEngineLatency) =>
  parts.map(({ stage, frames }) => `${stage} ${frames}`);

describe("Dialogue's delay in the list", () => {
  it('has the voice model’s own, and no Denoise that is off', () => {
    const shown = withDialogueDelay(said, rack(true, true, false));
    expect(listOf(shown)).toEqual([
      'leveler 0',
      'deEsser 96',
      'dialogue 4320',
      'exciter 0',
      'guard 96',
    ]);
    expect(shown.frames).toBe(said.frames);
  });

  it('leaves Denoise its own where both are on', () => {
    const both: IEngineLatency = {
      rate: 48000,
      frames: 5344,
      parts: [{ stage: 'restoration', frames: 5344, active: true }],
    };
    expect(listOf(withDialogueDelay(both, rack(true, true, true)))).toEqual([
      'restoration 1024',
      'dialogue 4320',
    ]);
  });

  // Every sum below is the engine's own count, and a click through the
  // Library's player came out as late as it said (2026-12-23).
  it.each([
    // Off 48 kHz the converters are in it too: 101 ms, not 90.
    ['Denoise’s hiss at 44.1 kHz', 44100, 6490, 2048],
    ['Denoise’s hiss at 96 kHz', 96000, 13763, 4096],
    ['Denoise’s hiss in Game mode', 48000, 6368, 2048],
    ['Denoise’s own voice model', 48000, 8640, 4320],
    // Game mode shortens Denoise's model, and not Dialogue's.
    ['Denoise’s own voice model in Game mode', 48000, 7200, 2880],
  ])('is told apart from %s', (_name, rate, sum, denoise) => {
    const both: IEngineLatency = {
      rate,
      frames: sum,
      parts: [{ stage: 'restoration', frames: sum, active: true }],
    };
    expect(listOf(withDialogueDelay(both, rack(true, true, true)))).toEqual([
      `restoration ${denoise}`,
      `dialogue ${sum - denoise}`,
    ]);
  });

  it('takes nothing from Denoise when the voice model is not there to play', () => {
    const both: IEngineLatency = {
      rate: 48000,
      frames: 2373,
      parts: [{ stage: 'restoration', frames: 2373, active: true }],
    };
    expect(listOf(withDialogueDelay(both, rack(true, true, true)))).toEqual([
      'restoration 2373',
      'dialogue 0',
    ]);
  });

  it('is the engine’s own count at every rate', () => {
    expect(
      [44100, 48000, 96000, 192000].map((rate) => dialogueVoiceFrames(rate)),
    ).toEqual([4442, 4320, 9667, 19333]);
  });

  it('is listed at nothing without the voice model', () => {
    const plain: IEngineLatency = {
      rate: 48000,
      frames: 96,
      parts: [{ stage: 'deEsser', frames: 96, active: true }],
    };
    expect(listOf(withDialogueDelay(plain, rack(true, false, false)))).toEqual([
      'deEsser 96',
      'dialogue 0',
    ]);
  });

  it('changes nothing where Dialogue is off, or the engine says it itself', () => {
    expect(withDialogueDelay(said, rack(false, true, false))).toBe(said);
    const newer: IEngineLatency = {
      ...said,
      parts: [{ stage: 'dialogue', frames: 4320, active: true }],
    };
    expect(withDialogueDelay(newer, rack(true, true, false))).toBe(newer);
  });
});
