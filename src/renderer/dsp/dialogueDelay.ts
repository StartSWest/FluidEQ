/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LATENCY_STAGES, type IEngineLatency } from '../../common/engineHealth';
import type { IDspSettings } from '../../common/dsp/chain';

/** What the voice model holds the sound back by, outside Game mode. */
const VOICE_MODEL_SECONDS = 0.09;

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
  isGameMode: boolean,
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
  const voice = Math.round(VOICE_MODEL_SECONDS * rate);
  let frames = 0;
  if (dialogue.ai && !denoise.enabled) {
    frames = counted;
  } else if (
    // Both on: Denoise's own voice model takes its share first. In Game mode
    // the model waits less than this, and the sum stays where the engine put it.
    dialogue.ai &&
    !isGameMode &&
    counted >= voice * (denoise.voice.enabled ? 2 : 1)
  ) {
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
