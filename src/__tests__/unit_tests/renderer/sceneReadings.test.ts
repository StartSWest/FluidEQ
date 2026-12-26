/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The frames a second the Processes list says a scene shows are counted, not
 * the pace it is allowed: a heavy scene allowed 60 and showing 40 says 40.
 */

import type { ISceneDrawStat } from '../../../renderer/utils/sceneDrawStats';
import { createSceneReadings } from '../../../renderer/utils/sceneReadings';

const scene = (frames?: number, atMs = 0): ISceneDrawStat => ({
  place: 'graph',
  name: 'Harbour',
  report: {
    scale: 0.5,
    intervalMs: 1000 / 60,
    drawnWidth: 1280,
    drawnHeight: 696,
    outputWidth: 2560,
    outputHeight: 1392,
    fsr: true,
    fxaa: false,
    ...(frames === undefined ? {} : { shown: { frames, atMs, turn: 0 } }),
  },
});

it('counts the frames shown between two answers', () => {
  const read = createSceneReadings();
  read([scene(100, 5000)]);
  expect(read([scene(140, 6000)])[0].fps).toBe(40);
});

it('says none for a scene that has stopped where it stands', () => {
  const read = createSceneReadings();
  read([scene(100, 5000)]);
  expect(read([scene(100, 5000)])[0].fps).toBe(0);
});

it('says the pace it is allowed until there are two counts of the same scene', () => {
  const read = createSceneReadings();
  expect(read([scene(100, 5000)])[0].fps).toBe(60);
  // Built again, it counts from nothing.
  expect(read([scene(3, 60)])[0].fps).toBe(60);
  // The control: from there on it is counted.
  expect(read([scene(33, 1060)])[0].fps).toBe(30);
  expect(createSceneReadings()([scene()])[0].fps).toBe(60);
});
