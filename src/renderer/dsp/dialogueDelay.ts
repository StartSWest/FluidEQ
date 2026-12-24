/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LATENCY_STAGES, type IEngineLatency } from '../../common/engineHealth';
import type { IDspSettings } from '../../common/dsp/chain';

/** The model's own rate and hop, and the converters' half length at that rate
 * (`denoise_voice.cpp`, `resampler.h`). */
const MODEL_RATE = 48_000;
const MODEL_HOP = 480;
const CONVERTER_HALF = 32;

/**
 * What Dialogue's voice model holds the sound back by, as the engine counts it
 * (`denoise_voice_latency_for`): one hop of overlap, four in hand for its
 * worker, four the network looks ahead, and on an output that is not at the
 * model's rate the two converters. 90 ms at 48 kHz and 101 at every other rate.
 * The same in Game mode, which shortens Denoise's model and not this one.
 */
export const dialogueVoiceFrames = (rate: number): number => {
  const frames = (count: number) => Math.round((count * rate) / MODEL_RATE);
  const model =
    frames(MODEL_HOP) + frames(MODEL_HOP * 4) + frames(MODEL_HOP * 4);
  if (rate === MODEL_RATE) {
    return model;
  }
  return (
    model +
    frames(MODEL_HOP) +
    Math.ceil((CONVERTER_HALF * rate) / MODEL_RATE) +
    Math.round(1 + rate / MODEL_RATE)
  );
};

/**
 * Dialogue in the list of delays, with the delay of its own voice model.
 *
 * Engine 1.38 is the first with Dialogue, and says nothing of it: the voice
 * model's 90 ms, the same cleaner Denoise has, were counted under Denoise. The
 * list then showed a Denoise that was off with a "buffer while bypassed", and
 * no Dialogue, which was what held the sound back (Ivan, 2026-12-23: "can't
 * screw the audio if disabled"). From 1.39 the engine says both itself, and
 * what it says is left as it is.
 */
const withDialogueDelay = (
  latency: IEngineLatency,
  { enabled, dialogue, denoise }: IDspSettings,
): IEngineLatency => {
  const { rate, parts } = latency;
  if (
    !enabled ||
    !dialogue.enabled ||
    parts.some(({ stage }) => stage === 'dialogue')
  ) {
    return latency;
  }
  const counted =
    parts.find(({ stage }) => stage === 'restoration')?.frames ?? 0;
  const voice = dialogueVoiceFrames(rate);
  let frames = 0;
  if (dialogue.ai && !denoise.enabled) {
    frames = counted;
  } else if (dialogue.ai && counted >= voice) {
    // Both on: the rest is Denoise's. Without a model to play, neither has
    // one, and Denoise's other parts together come to half of this.
    frames = voice;
  }
  const rest = parts.flatMap((part) => {
    if (part.stage !== 'restoration') {
      return [part];
    }
    const left = part.frames - frames;
    return left > 0 || part.active !== false ? [{ ...part, frames: left }] : [];
  });
  // Where the sound meets it: after the Normalizer, Denoise and the De-esser.
  const isBefore = ({ stage }: (typeof rest)[number]) =>
    LATENCY_STAGES.indexOf(stage) < LATENCY_STAGES.indexOf('dialogue');
  return {
    ...latency,
    parts: [
      ...rest.filter(isBefore),
      { stage: 'dialogue', frames, active: true },
      ...rest.filter((part) => !isBefore(part)),
    ],
  };
};

export default withDialogueDelay;
