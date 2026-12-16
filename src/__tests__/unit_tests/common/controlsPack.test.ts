/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A knobs-and-sliders pack as the app reads one (`controlsPack.ts`): data
 * alone, read forward-compatibly. A field this app does not know is
 * ignored, a layer it cannot draw is dropped, a part with nothing left to
 * draw is dropped, and only a newer schema refuses the pack, because an
 * older app would draw it wrong rather than draw less of it.
 */

import { CONTROLS_SCHEMA } from 'common/controlsPack';
import { parseControlColour } from 'common/controlsPackParts';
import readControlsRecipe from 'common/controlsPackRead';
import { lookPackParts, readLookPack } from 'common/lookPack';
import {
  PIXEL,
  SLIDER_PANE,
  controlsPackFile,
  sliderWithPane,
} from '../../utils/controlsPackKit';

const read = (file: Record<string, unknown>) =>
  readLookPack(JSON.stringify(file));

const recipeOf = (overrides: Record<string, unknown>) => {
  const outcome = read(controlsPackFile('test-brass', overrides));
  if (!outcome.ok) {
    throw new Error(outcome.reason);
  }
  const { controls } = outcome.pack;
  if (!controls) {
    throw new Error('no controls');
  }
  return controls;
};

describe('a knobs-and-sliders pack', () => {
  it('reads its knob, its power key and its handle, with what was left unsaid filled in', () => {
    const controls = recipeOf({});
    expect(controls.knob?.layers).toEqual([
      {
        picture: 'body',
        x: 0.5,
        y: 0.5,
        w: 0.66,
        h: 0.66,
        opacity: 1,
        when: 'always',
        turn: 'still',
        light: 'steady',
        place: 'over',
      },
      {
        picture: 'pointer',
        x: 0.5,
        y: 0.5,
        w: 0.66,
        h: 0.66,
        opacity: 1,
        when: 'always',
        paint: 'accent',
        turn: 'value',
        light: 'steady',
        place: 'over',
      },
    ]);
    expect(controls.knob?.ring?.value[0]).toEqual({
      width: 4,
      colour: 'accent',
      opacity: 1,
      ends: 'round',
    });
    expect(controls.power?.layers.map(({ when }) => when)).toEqual([
      'off',
      'on',
    ]);
    expect(controls.slider).toMatchObject({
      box: 'rect',
      reach: 1.2,
      fill: { width: 4, face: [['band', 0]] },
      scale: { thick: 2, colour: 'band' },
    });
  });

  it('ignores what this app does not know, at every level', () => {
    const controls = recipeOf({
      shine: { mode: 'holographic' },
      knob: {
        wobble: 3,
        layers: [{ picture: 'body', sparkle: true }],
        ring: {
          r: 30,
          bloom: 9,
          track: [{ width: 2, colour: 'text-faint', glowFrom: 'moon' }],
          value: [],
        },
      },
    });
    expect(controls.knob?.layers).toHaveLength(1);
    expect(controls.knob?.layers[0]).not.toHaveProperty('sparkle');
    expect(controls.knob?.ring?.track).toEqual([
      { width: 2, colour: 'text-faint', opacity: 1, ends: 'round' },
    ]);
    expect(controls).not.toHaveProperty('shine');
  });

  it('drops a layer it cannot draw and keeps the others', () => {
    const controls = recipeOf({
      knob: {
        layers: [
          { picture: 'missing' },
          { picture: 'body', w: 40 },
          { picture: 'body', paint: 'red;} body { display: none' },
          { picture: 'body', when: 'sometimes' },
          { picture: 'body', window: 'sepia' },
          { picture: 'pointer', turn: 'value' },
        ],
      },
    });
    expect(controls.knob?.layers.map(({ picture }) => picture)).toEqual([
      'pointer',
    ]);
  });

  it('lets a power key draw its own ring and sign: a ring of no width, a sign of no colour, pictures past its disc', () => {
    const clear = { mix: '#000000', share: 0, over: 'transparent' };
    const controls = recipeOf({
      power: {
        layers: [{ picture: 'key', w: 1.8, h: 1.8, when: 'on' }],
        ring: { width: 0, off: 'accent', on: 'accent' },
        glyph: { off: clear, on: clear },
      },
    });
    expect(controls.power).toMatchObject({
      layers: [{ picture: 'key', w: 1.8, h: 1.8, when: 'on' }],
      ring: { width: 0 },
      glyph: { off: clear, on: clear },
    });
  });

  it('adds a stencil’s colour like light where the pack says so, and drops a layer laid a way it does not know', () => {
    const controls = recipeOf({
      power: {
        layers: [
          { picture: 'key', when: 'on' },
          { picture: 'key', when: 'on', paint: 'accent', blend: 'add' },
          // Laid flat, these would be drawn wrong: a blend of a later app, and one with no colour to add.
          { picture: 'key', when: 'on', paint: 'accent', blend: 'screen' },
          { picture: 'key', when: 'on', blend: 'add' },
        ],
      },
    });
    expect(controls.power?.layers).toEqual([
      expect.not.objectContaining({ blend: expect.anything() }),
      expect.objectContaining({ paint: 'accent', blend: 'add' }),
    ]);
  });

  it('lays a knob’s layer under its ring only where it says so, and drops one that says what it cannot', () => {
    const controls = recipeOf({
      knob: {
        layers: [
          { picture: 'body', place: 'under' },
          { picture: 'pointer', turn: 'value' },
          { picture: 'pointer', place: 'beside' },
        ],
      },
    });
    expect(controls.knob?.layers.map(({ place }) => place)).toEqual([
      'under',
      'over',
    ]);
  });

  it('fills a turning shape with a light of its own only where the light is one of its pictures', () => {
    const controls = recipeOf({
      knob: {
        layers: [
          { picture: 'pointer', turn: 'value', shade: 'body' },
          // A silhouette with no light to fill it would be seen as it is.
          { picture: 'pointer', turn: 'value', shade: 'missing' },
          { picture: 'pointer', turn: 'value', shade: 3 },
        ],
      },
    });
    expect(controls.knob?.layers).toEqual([
      expect.objectContaining({
        picture: 'pointer',
        turn: 'value',
        shade: 'body',
      }),
    ]);
  });

  it('drops a part with nothing left to draw, and a pack with no part left', () => {
    // A knob with no picture it can use and no ring is no knob: a slider's
    // pack goes on without it, and a knob's pack has nothing left to be.
    const noKnob = { knob: { layers: [{ picture: 'missing' }] } };
    const asSlider = read(controlsPackFile('test-brass', noKnob, 'slider'));
    expect(asSlider.ok && asSlider.pack.controls?.knob).toBeUndefined();
    expect(asSlider.ok && asSlider.pack.controls?.slider).toBeDefined();
    expect(read(controlsPackFile('test-brass', noKnob, 'knob'))).toEqual({
      ok: false,
      reason: 'controls',
    });
    // Nothing to draw a knob or a handle with: refused as a whole, and the
    // app draws its own in their place.
    expect(
      read(
        controlsPackFile('test-brass', {
          knob: { layers: [{ picture: 'missing' }] },
          slider: { box: 'rect', cap: [{ picture: 'missing' }] },
        }),
      ),
    ).toEqual({ ok: false, reason: 'controls' });
  });

  it('keeps the part it can draw when the other is unreadable', () => {
    const controls = recipeOf({
      slider: { box: 'triangle', cap: [{ picture: 'cap' }] },
    });
    expect(controls.slider).toBeUndefined();
    expect(controls.knob).toBeDefined();
    // A power key comes only with a knob.
    expect(controls.power).toBeDefined();
  });

  it('refuses a pack with no knob and no handle, and keeps one of a newer schema for a newer FluidEQ', () => {
    expect(
      read(controlsPackFile('test-brass', { knob: 1, slider: 'x' })),
    ).toEqual({ ok: false, reason: 'controls' });
    // Too new, with its id, as any look this app is too old to draw: main
    // keeps the signed file and Yours says a newer FluidEQ draws it.
    expect(
      read(controlsPackFile('test-brass', { schema: CONTROLS_SCHEMA + 1 })),
    ).toEqual({ ok: false, reason: 'too-new', id: 'test-brass' });
    // Control: the same pack at this app's schema reads.
    expect(
      read(controlsPackFile('test-brass', { schema: CONTROLS_SCHEMA })).ok,
    ).toBe(true);
  });

  it('cuts a ring into lamps only with a whole number of them', () => {
    const lamps = (value: unknown) =>
      readControlsRecipe(
        {
          knob: {
            ring: {
              r: 30,
              track: [{ width: 2, colour: 'accent', lamps: value }],
              value: [],
            },
          },
        },
        { body: PIXEL },
      );
    expect(lamps({ count: 25, fill: 0.5 })).toMatchObject({
      ok: true,
      recipe: {
        knob: { ring: { track: [{ lamps: { count: 25, fill: 0.5 } }] } },
      },
    });
    // What adorns the lamps is read where it is readable, and left out where not.
    expect(
      lamps({ count: 25, fill: 0.5, to: 'second', lift: 0.55 }),
    ).toMatchObject({
      recipe: {
        knob: { ring: { track: [{ lamps: { to: 'second', lift: 0.55 } }] } },
      },
    });
    const plain = lamps({ count: 25, fill: 0.5, to: 'red;}', lift: 4 });
    expect(plain).toMatchObject({
      recipe: {
        knob: { ring: { track: [{ lamps: { count: 25, fill: 0.5 } }] } },
      },
    });
    expect(JSON.stringify(plain)).not.toMatch(/"to"|"lift"/);
    // Two and a half lamps, or none at all: the stroke is dropped, and with
    // it the only thing the knob had.
    expect(lamps({ count: 2.5, fill: 0.5 })).toEqual({
      ok: false,
      reason: 'controls',
    });
    expect(lamps({ count: 25, fill: 1 })).toEqual({
      ok: false,
      reason: 'controls',
    });
  });

  it('draws a ring’s lamps as one of its pictures, and as stretches where that picture cannot be drawn', () => {
    const shaped = (shape: unknown) =>
      readControlsRecipe(
        {
          knob: {
            ring: {
              r: 30,
              track: [
                {
                  width: 2,
                  colour: 'accent',
                  lamps: { count: 11, fill: 0.3, shape },
                },
              ],
              value: [],
            },
          },
        },
        { body: PIXEL, pip: PIXEL },
      );
    expect(shaped({ picture: 'pip', size: 4 })).toMatchObject({
      recipe: {
        knob: {
          ring: {
            track: [
              { lamps: { shape: { picture: 'pip', size: 4, face: 'out' } } },
            ],
          },
        },
      },
    });
    expect(shaped({ picture: 'pip', size: 4, face: 'up' })).toMatchObject({
      recipe: {
        knob: { ring: { track: [{ lamps: { shape: { face: 'up' } } }] } },
      },
    });
    // A picture the pack does not bring, a size past a third of the dial, or
    // a way of facing this app does not know: the lamps light as stretches.
    [
      { picture: 'gone', size: 4 },
      { picture: 'pip', size: 30 },
      { picture: 'pip', size: 4, face: 'sideways' },
      'pip',
    ].forEach((shape) => {
      const read = shaped(shape);
      expect(read).toMatchObject({
        recipe: {
          knob: { ring: { track: [{ lamps: { count: 11, fill: 0.3 } }] } },
        },
      });
      expect(JSON.stringify(read)).not.toMatch(/"shape"/);
    });
  });

  it('draws a stroke at its own radius when it says one the knob’s box holds', () => {
    const stroke = (value: Record<string, unknown>) =>
      readControlsRecipe(
        {
          knob: {
            ring: {
              r: 30,
              track: [],
              value: [{ width: 2, colour: 'accent' }, value],
            },
          },
        },
        { body: PIXEL },
      );
    expect(
      stroke({
        width: 4,
        colour: 'accent',
        r: 33,
        lamps: { count: 3, fill: 0.02 },
      }),
    ).toMatchObject({
      ok: true,
      recipe: {
        knob: {
          ring: {
            value: [{ width: 2 }, { r: 33, lamps: { count: 3, fill: 0.02 } }],
          },
        },
      },
    });
    // A glow as wide as the neon knob's is a stroke; one wider than the box is not.
    expect(stroke({ width: 12.5, colour: 'accent' })).toMatchObject({
      recipe: { knob: { ring: { value: [{}, { width: 12.5 }] } } },
    });
    [
      { width: 2, colour: 'accent', r: 40 },
      { width: 2, colour: 'accent', r: '33' },
      { width: 17, colour: 'accent' },
    ].forEach((unreadable) => {
      expect(stroke(unreadable)).toMatchObject({
        recipe: { knob: { ring: { value: [{ width: 2 }] } } },
      });
    });
  });

  it('reads a scale figure by figure, leaving the app’s own where one is unreadable', () => {
    const controls = recipeOf({
      slider: {
        box: 'round',
        cap: [{ picture: 'cap' }],
        scale: {
          thick: 99,
          clear: 6,
          zero: { width: 30, height: 2, clear: 8 },
        },
      },
    });
    expect(controls.slider?.scale).toEqual({
      clear: 6,
      zero: { width: 30, height: 2, clear: 8 },
    });
  });
});

