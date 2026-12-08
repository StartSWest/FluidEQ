/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { IWorldAxis } from 'common/sceneWorldAxis';
import type { ISceneFrame } from '../sceneGl';
import { FULL_VIEW } from '../sceneView';
import type { IWorldInputs } from './worldInputs';

/**
 * A graph world's lens, fitted to the band each frame: its axis's 20 Hz end
 * under the grid's 20 Hz line and its 20 kHz end under the 20 kHz line,
 * wherever the camera's formulas have put the camera (`sceneWorldAxis.ts`).
 *
 * The fit is a magnification of the whole picture and a shift, applied after
 * the projection as a lens would: never a stretch, so a sphere stays round,
 * and never a move of the camera, so the world's perspective is the author's.
 * It is taken about the axis's own height, which stays where the author put
 * it - the band's height is the level scale, and a line resting at silence
 * belongs where it rests. Points are drawn larger by the same factor, as
 * three sizes them from the panel and never from the projection.
 *
 * The band is in the panel's measure and the projection in the canvas's,
 * which is larger than the panel under the Backdrop (`sceneView.ts`), so the
 * band's ends are carried onto the canvas first.
 *
 * Left alone - the picture as its camera frames it - when an end is behind
 * the camera, when the two ends meet on screen (an axis pointed at the
 * camera has no width to fit), or when 20 kHz lands left of 20 Hz, which no
 * lens could turn round without turning the picture upside down. The
 * Studio's grid check names each of those to the author.
 */

/** Two ends closer than this on screen, in NDC, give no width to fit. */
const NARROWEST_AXIS = 1e-3;
/**
 * How far the lens may magnify or shrink. Past it the author's framing is
 * nowhere near the band and the picture would be a smear or a dot; the fit
 * then centres the axis on the band at this magnification.
 */
const MOST_MAGNIFIED = 16;

const WHOLE_BAND: readonly [number, number, number, number] = [0, 1, 0, 1];

/** The fit's step for each frame, or a step that does nothing without an axis. */
const createWorldGraphFit = (
  axis: IWorldAxis | undefined,
  camera: PerspectiveCamera,
  inputs: Pick<IWorldInputs, 'uniforms'>,
): ((frame: ISceneFrame) => void) => {
  if (!axis) {
    return () => undefined;
  }
  // Set to the panel's by every frame's inputs (`worldInputs.ts`).
  const pointScale = inputs.uniforms.uWorldPointScale;
  const low = new Vector3(...axis.from);
  const high = new Vector3(...axis.to);
  const seen = new Vector3();
  const lens = new Matrix4();

  /** The end in the canvas's NDC, or nothing for an end behind the camera. */
  const project = (end: Vector3) => {
    seen.copy(end).applyMatrix4(camera.matrixWorldInverse);
    if (seen.z >= -camera.near) {
      return undefined;
    }
    seen.applyMatrix4(camera.projectionMatrix);
    return { x: seen.x, y: seen.y };
  };

  return (frame) => {
    const a = project(low);
    const b = project(high);
    const width = a && b ? b.x - a.x : 0;
    if (!a || !b || width < NARROWEST_AXIS) {
      return;
    }
    const band = frame.spectrumRect ?? WHOLE_BAND;
    const view = frame.view ?? FULL_VIEW;
    const across = (u: number) => 2 * (view[0] + u * view[2]) - 1;
    const from = across(band[0]);
    const to = across(band[1]);
    const scale = Math.min(
      MOST_MAGNIFIED,
      Math.max(1 / MOST_MAGNIFIED, (to - from) / width),
    );
    // Centred on the band's middle: both ends exact while the scale is
    // inside its limits, and the axis in the middle of the band past them.
    const shift = (from + to) / 2 - (scale * (a.x + b.x)) / 2;
    const rest = (a.y + b.y) / 2;
    // Row by row, as `set` takes it: x' = s x + t w, y' = s y + (1 - s) c w,
    // which after the divide is the same magnification about one point.
    lens.set(
      scale,
      0,
      0,
      shift,
      0,
      scale,
      0,
      (1 - scale) * rest,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    );
    camera.projectionMatrix.premultiply(lens);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const panelScale: unknown = pointScale.value;
    if (typeof panelScale === 'number') {
      pointScale.value = panelScale * scale;
    }
  };
};

export default createWorldGraphFit;
