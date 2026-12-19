/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ShaderLib, Vector4 } from 'three';
import { checkMemberWorldHook } from '../../../common/memberSceneRules';
import type { IScenePack } from '../../../common/scenePacks';
import { createWorldInputs } from '../../../renderer/graph/world/worldInputs';
import { spliceWorldHooks } from '../../../renderer/graph/world/worldShaderHooks';

/**
 * Where the graph's band stands (`uSpectrumRect`) is handed to every world
 * material, and a hook that reads it declares it itself, as Glacier's tubes,
 * Galaxy's arms and Hyperdrive's metal always have. On 2026-12-07 the shader
 * contract declared it as well: each of those hooks became a redefinition
 * ("'uSpectrumRect' : redefinition"), the three worlds failed to compile and
 * played their skies, and nothing in the suite noticed, because no test
 * counted what a spliced stage declares. GLSL refuses a second declaration
 * of a uniform in one stage, so a hook's own must be the only one there.
 */
describe('the graph’s band in a world material’s own GLSL', () => {
  // Shape-keeping scenery, as the 3D graph guide tells the agent to write it.
  const VERTEX_HOOK = `// Handed to every material, declared by the hook that reads it.
uniform vec4 uSpectrumRect;
vec3 worldDisplace(vec3 p, vec3 n, WorldVertex v) {
  float spread = max(1.0, uSpectrumRect.y - uSpectrumRect.x);
  return vec3(p.x / spread, p.y, p.z / spread);
}`;

  const FRAGMENT_HOOK = `uniform vec4 uSpectrumRect;
void worldSurface(inout vec4 colour, inout vec3 emissive, WorldSurface s) {
  float u = (s.uv.x - uSpectrumRect.x) / max(uSpectrumRect.y - uSpectrumRect.x, 1e-4);
  emissive += vec3(texture(uSpectrum, vec2(u, 0.5)).r);
}`;

  const DECLARATION =
    /\buniform\s+(?:(?:lowp|mediump|highp)\s+)?vec4\s+uSpectrumRect\s*;/g;

  const declarations = (glsl: string) => (glsl.match(DECLARATION) ?? []).length;

  // Every way a material is spliced: lit and unlit, on terrain or not, with
  // the floor's reflection or without.
  const shapes = [false, true].flatMap((unlit) =>
    [false, true].flatMap((terrain) =>
      [false, true].map((mirror) => ({ unlit, terrain, mirror })),
    ),
  );

  const splice = (
    shape: { unlit: boolean; terrain: boolean; mirror: boolean },
    hooks: { vertex?: string; fragment?: string },
    packDeclarations = '',
  ) => {
    const three = shape.unlit ? ShaderLib.basic : ShaderLib.standard;
    return spliceWorldHooks(
      {
        vertexShader: three.vertexShader,
        fragmentShader: three.fragmentShader,
      },
      { ...hooks, ...shape },
      packDeclarations,
    );
  };

  it('is declared once in each stage whose hook declares it', () => {
    shapes.forEach((shape) => {
      const spliced = splice(shape, {
        vertex: VERTEX_HOOK,
        fragment: FRAGMENT_HOOK,
      });
      expect(declarations(spliced.vertexShader)).toBe(1);
      expect(declarations(spliced.fragmentShader)).toBe(1);
    });
  });

  it('is not declared by FluidEQ in any stage, so no hook’s own is a second', () => {
    shapes.forEach((shape) => {
      const plain = splice(shape, {
        vertex:
          'vec3 worldDisplace(vec3 p, vec3 n, WorldVertex v) { return p; }',
        fragment:
          'void worldSurface(inout vec4 colour, inout vec3 emissive, WorldSurface s) {}',
      });
      expect(declarations(plain.vertexShader)).toBe(0);
      expect(declarations(plain.fragmentShader)).toBe(0);
    });
  });

  it('is counted twice when something else declares it beside the hook', () => {
    // The control for the two cases above: a second declaration spliced into
    // the same stage, as the contract's was, is seen.
    const doubled = splice(
      { unlit: false, terrain: false, mirror: false },
      { vertex: VERTEX_HOOK, fragment: FRAGMENT_HOOK },
      'uniform vec4 uSpectrumRect;\n',
    );
    expect(declarations(doubled.vertexShader)).toBe(2);
    expect(declarations(doubled.fragmentShader)).toBe(2);
  });

  it('is handed to every material, so the hook that declares it reads the band', () => {
    const inputs = createWorldInputs(
      { params: [] } as unknown as IScenePack,
      null,
    );
    expect(inputs.uniforms.uSpectrumRect.value).toBeInstanceOf(Vector4);
    inputs.dispose();
  });

  it('may be declared by a member’s own hook', () => {
    expect(checkMemberWorldHook(VERTEX_HOOK, 'vertex')).toEqual([]);
    expect(checkMemberWorldHook(FRAGMENT_HOOK, 'fragment')).toEqual([]);
    // The checker is reading these hooks, not passing everything.
    expect(
      checkMemberWorldHook(
        `${VERTEX_HOOK}\nvoid spin() { while (true) {} }`,
        'vertex',
      ),
    ).not.toEqual([]);
  });
});