describe('a control’s colour', () => {
  it('is a pack’s colour, the accent, the band’s own, or one worked out from them', () => {
    expect(parseControlColour('#a0b0c0')).toBe('#a0b0c0');
    expect(parseControlColour('surface-panel')).toBe('surface-panel');
    expect(parseControlColour('band')).toBe('band');
    expect(parseControlColour({ from: 'band', l: 0.2 })).toEqual({
      from: 'band',
      l: 0.2,
      c: 1,
      min: 0,
      max: 1,
    });
    expect(
      parseControlColour({ mix: 'accent', share: 0.5, over: 'surface-base' }),
    ).toEqual({ mix: 'accent', share: 0.5, over: 'surface-base' });
  });

  it('is never text of the pack’s own', () => {
    [
      'red',
      'var(--accent)',
      'url(x)',
      '#12345',
      { from: 'band', l: 4 },
      { mix: 'accent' },
      {
        mix: { mix: { mix: { mix: 'band', share: 1 }, share: 1 }, share: 1 },
        share: 1,
      },
    ].forEach((colour) => expect(parseControlColour(colour)).toBeUndefined());
  });

  // A slider brings the pane it stands in (Ivan, 2026-12-13: "the slider
  // pane brings its texture too").
  describe('a slider’s pane', () => {
    const read = (pane: unknown) => {
      const result = readLookPack(
        JSON.stringify(controlsPackFile('test-brass', sliderWithPane(pane))),
      );
      if (!result.ok) {
        throw new Error(result.reason);
      }
      return result.pack;
    };

    it('is read as a window theme’s surface, held at the same cap, and named among what the pack brings', () => {
      const pack = read(SLIDER_PANE);
      expect(pack.controls?.slider?.pane?.strength).toBe(0.35);
      expect(pack.controls?.slider?.pane?.layers).toHaveLength(2);
      expect(lookPackParts(pack)).toContain('pane');
    });

    it('is dropped, and the slider kept, when it draws nothing or is no surface', () => {
      [
        { strength: 0.2, layers: [] },
        {
          strength: 0.2,
          layers: [{ picture: 'missing', width: 64, height: 64 }],
        },
        'wood',
      ].forEach((pane) => {
        const pack = read(pane);
        expect(pack.controls?.slider?.cap).toHaveLength(2);
        expect(pack.controls?.slider?.pane).toBeUndefined();
        expect(lookPackParts(pack)).not.toContain('pane');
      });
    });
  });
});
