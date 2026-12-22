/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IScenePack } from 'common/scenePacks';

/**
 * A visualizer of the middling kind the gallery is made of, drawn for this
 * measurement: three curtains of light over a night sky, answering the level,
 * the bands, the beat and the spectrum. The same picture every run, and
 * nobody's scene.
 */

export const SCENE_ID = 'window-cost-lights';

const SOURCE = `
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float curtain(vec2 uv, float edge, float height, float speed, float phase) {
  float wave = sin(uv.x * 4.0 + uTime * speed + phase) * 0.05
    + sin(uv.x * 9.0 - uTime * speed * 1.3 + phase * 1.7) * 0.025;
  float y = uv.y - edge - wave;
  float body = smoothstep(-0.02, 0.0, y) * exp(-max(y, 0.0) / height);
  float rays = 0.55 + 0.45 * sin(uv.x * 70.0
    + 3.0 * sin(uv.x * 7.0 + uTime * 0.2 + phase));
  return body * rays;
}

vec4 sceneColour(vec2 uv) {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float lift = 0.7 + uLevel * 0.5 + uBeat * 0.15;
  vec3 colour = mix(vec3(0.02, 0.05, 0.10), vec3(0.003, 0.008, 0.03),
    smoothstep(0.1, 1.0, uv.y));
  vec2 grid = vec2(uv.x * aspect, uv.y) * 60.0;
  vec2 cell = floor(grid);
  float seed = hash(cell);
  vec2 spot = cell + 0.2 + 0.6 * vec2(hash(cell + 1.7), hash(cell + 4.3));
  float glint = smoothstep(0.08, 0.0, length(grid - spot)) * step(0.9, seed);
  colour += vec3(0.8, 0.88, 1.0) * glint * smoothstep(0.3, 0.6, uv.y);
  float a = curtain(uv, 0.36, 0.20 + uBands.x * 0.05, 0.22, 0.0);
  float b = curtain(uv, 0.47, 0.16 + uBands.y * 0.04, 0.30, 2.1);
  float c = curtain(uv, 0.60, 0.12 + uBands.z * 0.04, 0.38, 4.2);
  vec3 violet = vec3(0.55, 0.30, 1.00);
  colour += mix(vec3(0.10, 0.95, 0.55), violet, smoothstep(0.36, 0.8, uv.y))
    * a * 0.55 * lift;
  colour += mix(vec3(0.10, 0.75, 0.95), violet, smoothstep(0.47, 0.85, uv.y))
    * b * 0.4 * lift;
  colour += violet * c * 0.3 * lift;
  float spectrum = texture(uSpectrum, vec2(uv.x, 0.5)).r;
  colour += vec3(0.1, 0.7, 0.8)
    * smoothstep(0.0, 0.3, spectrum - uv.y * 3.0) * 0.18;
  return vec4(1.0 - exp(-colour * 1.4), 1.0);
}
`;

export const SCENE: IScenePack = {
  schema: 1,
  id: SCENE_ID,
  version: 1,
  contract: 8,
  names: { en: 'Night lights' },
  fallbackStyle: 'skyline',
  swatch: ['#1af2b3', '#408cff', '#d94cf2', '#0a1a3d'],
  source: SOURCE,
  params: [],
};

/**
 * The same visualizer as many of them, for what trying one after another
 * leaves behind: each a program of its own, with a picture of its own.
 */
export const sceneNumber = (at: number): IScenePack =>
  at === 0
    ? SCENE
    : {
        ...SCENE,
        id: `${SCENE_ID}-${at}`,
        names: { en: `Night lights ${at + 1}` },
        source: `${SOURCE}\nconst float whichNight = ${at}.0;\n`,
      };
