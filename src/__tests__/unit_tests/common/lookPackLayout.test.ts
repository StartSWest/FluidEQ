/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A skin's own arrangement of a DSP stage's page (Ivan, 2026-12-22: "quiero
 * que cada tema ponga su propio layout"), as a pack says it. Read like the
 * rest of a pack: what this app cannot use is dropped and the skin kept. Each
 * rule has a case kept and one dropped.
 */

import { readLookPack } from 'common/lookPack';
import { layoutOf, type IRackLayout } from 'common/lookPackLayout';
import lookPackRefusals from 'common/lookPackRefusals';
import { rackSkinCss } from 'renderer/store/lookPackCss';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = {
  base: '#101010',
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [],
};

const fileOf = (layout: unknown, stage?: unknown) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id: 'desk',
    kind: 'rack',
    version: 1,
    names: { en: 'Desk' },
    pictures: { cap: TILE, up: TILE, down: TILE, bolt: TILE },
    rack: { dark: { ...plate, stage }, light: plate, layout },
  });

const rackOf = (layout: unknown) => {
  const read = readLookPack(fileOf(layout));
  if (!read.ok || !read.pack.rack) {
    throw new Error('The pack was refused');
  }
  return read.pack.rack;
};

const readLayout = (layout: unknown) => rackOf(layout).layout;

const DESK: IRackLayout = {
  plan: 'strips',
  lead: {
    as: 'fader',
    size: 1.4,
    grip: { picture: 'cap', width: 60, height: 90 },
  },
  trims: { as: 'knob', size: 0.7 },
  frequencies: 'dials',
  switches: 'key',
  choices: 'keys',
};

describe('What of an arrangement is left out, in words', () => {
  it('is nothing for one the app draws whole', () => {
    expect(lookPackRefusals(fileOf(DESK, { side: 'light' }))).toEqual([]);
  });

  it.each<[string, unknown, unknown]>([
    [
      'a plan it does not know',
      { ...DESK, plan: 'orbit' },
      { at: 'rack.layout.plan', wrong: 'not-a-choice' },
    ],
    [
      'no plan',
      { lead: { as: 'fader' } },
      { at: 'rack.layout.plan', wrong: 'incomplete' },
    ],
    [
      'a dial too large',
      { ...DESK, trims: { size: 3 } },
      {
        at: 'rack.layout.trims.size',
        wrong: 'out-of-range',
        range: [0.6, 2],
      },
    ],
    [
      'a grip the pack has not got',
      {
        ...DESK,
        lead: { grip: { picture: 'gone', width: 40, height: 60 } },
      },
      { at: 'rack.layout.lead.grip.picture', wrong: 'no-such-picture' },
    ],
    [
      'a picture with no height',
      { ...DESK, ears: { picture: 'bolt', width: 16 } },
      { at: 'rack.layout.ears.height', wrong: 'incomplete' },
    ],
    [
      'a cable of no colour',
      { ...DESK, cables: { colours: ['#e5484d', 'red'] } },
      { at: 'rack.layout.cables.colours.1', wrong: 'not-a-colour' },
    ],
    [
      'a sag it reads as its own',
      { ...DESK, cables: { colours: ['#e5484d'], sag: 4 } },
      {
        at: 'rack.layout.cables.sag',
        wrong: 'out-of-range',
        range: [0, 1],
        read: 0.35,
      },
    ],
    [
      'a field of an earlier draft',
      { ...DESK, screenAt: 'top' },
      { at: 'rack.layout.screenAt', wrong: 'not-known' },
    ],
    [
      'a filter there is no page for',
      { ...DESK, filters: { reverse: { plan: 'units' } } },
      { at: 'rack.layout.filters.reverse', wrong: 'not-known' },
    ],
    [
      'something of one filter',
      { ...DESK, filters: { exciter: { switches: 'dimmer' } } },
      {
        at: 'rack.layout.filters.exciter.switches',
        wrong: 'not-a-choice',
      },
    ],
  ])('says %s', (_, layout, refusal) => {
    expect(lookPackRefusals(fileOf(layout))).toEqual([refusal]);
  });

  it('says a side that is none, and an ink that is no colour', () => {
    expect(
      lookPackRefusals(fileOf(DESK, { side: 'grey', screenInk: 'pale' })),
    ).toEqual([
      { at: 'rack.dark.stage.side', wrong: 'not-a-choice' },
      { at: 'rack.dark.stage.screenInk', wrong: 'not-a-colour' },
    ]);
  });
});

