/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Matrix4, PerspectiveCamera } from 'three';
import type { TSceneView } from '../sceneView';

/**
 * The camera a world is drawn with, handed to its GLSL as
 * `uWorldGraphCamera`, in the measure `uSpectrumRect` is in: for a point `p`
 * in the world, `c = uWorldGraphCamera * vec4(p, 1.0)` puts it at
 * `c.xy / c.w = 2.0 * panelUv - 1.0` on the scene's panel, after the graph
 * fit (`worldGraphFit.ts`) and with the canvas round the panel under the
 * Backdrop (`sceneView.ts`) taken back off.
 *
 * It is what lets a graph world stand a summit exactly on the dB scale
 * beside the graph: `c.y / c.w` is a ratio of two lines in the point's
 * height, so the height at which a point drawn at (x, z) lands on the
 * level's line is solved in one step (Ivan, 2026-12-07: "scenes need to work
 * with the graph db too"). Three's own `viewMatrix` and `projectionMatrix`
 * cannot stand in for it: in a shadow's pass they are the light's, and a
 * summit solved through them cast the shadow of a different mountain.
 *
 * The contract declares none of it, as with `uSpectrumRect`: a hook that
 * reads it declares it itself, and an older FluidEQ, which sets no such
 * uniform, compiles that hook all the same and hands it a matrix of zeros,
 * from which the hook keeps its own placement.
 */
const writeWorldGraphCamera = (
  camera: PerspectiveCamera,
  view: TSceneView,
  out: Matrix4,
): Matrix4 => {
  camera.updateMatrixWorld(true);
  const [left, bottom, wide, high] = view;
  // The canvas's NDC to the panel's: its left edge, 2 * left - 1, to -1 and
  // its right edge to 1, and the same up the panel. Rows as `set` takes
  // them, on clip coordinates: x' = x / wide + (1 - 2 left - wide) / wide w.
  return out
    .set(
      1 / wide,
      0,
      0,
      (1 - 2 * left - wide) / wide,
      0,
      1 / high,
      0,
      (1 - 2 * bottom - high) / high,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    )
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse);
};

export default writeWorldGraphCamera;
