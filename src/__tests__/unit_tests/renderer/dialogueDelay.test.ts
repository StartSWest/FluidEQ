/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DSP_DEFAULTS } from 'common/dsp/chainDefaults';
import type { IEngineLatency } from 'common/engineHealth';
import withDialogueDelay from 'renderer/dsp/dialogueDelay';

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
    const shown = withDialogueDelay(said, rack(true, true, false), false);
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
    expect(
      listOf(withDialogueDelay(both, rack(true, true, true), false)),
    ).toEqual(['restoration 1024', 'dialogue 4320']);
  });

  it('is listed at nothing without the voice model', () => {
    const plain: IEngineLatency = {
      rate: 48000,
      frames: 96,
      parts: [{ stage: 'deEsser', frames: 96, active: true }],
    };
    expect(
      listOf(withDialogueDelay(plain, rack(true, false, false), false)),
    ).toEqual(['deEsser 96', 'dialogue 0']);
  });

  it('changes nothing where Dialogue is off, or the engine says it itself', () => {
    expect(withDialogueDelay(said, rack(false, true, false), false)).toBe(said);
    const newer: IEngineLatency = {
      ...said,
      parts: [{ stage: 'dialogue', frames: 4320, active: true }],
    };
    expect(withDialogueDelay(newer, rack(true, true, false), false)).toBe(
      newer,
    );
  });
});
