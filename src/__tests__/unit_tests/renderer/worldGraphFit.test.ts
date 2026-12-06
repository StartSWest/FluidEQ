/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { PerspectiveCamera, Vector3 } from 'three';
import type { IWorldAxis } from '../../../common/sceneWorldAxis';
import type { ISceneFrame } from '../../../renderer/graph/sceneGl';
import type { TSceneView } from '../../../renderer/graph/sceneView';
import createWorldGraphFit from '../../../renderer/graph/world/worldGraphFit';

/**
 * A graph world's lens laid on the band (Ivan, 2026-12-06: the scene's
 * frequencies must sit on the grid's). The camera is the author's, looking at
 * the line from above and in front; the fit has to put 20 Hz and 20 kHz
 * under the band's ends, every frequency between under its own place, and
 * change nothing else about the picture.
 */

const AXIS: IWorldAxis = { from: [-5, 0, 0], to: [5, 0, 0] };

/** The default span's band at a 1140 px plot, as the graph hands it. */
const BAND: readonly [number, number, number, number] = [0.08, 0.93, 0.1, 0.9];

const camera = (position = new Vector3(0, 3, 12)) => {
  const lens = new PerspectiveCamera(40, 2, 0.1, 100);
  lens.position.copy(position);
  lens.lookAt(0, 0, 0);
  lens.updateProjectionMatrix();
  lens.updateMatrixWorld();
  return lens;
};

const frameOf = (
  spectrumRect: readonly [number, number, number, number],
  view?: TSceneView,
) => ({ spectrumRect, ...(view ? { view } : {}) }) as unknown as ISceneFrame;

/** Where a world point lands, in the canvas's NDC. */
const shown = (lens: PerspectiveCamera, point: readonly number[]) =>
  new Vector3(point[0], point[1], point[2]).project(lens);

/** The point `u` of the way from 20 Hz to 20 kHz along the axis. */
const along = (u: number) =>
  AXIS.from.map((start, i) => start + u * (AXIS.to[i] - start));

const fitted = (
  lens: PerspectiveCamera,
  {
    band = BAND,
    view,
    axis = AXIS,
  }: {
    band?: readonly [number, number, number, number];
    view?: TSceneView;
    axis?: IWorldAxis;
  } = {},
) => {
  const inputs = { uniforms: { uWorldPointScale: { value: 300 } } };
  createWorldGraphFit(axis, lens, inputs)(frameOf(band, view));
  return inputs.uniforms.uWorldPointScale.value;
};

describe('a graph world on the grid', () => {
  it('is off the band as its camera frames it', () => {
    // The control: without the fit the ends are nowhere near the band's,
    // so the cases below measure the fit and not the framing.
    const lens = camera();
    expect(
      Math.abs(shown(lens, AXIS.from).x - (2 * BAND[0] - 1)),
    ).toBeGreaterThan(0.1);
  });

  it('puts 20 Hz and 20 kHz under the band ends', () => {
    const lens = camera();
    fitted(lens);
    expect(shown(lens, AXIS.from).x).toBeCloseTo(2 * BAND[0] - 1, 9);
    expect(shown(lens, AXIS.to).x).toBeCloseTo(2 * BAND[1] - 1, 9);
  });

  it.each([0.1, 0.25, 0.5, 0.77, 0.9])(
    'puts the frequency %f of the way along at its own place',
    (u) => {
      const lens = camera();
      fitted(lens);
      const expected = 2 * (BAND[0] + u * (BAND[1] - BAND[0])) - 1;
      expect(shown(lens, along(u)).x).toBeCloseTo(expected, 9);
    },
  );

  it('lands on the panel when the canvas round it is the window', () => {
    // Under the Backdrop the band is the panel's and the canvas is larger.
    // A 1000 x 500 panel on a 2000 x 1000 canvas, as `worldDraw.ts` sets it.
    const view: TSceneView = [0.2, 0.1, 0.5, 0.5];
    const lens = camera();
    lens.setViewOffset(1000, 500, -400, -400, 2000, 1000);
    fitted(lens, { view });
    expect(shown(lens, AXIS.from).x).toBeCloseTo(
      2 * (0.2 + BAND[0] * 0.5) - 1,
      9,
    );
    expect(shown(lens, AXIS.to).x).toBeCloseTo(
      2 * (0.2 + BAND[1] * 0.5) - 1,
      9,
    );
  });

  it('keeps the line at the height its author drew it', () => {
    const before = shown(camera(), along(0.5)).y;
    const lens = camera();
    fitted(lens);
    expect(shown(lens, along(0.5)).y).toBeCloseTo(before, 9);
  });

  it('magnifies the picture evenly, never stretching it', () => {
    const plain = camera().projectionMatrix.elements;
    const lens = camera();
    fitted(lens);
    const { elements } = lens.projectionMatrix;
    expect(elements[0] / plain[0]).not.toBeCloseTo(1, 2);
    expect(elements[5] / plain[5]).toBeCloseTo(elements[0] / plain[0], 9);
    // And three's picking reads the inverse: it follows.
    const round = lens.projectionMatrix
      .clone()
      .multiply(lens.projectionMatrixInverse);
    expect(round.elements[0]).toBeCloseTo(1, 9);
    expect(round.elements[5]).toBeCloseTo(1, 9);
  });

  it('draws points larger by the lens', () => {
    const plain = camera().projectionMatrix.elements;
    const lens = camera();
    const pointScale = fitted(lens);
    expect(pointScale / 300).toBeCloseTo(
      lens.projectionMatrix.elements[0] / plain[0],
      9,
    );
  });

  it('centres the line on the band past the most it may magnify', () => {
    // 5 units either side, 200 away: the band wants nearly 30 times.
    const lens = camera(new Vector3(0, 0, 200));
    lens.far = 400;
    lens.updateProjectionMatrix();
    const scale = fitted(lens, { band: [0, 1, 0, 1] }) / 300;
    expect(scale).toBeCloseTo(16, 9);
    const middle = (shown(lens, AXIS.from).x + shown(lens, AXIS.to).x) / 2;
    expect(middle).toBeCloseTo(0, 9);
  });

  it.each([
    ['an end behind the camera', { from: [-5, 0, 20], to: [5, 0, 0] }],
    ['a line pointed at the camera', { from: [0, 0, -5], to: [0, 0, 5] }],
    ['20 kHz left of 20 Hz', { from: [5, 0, 0], to: [-5, 0, 0] }],
  ] as const)('leaves the picture as framed for %s', (_name, axis) => {
    const plain = camera().projectionMatrix.clone();
    const lens = camera();
    expect(fitted(lens, { axis })).toBe(300);
    expect(lens.projectionMatrix.equals(plain)).toBe(true);
  });

  it('does nothing to a world with no axis', () => {
    const plain = camera().projectionMatrix.clone();
    const lens = camera();
    const inputs = { uniforms: { uWorldPointScale: { value: 300 } } };
    createWorldGraphFit(undefined, lens, inputs)(frameOf(BAND));
    expect(inputs.uniforms.uWorldPointScale.value).toBe(300);
    expect(lens.projectionMatrix.equals(plain)).toBe(true);
  });
});
