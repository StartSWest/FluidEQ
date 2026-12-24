/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDevicePlan, TDeviceWindow } from './devicePiece';

/**
 * How a device fills the place it stands in. A DSP page's keeps its own
 * proportions and is shown whole; the ones of the window's frame (the left
 * column, the title bar's wave, the EQ page's sliders) are drawn to the
 * length they are given, and are told it (`IDeviceState.size`).
 */

export interface IDeviceRoom {
  width: number;
  height: number;
}

export interface IDeviceFit {
  /** Whose room it fills: what the page shows of it, or its own box. */
  from: 'page' | 'box';
  win: (room: IDeviceRoom) => TDeviceWindow;
  /** The lengths the piece is asked for, in its own units. */
  size: (room: IDeviceRoom) => Readonly<Record<string, number>>;
  /** How wide the drawing is shown, in CSS pixels. */
  width: (room: IDeviceRoom, plan: IDevicePlan) => number;
}

/** From this much room on, the drawing for a large window is used. */
const LARGE_FROM = 1300;
const NO_SIZE = {};

export const pageFit: IDeviceFit = {
  from: 'page',
  win: ({ width }) => (width >= LARGE_FROM ? 'b' : 'a'),
  size: () => NO_SIZE,
  width: (room, { width, height }) => {
    // Whole in its room, however small the window: a device kept at a least
    // size was a page that scrolled (Ivan, 2026-12-23: "make sure they fit no
    // scroll ... on any zoom").
    return Math.floor(
      width * Math.min(room.width / width, room.height / height),
    );
  },
};

/** The left column is drawn this wide, and as high as it is given. */
const COLUMN_UNITS = 124;
/** From this height on its large hands are used. */
const TALL_FROM = 960;

export const columnFit: IDeviceFit = {
  from: 'box',
  win: ({ width, height }) =>
    (height * COLUMN_UNITS) / width >= TALL_FROM ? 'b' : 'a',
  size: ({ width, height }) => ({
    H: Math.round((height * COLUMN_UNITS) / width),
  }),
  width: ({ width }) => width,
};

/** The wave's two heights, and from where on the higher one is drawn. */
const WAVE_UNITS = { a: 56, b: 74 };

export const waveFit: IDeviceFit = {
  from: 'box',
  win: ({ height }) => (height >= WAVE_UNITS.b ? 'b' : 'a'),
  size: ({ width, height }) => {
    const units = height >= WAVE_UNITS.b ? WAVE_UNITS.b : WAVE_UNITS.a;
    return { W: Math.round((width * units) / height) };
  },
  width: ({ width }) => width,
};

/** The EQ page's sliders: a row of so many bands, scrolled where it is longer. */
export const bankFit = (bands: number): IDeviceFit => ({
  from: 'box',
  win: ({ width }) => (width >= LARGE_FROM ? 'b' : 'a'),
  size: ({ width, height }) => ({
    W: Math.round(width),
    H: Math.round(height),
    bands,
  }),
  width: (_room, plan) => plan.width,
});

/**
 * The same sliders as the amp's faders (`AmpDeviceBands.tsx`): so many bands to
 * a page, the page as wide as the room, and the rest of them past its edge.
 */
export const ampFit = (bands: number, page: number): IDeviceFit => ({
  ...bankFit(bands),
  win: () => 'a',
  size: ({ width, height }) => ({
    W: Math.round(width),
    H: Math.round(height),
    bands,
    page,
  }),
});
