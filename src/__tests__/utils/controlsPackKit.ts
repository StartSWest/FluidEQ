/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readLookPack, type ILookPack } from 'common/lookPack';

/** One transparent pixel, as the only pictures a pack may bring are written. */
export const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/** A knobs-and-sliders pack's file as the server signs it: a knob, its power key, and a handle. */
export const controlsPackFile = (
  id = 'test-brass',
  overrides: Record<string, unknown> = {},
  // On the knobs' shelf, or the sliders' when it brings no knob.
  kind: 'knob' | 'slider' = 'knob' in overrides && overrides.knob === undefined
    ? 'slider'
    : 'knob',
) => ({
  format: 'fluideq-look-pack',
  schema: 1,
  id,
  kind,
  version: 1,
  names: { en: 'Test brass', es: 'Latón de prueba' },
  pictures: { body: PIXEL, pointer: PIXEL, cap: PIXEL, key: PIXEL },
  controls: {
    knob: {
      layers: [
        { picture: 'body', w: 0.66, h: 0.66 },
        {
          picture: 'pointer',
          w: 0.66,
          h: 0.66,
          turn: 'value',
          paint: 'accent',
        },
      ],
      ring: {
        r: 30,
        track: [{ width: 4, colour: 'border-panel' }],
        value: [{ width: 4, colour: 'accent' }],
      },
      marks: { r: 35, size: 1, colour: 'text-faint' },
    },
    power: {
      layers: [
        { picture: 'key', when: 'off' },
        { picture: 'key', when: 'on', paint: 'accent' },
      ],
      ring: { width: 2, off: 'border-panel', on: 'accent' },
    },
    slider: {
      box: 'rect',
      reach: 1.2,
      cap: [
        { picture: 'cap' },
        { picture: 'cap', paint: 'band', when: 'hover' },
      ],
      rail: {
        width: 4,
        face: [
          ['surface-block', 0],
          ['border-panel', 100],
        ],
      },
      fill: { width: 4, face: [['band', 0]] },
      scale: { thick: 2, colour: 'band' },
    },
    ...overrides,
  },
});

/** A pane a slider brings: a picture laid in multiply, and a sheen over it. */
export const SLIDER_PANE = {
  strength: 0.6,
  layers: [
    { picture: 'cap', width: 64, height: 64, blend: 'multiply' },
    {
      gradient: {
        angle: 180,
        stops: [
          ['#ffffff14', 0],
          ['#ffffff00', 100],
        ],
      },
    },
  ],
};

/** The kit's handle, with `pane` as the pane it brings. */
export const sliderWithPane = (pane: unknown = SLIDER_PANE) => ({
  slider: { ...controlsPackFile().controls.slider, pane },
});

/** The same pack, read as the app reads a signed file. */
export const controlsPack = (
  id = 'test-brass',
  overrides: Record<string, unknown> = {},
): ILookPack => {
  const read = readLookPack(JSON.stringify(controlsPackFile(id, overrides)));
  if (!read.ok) {
    throw new Error(`the kit's pack does not read: ${read.reason}`);
  }
  return read.pack;
};

/**
 * The window told by main that the account has these packs
 * (`lookStoreState.ts`), through the bridge it asks.
 */
export const ownPacks = async (
  packs: ILookPack[],
  refresh: () => Promise<void>,
  tooNew: string[] = [],
) => {
  const store = { listing: [], packs, tooNew };
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: jest.fn(async () => ({ ok: true, store })),
        onLookStoreChanged: jest.fn(),
        // The window menu's Look column also hears the window's zoom size
        // (`windowZoomStep.ts`); these packs never change it.
        on: jest.fn(() => () => undefined),
        getWindowState: jest.fn(async () => ({})),
      },
    },
  });
  await refresh();
};
