/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { Matrix4, PerspectiveCamera, Vector3, Vector4 } from 'three';
import type { IScenePack } from '../../../common/scenePacks';
import { FULL_VIEW, type TSceneView } from '../../../renderer/graph/sceneView';
import writeWorldGraphCamera from '../../../renderer/graph/world/worldGraphCamera';
import { createWorldInputs } from '../../../renderer/graph/world/worldInputs';

/**
 * The camera a 3D graph world solves its heights by (`uWorldGraphCamera`).
 * Ridgeline's summits, its line of light and its peak markers stand on the
 * dB scale beside the graph by solving, for each one's place on the ground,
 * the height at which it is drawn on its level's line (Ivan, 2026-12-07:
 * "scenes need to work with the graph db too"). That is only right if the
 * matrix puts a point where three draws it, in the measure the band is in -
 * the scene's panel, not the canvas the Backdrop draws round it.
 */
describe('the camera a graph world solves its heights by', () => {
  // Ridgeline's camera, near enough: over the valley, looking down at the
  // range across the lake.
  const cameraFor = (aspect: number) => {
    const camera = new PerspectiveCamera(36, aspect, 0.5, 900);
    camera.position.set(0, 14, 34);
    camera.lookAt(0, 9, -25.5);
    return camera;
  };

  // A panel of 1880 x 800 inside a canvas the Backdrop widened round it.
  const BACKDROP: TSceneView = [0.2, 0.1, 0.5, 0.6];
  const PANEL = { width: 1880, height: 800 };

  /** As the Backdrop draws it: the panel's frustum, the canvas round it. */
  const backdropCamera = () => {
    const camera = cameraFor(PANEL.width / PANEL.height);
    const [left, bottom, wide, high] = BACKDROP;
    const canvas = { width: PANEL.width / wide, height: PANEL.height / high };
    camera.setViewOffset(
      PANEL.width,
      PANEL.height,
      -left * canvas.width,
      -(1 - bottom - high) * canvas.height,
      canvas.width,
      canvas.height,
    );
    camera.updateMatrixWorld(true);
    return camera;
  };

  /** Where three draws `point` on the panel, 0..1 from its bottom left. */
  const drawnOnPanel = (
    camera: PerspectiveCamera,
    view: TSceneView,
    point: Vector3,
  ) => {
    const onCanvas = point.clone().project(camera);
    const [left, bottom, wide, high] = view;
    return {
      x: ((onCanvas.x + 1) / 2 - left) / wide,
      y: ((onCanvas.y + 1) / 2 - bottom) / high,
    };
  };

  /** Where the matrix puts `point`, the same way. */
  const throughMatrix = (matrix: Matrix4, point: Vector3) => {
    const clip = new Vector4(point.x, point.y, point.z, 1).applyMatrix4(matrix);
    return { x: (clip.x / clip.w + 1) / 2, y: (clip.y / clip.w + 1) / 2 };
  };

  /**
   * The hook's solve, as the 3D graph guide teaches it and Ridgeline's
   * hooks write it in GLSL: the height at (x, z) drawn at `line` up the
   * panel, or `fallback` where the matrix holds no camera.
   */
  const levelHeight = (
    matrix: Matrix4,
    x: number,
    z: number,
    line: number,
    fallback: number,
  ) => {
    const t = 2 * line - 1;
    const c0 = new Vector4(x, 0, z, 1).applyMatrix4(matrix);
    // GLSL's uWorldGraphCamera[1]: the second column.
    const [, c1y, , c1w] = matrix.elements.slice(4, 8);
    const slope = c1y - t * c1w;
    return Math.abs(slope) < 1e-6 ? fallback : (t * c0.w - c0.y) / slope;
  };

  const POINTS = [
    new Vector3(-36, 9, -25.5),
    new Vector3(0, 21, -25.5),
    new Vector3(28, 14, -28),
    new Vector3(12, 3, -23),
  ];

  it('puts a point where three draws it when the panel is the canvas', () => {
    const camera = cameraFor(PANEL.width / PANEL.height);
    const matrix = writeWorldGraphCamera(camera, FULL_VIEW, new Matrix4());
    POINTS.forEach((point) => {
      const drawn = drawnOnPanel(camera, FULL_VIEW, point);
      const solved = throughMatrix(matrix, point);
      expect(solved.x).toBeCloseTo(drawn.x, 9);
      expect(solved.y).toBeCloseTo(drawn.y, 9);
    });
  });

  it('takes the canvas round the panel back off under the Backdrop', () => {
    const camera = backdropCamera();
    const matrix = writeWorldGraphCamera(camera, BACKDROP, new Matrix4());
    POINTS.forEach((point) => {
      const drawn = drawnOnPanel(camera, BACKDROP, point);
      const solved = throughMatrix(matrix, point);
      expect(solved.x).toBeCloseTo(drawn.x, 9);
      expect(solved.y).toBeCloseTo(drawn.y, 9);
    });
    // The control: the camera's own projection measures the canvas, and
    // a height solved by it would stand on the wrong line.
    const canvasOnly = new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const drawn = drawnOnPanel(camera, BACKDROP, POINTS[1]);
    expect(
      Math.abs(throughMatrix(canvasOnly, POINTS[1]).y - drawn.y),
    ).toBeGreaterThan(0.1);
  });

  it('stands a height solved by it on the level’s line, at any depth', () => {
    // Ridgeline's band, and its two rows of summits either side of the axis.
    const [floor, ceiling] = [0.6, 0.92];
    [FULL_VIEW, BACKDROP].forEach((view) => {
      const camera =
        view === FULL_VIEW
          ? cameraFor(PANEL.width / PANEL.height)
          : backdropCamera();
      const matrix = writeWorldGraphCamera(camera, view, new Matrix4());
      [-38, -12, 0, 21, 39].forEach((x) => {
        [-28, -25.5, -23].forEach((z) => {
          [0, 0.375, 0.625, 1].forEach((level) => {
            const line = floor + (ceiling - floor) * level;
            const y = levelHeight(matrix, x, z, line, Number.NaN);
            expect(
              drawnOnPanel(camera, view, new Vector3(x, y, z)).y,
            ).toBeCloseTo(line, 9);
          });
        });
      });
    });
  });

  it('misses the line for a row behind the axis given the axis’s height', () => {
    // The control for solving each summit at its own place: Ridgeline's two
    // rows stand 2.5 either side of the axis, and the height that puts the
    // front row's top on the line puts the back row's under it.
    const camera = cameraFor(PANEL.width / PANEL.height);
    const matrix = writeWorldGraphCamera(camera, FULL_VIEW, new Matrix4());
    const y = levelHeight(matrix, 12, -23, 0.92, Number.NaN);
    const behind = drawnOnPanel(camera, FULL_VIEW, new Vector3(12, y, -28));
    expect(0.92 - behind.y).toBeGreaterThan(0.005);
  });

  it('holds no camera until the fit has run, so a hook keeps its own placement', () => {
    const inputs = createWorldInputs(
      { params: [] } as unknown as IScenePack,
      null,
    );
    const unwritten = inputs.uniforms.uWorldGraphCamera.value as Matrix4;
    // An older FluidEQ, which never sets the uniform, hands zeros the same way.
    const older = new Matrix4().set(
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    );
    [unwritten, older].forEach((matrix) => {
      expect(levelHeight(matrix, 0, -25.5, 0.92, 24)).toBe(24);
    });
    inputs.dispose();
  });
});
