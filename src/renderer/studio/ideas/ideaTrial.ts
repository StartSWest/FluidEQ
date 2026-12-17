/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DEFAULT_SCENE_WAVE } from 'common/sceneWave';
import {
  ideaPack,
  type IStudioIdeaTrialAsk,
  type TIdeaTrial,
  type TStudioIdeaTrialAnswer,
} from 'common/studioIdeaTrial';
import { createFlashMeasurer } from '../../graph/sceneFlashMeasure';
import { readDemoFrames, type TDemoFrames } from '../../graph/sceneFlashMusic';
import {
  pageAccent,
  startSceneStillWorker,
} from '../../graph/sceneStillClient';
import { readDemoMusic } from '../publishDemoAudio';
import { drawForAgent } from '../studioAgentDraw';

/**
 * The window's half of trying the chat's ideas (`common/studioIdeaTrial.ts`):
 * each picture built and drawn as the member's AI sees a scene - in the
 * scene still worker, refused there when it will not compile or would hold
 * the GPU too long - and then measured against the demo song by the flash
 * check (`sceneFlashMeasure.ts`), the same one a scene's review uses.
 * Nothing here is another rule: an idea is held to exactly what a scene is
 * held to.
 *
 * One at a time, on the one GPU, and the demo song is worked out once for
 * the four: it is the same song for each.
 */

/** The demo song's frames, worked out on the first measurement and kept. */
const onceForAll = () => {
  let frames: Promise<TDemoFrames> | undefined;
  return (
    bytes: Uint8Array,
    accent: readonly [number, number, number],
    signal?: AbortSignal,
  ) => {
    frames ??= readDemoFrames(bytes, accent, signal);
    return frames;
  };
};

const tryOne = async (
  source: string,
  measure: ReturnType<typeof createFlashMeasurer>,
): Promise<TIdeaTrial> => {
  const pack = ideaPack(source);
  const drawn = await drawForAgent({
    id: 0,
    pack,
    shape: 'graph',
    sound: 'music',
    wave: DEFAULT_SCENE_WAVE,
  });
  if (!drawn.ok) {
    return drawn.reason === 'compile'
      ? { ok: false, reason: 'compile', log: drawn.log }
      : { ok: false, reason: drawn.reason };
  }
  const flashing = await measure(pack);
  if (!flashing.ok) {
    return flashing.reason === 'compile'
      ? { ok: false, reason: 'compile', log: flashing.log ?? '' }
      : // A picture that could not be measured is not shown unmeasured.
        { ok: false, reason: 'unavailable' };
  }
  return flashing.verdict === 'fails'
    ? { ok: false, reason: 'flashes' }
    : { ok: true, picture: drawn.image, drawMs: drawn.drawMs };
};

const tryIdeas = async ({
  sources,
}: IStudioIdeaTrialAsk): Promise<TStudioIdeaTrialAnswer> => {
  let music: Promise<Uint8Array | undefined> | undefined;
  const measure = createFlashMeasurer({
    readMusic: () => {
      music ??= readDemoMusic();
      return music;
    },
    readFrames: onceForAll(),
    accent: pageAccent,
    startWorker: startSceneStillWorker,
  });
  // One after another: one GPU.
  const trials = await sources.reduce<Promise<TIdeaTrial[]>>(
    async (before, source) => [
      ...(await before),
      await tryOne(source, measure),
    ],
    Promise.resolve([]),
  );
  return { ok: true, trials };
};

export default tryIdeas;
