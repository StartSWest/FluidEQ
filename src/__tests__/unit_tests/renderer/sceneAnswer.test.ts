/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { createSceneAnswer } from 'renderer/graph/sceneAnswer';
import type { ISceneFrame } from 'renderer/graph/sceneGl';
import { SPECTRUM_TEXELS } from 'common/sceneUniformContract';

/**
 * A scene taken over in the middle of the music comes in at the heights the
 * picture before it stood at. Followed from nothing, the graph of every theme
 * the show put on sank to the floor and climbed back (2026-12-25).
 */

const HIGH = 200;
const frame = {
  level: 0.8,
  beat: 0,
  bands: [0.7, 0.6, 0.5],
  spectrum: new Uint8Array(SPECTRUM_TEXELS).fill(HIGH),
  waveform: new Uint8Array(16).fill(128),
} as unknown as ISceneFrame;
const slow = { sensitivity: 1, threshold: 0, attack: 400, release: 400 };

it('goes on from the picture it is given', () => {
  const next = createSceneAnswer(frame).apply(frame, slow, 4);
  expect(next.spectrum[10]).toBeGreaterThan(HIGH - 4);
  expect(next.level).toBeCloseTo(0.8, 2);
});

it('starts from nothing without one', () => {
  const next = createSceneAnswer().apply(frame, slow, 4);
  expect(next.spectrum[10]).toBeLessThan(HIGH / 4);
});

it('never bends what it is given', () => {
  createSceneAnswer(frame).apply(frame, { ...slow, sensitivity: 0.2 }, 4);
  expect(frame.spectrum[10]).toBe(HIGH);
});
