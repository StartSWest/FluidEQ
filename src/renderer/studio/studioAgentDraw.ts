import {
  STUDIO_AGENT_SHAPES,
  studioAgentViewOf,
  type IStudioAgentDrawAsk,
  type TStudioAgentDrawAnswer,
} from 'common/studioAgent';
import { pageDaylight } from '../graph/sceneDaylight';
import { drawForAgentInWorker } from '../graph/sceneStillClient';
import { closerPaper, withCloserGrid } from './studioAgentCloser';
import { checkSceneGrid } from './studioGridCheck';
import { studioSpectrumRect } from './studioWave';

/**
 * The window's half of the member's AI looking at its scene: main has read
 * the project from its folder and checked it, and this draws it, off screen,
 * in the scene still worker — the same drawing the gallery's pictures and
 * the preview file come from, never a copy of whatever the stage shows.
 *
 * The page's visibility decides how the shader is waited for. A covered or
 * minimised window gets no animation frames, and the member is, by the
 * nature of this, usually looking at their AI rather than at FluidEQ.
 */
export const drawForAgent = async (
  ask: IStudioAgentDrawAsk,
): Promise<TStudioAgentDrawAnswer> => {
  const { width, height } = STUDIO_AGENT_SHAPES[ask.shape];
  // A closer look is the graph's, gutters and all; any other look is the
  // stage's, which has none.
  const paper = ask.closer
    ? closerPaper(ask.shape, ask.pack, ask.wave, ask.closer)
    : undefined;
  const spectrumRect =
    paper?.spectrumRect ?? studioSpectrumRect(ask.pack, ask.wave);
  // The Compact player's column: the picture is taller than the panel, and
  // the scene runs on under it.
  const view = studioAgentViewOf(ask.shape);
  const reply = await drawForAgentInWorker({
    pack: ask.pack,
    width,
    height,
    sound: ask.sound,
    ...(ask.seconds === undefined ? {} : { seconds: ask.seconds }),
    ...(ask.tempo === undefined ? {} : { tempo: ask.tempo }),
    spectrumRect,
    ...(view ? { view } : {}),
    unseen: document.visibilityState === 'hidden',
    ...(ask.camera
      ? { camera: [ask.camera.yaw, ask.camera.pitch, ask.camera.zoom] }
      : {}),
    ...(ask.pointer ? { pointer: ask.pointer } : {}),
    ...(ask.tap ? { tap: ask.tap } : {}),
    ...(ask.daylight === undefined ? {} : { daylight: ask.daylight }),
  });
  if (!reply) {
    return { ok: false, reason: 'unavailable' };
  }
  if (reply.refused) {
    return { ok: false, reason: reply.refused };
  }
  if (reply.log !== undefined) {
    return { ok: false, reason: 'compile', log: reply.log };
  }
  if (reply.hopeless) {
    return { ok: false, reason: 'too-heavy' };
  }
  if (
    !reply.image ||
    reply.drawMs === undefined ||
    reply.renderWidth === undefined ||
    reply.renderHeight === undefined ||
    reply.moment === undefined
  ) {
    // No context, or an artwork that would not decode: nothing about the
    // shader, and nothing it could change.
    return { ok: false, reason: 'unavailable' };
  }
  // After the picture, which says first why a scene cannot be drawn at all.
  const grid = ask.grid
    ? await checkSceneGrid(ask.pack, ask.wave, {
        daylight: ask.daylight ?? pageDaylight(),
      })
    : undefined;
  if (grid && !grid.ok) {
    return grid.reason === 'compile'
      ? { ok: false, reason: 'compile', log: grid.log ?? '' }
      : {
          ok: false,
          reason: grid.reason === 'aborted' ? 'unavailable' : grid.reason,
        };
  }
  const image = paper
    ? await withCloserGrid(reply.image, paper, width, height)
    : reply.image;
  if (!image) {
    return { ok: false, reason: 'unavailable' };
  }
  return {
    ok: true,
    image: new Uint8Array(await image.arrayBuffer()),
    width,
    height,
    drawMs: reply.drawMs,
    renderWidth: reply.renderWidth,
    renderHeight: reply.renderHeight,
    spectrumRect,
    moment: reply.moment,
    ...(reply.world ? { world: reply.world } : {}),
    ...(grid ? { grid: grid.readings } : {}),
    ...(paper
      ? {
          closerSpan: [
            Number(paper.frequency.domain()[0]),
            Number(paper.frequency.domain()[1]),
          ] as const,
        }
      : {}),
  };
};
