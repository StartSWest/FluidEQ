/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A graph style with a drawing of its own (Ivan, 2026-12-21): read as data, so
 * what could not be played is refused before anything tries. Every refusal
 * stands beside the same drawing read whole.
 */

import { MAX_DRAWING_SOURCE, readGraphDrawing } from 'common/graphDrawing';

const SOURCE = 'vec4 sceneColour(vec2 uv) { return vec4(uv, 0.0, 1.0); }';
const drawing = (over: Record<string, unknown> = {}) => ({
  contract: 11,
  source: SOURCE,
  params: [{ id: 'glow', min: 0, max: 1, value: 0.5 }],
  ...over,
});

describe('a graph style’s own drawing', () => {
  it('is read with its settings and how it answers the music', () => {
    const response = { attack: 14, release: 260 };
    expect(readGraphDrawing(drawing({ response }))).toEqual({
      contract: 11,
      source: SOURCE,
      params: [{ id: 'glow', min: 0, max: 1, value: 0.5 }],
      response,
    });
  });

  it('may offer no settings, and says nothing of a response it lacks', () => {
    expect(readGraphDrawing(drawing({ params: undefined }))).toEqual({
      contract: 11,
      source: SOURCE,
      params: [],
    });
  });

  it.each([
    ['no drawing at all', undefined],
    ['a list for a drawing', []],
    ['a contract that is not a whole number', drawing({ contract: 1.5 })],
    ['a contract under the first', drawing({ contract: 0 })],
    ['a source with nothing to call', drawing({ source: 'void main() {}' })],
    ['letters GLSL does not have', drawing({ source: `${SOURCE} // ñ` })],
    [
      'more source than a scene may have',
      drawing({ source: SOURCE.padEnd(MAX_DRAWING_SOURCE + 1, ' ') }),
    ],
    ['a setting that is not one', drawing({ params: ['glow'] })],
    [
      'more settings than the menu holds',
      drawing({ params: Array.from({ length: 15 }, () => ({ id: 'a' })) }),
    ],
  ])('is refused for %s', (_why, value) => {
    expect(readGraphDrawing(value)).toBeUndefined();
  });

  it('is read, or not, when a part of it is nested past writing', () => {
    // As a file says it, which is parsed without trouble at any depth.
    const deep: unknown = JSON.parse(
      `${'['.repeat(60_000)}1${']'.repeat(60_000)}`,
    );
    expect(readGraphDrawing(drawing({ params: [{ deep }] }))).toBeUndefined();
    const read = readGraphDrawing(drawing({ response: { deep } }));
    expect(read?.source).toBe(SOURCE);
    expect(read?.response).toBeUndefined();
  });

  it('never hands on the parts only a scene has', () => {
    const read = readGraphDrawing(
      drawing({ world: { rooms: 1 }, windowColours: { accent: '#fff' } }),
    );
    expect(read).toBeDefined();
    expect(Object.keys(read ?? {}).sort()).toEqual([
      'contract',
      'params',
      'source',
    ]);
  });
});
