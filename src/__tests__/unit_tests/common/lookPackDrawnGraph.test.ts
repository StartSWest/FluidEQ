/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the packs of 2026-12-21 bring over the ones before: a graph with a
 * drawing of its own inside the recipe it already had, and the theme's paper.
 *
 * The drawing stands inside the recipe because of who already bought one: a
 * FluidEQ 3.0 refuses a higher schema, and the graph would have left its
 * owner's window. Beside the form it is left out there, and the form is drawn.
 */

import { GRAPH_SCHEMA } from 'common/graphPack';
import { lookPackParts, readLookPack } from 'common/lookPack';

const drawing = {
  contract: 11,
  source: 'vec4 sceneColour(vec2 uv) { return vec4(1.0); }',
  params: [],
};
const form = {
  schema: GRAPH_SCHEMA,
  style: 'diamonds',
  palette: 'level',
  stops: [
    { colour: '#0f8a55', at: 0 },
    { colour: '#cf2430', at: 1 },
  ],
};
const answerTo = (over: Record<string, unknown>) =>
  readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'card-table',
      kind: 'graph',
      version: 1,
      names: { en: 'Card table' },
      pictures: {},
      ...over,
    }),
  );
const read = (over: Record<string, unknown>) => {
  const answer = answerTo(over);
  if (!answer.ok) {
    throw new Error(`refused: ${answer.reason}`);
  }
  return answer.pack;
};

describe('a pack whose graph has a drawing', () => {
  it('has it beside the form an older FluidEQ draws', () => {
    const { graph } = read({ graph: { ...form, drawing } });
    expect(graph?.drawing).toEqual(drawing);
    expect(graph?.style).toBe('diamonds');
    expect(lookPackParts(read({ graph: { ...form, drawing } }))).toContain(
      'graph',
    );
  });

  it('keeps its form when the drawing cannot be played', () => {
    const { graph } = read({
      graph: { ...form, drawing: { ...drawing, source: '' } },
    });
    expect(graph?.style).toBe('diamonds');
    expect(graph?.drawing).toBeUndefined();
  });

  it('is refused with no form, as it would be in 3.0 (the control)', () => {
    expect(answerTo({ graph: { schema: GRAPH_SCHEMA, drawing } }).ok).toBe(
      false,
    );
    expect(answerTo({ graph: form }).ok).toBe(true);
  });

  it('comes with a window theme the same way', () => {
    const theme = read({
      kind: 'theme',
      theme: { shade: 14 },
      graph: { ...form, drawing },
    });
    expect(theme.graph?.drawing).toEqual(drawing);
    expect(theme.theme?.shade).toBe(14);
  });
});

describe('a theme’s paper', () => {
  const paperOf = (paper: unknown) =>
    read({ kind: 'theme', theme: { shade: 88, paper } }).theme?.paper;

  it('is a plain colour, in small letters', () => {
    expect(paperOf('#EFD9B8')).toBe('#efd9b8');
  });

  it.each([
    ['see-through', '#efd9b880'],
    ['a name', 'cork'],
    ['a number', 7],
  ])('is left out when it is %s', (_what, paper) => {
    expect(paperOf(paper)).toBeUndefined();
  });
});
