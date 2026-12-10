/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { SCENE_DAYLIGHT_CONTROL } from '../../common/sceneDaylight';
import { SCENE_CONTRACT_VERSION } from '../../common/sceneUniformContract';

/**
 * What a blank project holds: a scene that draws nothing but its own empty
 * sky, with no dial, no picture and no animation in it, so there is nothing
 * to take out before starting. A scene all the same, so it opens on the stage
 * and the member's AI finds the two files it writes; with the time of day,
 * which the Studio asks of every scene (`sceneDaylight.ts`).
 */
export const BLANK_SOURCE = `// A blank scene: only its sky, night at 0 and day at 100. Yours starts here.
//
// sceneColour is called for every pixel: uv is 0 to 1 across and up, and the
// music is in the uniforms FluidEQ declares (uSpectrum, uBass, uBeat, uTime...).

vec4 sceneColour(vec2 uv) {
  vec3 night = vec3(0.027, 0.031, 0.051);
  vec3 day = vec3(0.78, 0.82, 0.88);
  float light = smoothstep(0.0, 1.0, clamp(uParam_daylight / 100.0, 0.0, 1.0));
  return vec4(mix(night, day, light), 1.0);
}
`;

/** The blank project's `pack.json`, named for the project it starts. */
export const blankManifest = (name: string, id: string) =>
  `${JSON.stringify(
    {
      id,
      version: 1,
      contract: SCENE_CONTRACT_VERSION,
      names: { en: name },
      swatch: ['#07080d', '#5b6b8c', '#c7d1e0'],
      sourceFile: 'scene.frag',
      params: [SCENE_DAYLIGHT_CONTROL],
    },
    null,
    2,
  )}\n`;