describe('A skin that says how a stage’s parts stand', () => {
  it('keeps everything the app knows', () => {
    expect(readLayout(DESK)).toEqual(DESK);
  });

  it('is none for a skin that says nothing of it', () => {
    expect(rackOf(undefined)).not.toHaveProperty('layout');
  });

  it('is dropped whole, and the skin kept, for a plan this app does not know', () => {
    expect(readLayout({ ...DESK, plan: 'orbit' })).toBeUndefined();
    expect(readLayout({ lead: { as: 'fader' } })).toBeUndefined();
    expect(rackOf({ ...DESK, plan: 'orbit' }).dark.base).toBe('#101010');
  });

  it.each([
    ['a size out of its bounds', { lead: { size: 2.4 } }],
    ['a size that is no number', { trims: { size: '1' } }],
    ['a control it does not draw', { lead: { as: 'joystick' } }],
    ['a switch it does not draw', { switches: 'button' }],
    [
      'a grip of a picture it has not got',
      { lead: { grip: { picture: 'none', width: 40, height: 40 } } },
    ],
    [
      'a grip too large to hold',
      { lead: { grip: { picture: 'cap', width: 400, height: 40 } } },
    ],
    [
      'a lever with one of its two ways',
      { switch: { on: 'up', width: 30, height: 40 } },
    ],
    ['cables of no colour', { cables: { colours: ['not a colour'] } }],
    ['a wheel that is not a yes', { wheel: 'yes' }],
  ])('drops %s and keeps the plan', (_, part) => {
    expect(readLayout({ plan: 'units', ...part })).toEqual({ plan: 'units' });
  });

  it('gives cables with no sag of their own the usual one, and six colours at most', () => {
    const colours = [
      '#111111',
      '#222222',
      '#333333',
      '#444444',
      '#555555',
      '#666666',
      '#777777',
    ];
    expect(readLayout({ plan: 'panels', cables: { colours } })?.cables).toEqual(
      {
        colours: colours.slice(0, 6),
        sag: 0.35,
      },
    );
  });

  it('lets one filter stand apart, and drops a filter it has no page for', () => {
    const layout = readLayout({
      ...DESK,
      filters: {
        dynamics: { plan: 'units', lead: { as: 'knob' } },
        reverb: { plan: 'units' },
        exciter: { plan: 'orbit' },
      },
    });
    expect(layout?.filters).toEqual({
      dynamics: { plan: 'units', lead: { as: 'knob' } },
    });
    if (!layout) {
      throw new Error('The arrangement was dropped');
    }
    expect(layoutOf(layout, 'dynamics')).toMatchObject({
      plan: 'units',
      lead: { as: 'knob' },
      switches: 'key',
    });
    expect(layoutOf(layout, 'exciter').plan).toBe('strips');
    expect(layoutOf(layout, 'exciter')).not.toHaveProperty('filters');
  });
});

describe('The pictures of an arrangement', () => {
  const sheet = (layout: unknown) =>
    rackSkinCss(rackOf(layout), {
      cap: 'blob:cap',
      up: 'blob:up',
      down: 'blob:down',
      bolt: 'blob:bolt',
    });

  it('are written for the grip, the lever and the bolts a skin brings', () => {
    const css = sheet({
      ...DESK,
      switch: { on: 'up', off: 'down', width: 30, height: 40 },
      ears: { picture: 'bolt', width: 16, height: 16 },
    });
    expect(css).toContain('--rack-lead-grip: url("blob:cap")');
    expect(css).toContain('--rack-lead-grip-width: 60px');
    expect(css).toContain('--rack-switch-on: url("blob:up")');
    expect(css).toContain('--rack-ear: url("blob:bolt")');
  });

  it('are none for a skin that brings none, and the app’s own are drawn', () => {
    expect(sheet({ plan: 'units' })).not.toMatch(
      /--rack-(lead|trim|switch|ear)/,
    );
  });
});
