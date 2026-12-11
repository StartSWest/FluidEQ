/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The analyzers' skills, and the picks behind the chat's + that are parts of
 * them. An AI copies an example more faithfully than it follows a rule, so
 * every piece of GLSL they give is held to the engine's own rules here, and
 * every pick leads to a part that is there.
 */

import fs from 'fs';
import path from 'path';
import { checkMemberSceneSource } from '../../../common/memberSceneRules';
import type { IScenePack } from '../../../common/scenePacks';
import { assembleFragmentSource } from '../../../common/sceneUniformContract';
import { isRainbow } from '../../../common/studioIdeas';
import {
  STUDIO_SKILL_PICKS,
  withSkillPicks,
} from '../../../common/studioSkillPicks';

const SKILLS = path.join(__dirname, '../../../../assets/studio/fluideq/skills');
const skill = (name: string) =>
  fs
    .readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8')
    .replace(/\r\n/g, '\n');
const glslOf = (name: string) =>
  [...skill(name).matchAll(/```glsl\n([\s\S]*?)```/g)]
    .map((match) => match[1])
    .join('\n');

const HELPERS = ['fluideq-analyzers', 'fluideq-materials', 'fluideq-colours']
  .map(glslOf)
  .join('\n');

/** A scene that uses every piece the three give, as a member's would. */
const ANALYZER_SCENE = `${HELPERS}
vec4 sceneColour(vec2 uv) {
  vec4 r = uSpectrumRect;
  float u = (uv.x - r.x) / (r.y - r.x);
  float t = (uv.y - r.z) / (r.w - r.z);
  float level = texture(uSpectrumSlow, vec2(clamp(u, 0.0, 1.0), 0.5)).r;
  float x = fract(u * 10.0) * 2.0 - 1.0;
  vec3 tint = sceneTint(u, t, level);
  vec3 ground = vec3(0.01);
  vec2 cell = vec2(0.1, 0.05) * uResolution;
  vec2 at = (fract(vec2(u * 10.0, t * 20.0)) - 0.5) * cell;
  vec3 col = ledSegment(at, cell, tint, step(t, level), ground);
  col = mix(col, glassLit(ground, tint, x, t), step(0.25, uv.x));
  col = mix(col, metalLit(tint, x, t, floor(gl_FragCoord.y)), step(0.5, uv.x));
  col = mix(col, glowLit(tint, abs(t - level) * uResolution.y, 3.0, uParam_daylight / 100.0), step(0.75, uv.x));
  col = mix(col, vec3(0.04), needleInk(vec2(uv.x - 0.5, uv.y), level, 0.002));
  return vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}
`;

/** The controls the colours skill tells a scene to carry, as it writes them. */
const CONTROLS = JSON.parse(
  `[${/ {4}(\{ "id": "colours"[\s\S]*?\] \})\n\n/.exec(skill('fluideq-colours'))?.[1] ?? ''}]`,
) as { id: string; type: string; max?: number; options?: unknown[] }[];

const pack = {
  params: [
    { id: 'daylight', names: { en: 'Daylight' }, min: 0, max: 100, value: 0 },
    { id: 'colourway', names: { en: 'Colours run' }, min: 0, max: 2, value: 0 },
  ],
  palettes: [
    { id: 'colours', names: { en: 'Colours' }, stops: ['#000000', '#ffffff'] },
  ],
  colours: [],
  source: ANALYZER_SCENE,
} as unknown as IScenePack;

describe('the analyzers’ GLSL', () => {
  const assembled = assembleFragmentSource(pack).source;

  it('keeps every rule FluidEQ holds a scene to', () => {
    expect(checkMemberSceneSource(ANALYZER_SCENE)).toEqual([]);
    // Where a check in a real browser's compiler reads it from.
    if (process.env.ANALYZER_SCENE_OUT) {
      fs.writeFileSync(process.env.ANALYZER_SCENE_OUT, assembled);
    }
  });

  it('uses only what a scene is handed, and the controls it says to carry', () => {
    const declared = new Set(
      [...assembled.matchAll(/uniform\s+\w+\s+(u[A-Z]\w*)\s*;/g)].map(
        (match) => match[1],
      ),
    );
    const used = [...new Set(HELPERS.match(/\bu[A-Z]\w*/g) ?? [])];
    expect(used.sort()).toEqual(['uPalette_colours', 'uParam_colourway']);
    expect(used.filter((name) => !declared.has(name))).toEqual([]);
    expect(CONTROLS.map(({ id, type }) => `${id} ${type}`)).toEqual([
      'colours palette',
      'colourway choice',
    ]);
    // As many options as the number it counts to.
    expect(CONTROLS[1].options).toHaveLength((CONTROLS[1].max ?? 0) + 1);
  });

  it('gives every piece the scene above used', () => {
    // The control: what is checked is what the skills really hold.
    [
      'ledSegment',
      'needleInk',
      'glassLit',
      'metalLit',
      'glowLit',
      'sceneTint',
    ].forEach((name) => expect(HELPERS).toContain(`${name}(`));
  });
});

describe('the colours it offers', () => {
  it('are moods, and never a rainbow', () => {
    const sets = skill('fluideq-colours')
      .split('\n')
      .filter((line) => line.startsWith('- ') || line.includes('"stops"'))
      .map((line) => line.match(/#[0-9a-f]{6}/g) ?? [])
      .filter((colours) => colours.length >= 3);
    expect(sets.length).toBeGreaterThan(5);
    expect(sets.filter(isRainbow)).toEqual([]);
  });

  it('are not a rainbow in the brief’s own examples either', () => {
    const examples = fs
      .readFileSync(
        path.join(__dirname, '../../../renderer/studio/aiPromptControls.ts'),
        'utf8',
      )
      .split('\n')
      .map((line) => line.match(/#[0-9a-f]{6}/g) ?? [])
      .filter((colours) => colours.length >= 3);
    expect(examples.length).toBeGreaterThan(1);
    expect(examples.filter(isRainbow)).toEqual([]);
  });
});

describe('the picks behind the +', () => {
  it('each lead to a skill FluidEQ ships, and to the part it names', () => {
    const missing = STUDIO_SKILL_PICKS.filter((pick) => {
      const name = /^\[(fluideq-[a-z-]+):/.exec(
        withSkillPicks([pick], ''),
      )?.[1];
      if (!name || !fs.existsSync(path.join(SKILLS, name, 'SKILL.md'))) {
        return true;
      }
      // A skill of several parts has one by the pick's own name.
      return (
        ['fluideq-analyzers', 'fluideq-materials'].includes(name) &&
        !new RegExp(`^## ${pick}\\b`, 'm').test(skill(name))
      );
    });
    expect(missing).toEqual([]);
  });
});
