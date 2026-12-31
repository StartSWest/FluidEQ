/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TLookPackKind } from '../../common/lookPack';
import placeGraph from '../../../assets/store/dress/place-graph.webp';
import placeKnob from '../../../assets/store/dress/place-knob.webp';
import placeLines from '../../../assets/store/dress/place-lines.webp';
import placeMeter from '../../../assets/store/dress/place-meter.webp';
import placeRack from '../../../assets/store/dress/place-rack.webp';
import placeSlider from '../../../assets/store/dress/place-slider.webp';
import placeWave from '../../../assets/store/dress/place-wave.webp';

/**
 * WHERE EACH PIECE IS WORN (Ivan, 2026-12-26, of a knob and a meter alone on a
 * clear ground: "make it clear what it is and where is dressed ... something
 * that doesn't show the entire app but that is clear").
 *
 * A piece is shown in a part of the window, its own place lit and the rest
 * quieter: one framing for each kind. The pictures that come with the app are
 * cuts of the real window wearing the piece; for every other look the Store's
 * own picture of it is laid in the window without one (`place-*`).
 *
 * Every number is of the window those pictures were taken of.
 */
export type TDressKind = TLookPackKind | 'scene';
export type TPieceKind = Exclude<TDressKind, 'theme'>;

/** Left, top, width, height. */
export type TBox = readonly [number, number, number, number];

export const WORN_WINDOW = { width: 1900, height: 1140 } as const;

/** Part of a look's own picture, and where it goes in the window. */
interface ILaid {
  from: TBox;
  to: TBox;
}

export interface IWornPlace {
  /** What the large view shows, five by three. */
  view: TBox;
  /** What a tile shows, inside the view. */
  tile: TBox;
  /** The window without the piece, cut as `shot` says. */
  ground: string;
  shot: TBox;
  /** The size the parts below are measured in: the Store's own pictures'. */
  size: { width: number; height: number };
  laid: readonly ILaid[];
  /** Laid over the piece: the graph's own curve, nodes and scales. */
  over?: { picture: string; at: TBox };
}

const GRAPH: TBox = [132, 129, 1438, 473];
const GRAPH_PAGE: TBox = [132, 74, 1438, 863];
const LINES = { picture: placeLines, at: GRAPH };

export const WORN_PLACES: Record<TPieceKind, IWornPlace> = {
  // The power button and the dial, which stand side by side in its picture.
  knob: {
    view: [0, 74, 520, 312],
    tile: [0, 96, 196, 228],
    ground: placeKnob,
    shot: [0, 74, 520, 312],
    size: { width: 640, height: 400 },
    laid: [
      { from: [121, 151, 100, 100], to: [35, 100, 62, 62] },
      { from: [326, 92, 207, 207], to: [35, 251, 62, 62] },
    ],
  },
  meter: {
    view: [0, 626, 750, 450],
    tile: [0, 636, 264, 440],
    ground: placeMeter,
    shot: [0, 626, 750, 450],
    size: { width: 320, height: 800 },
    laid: [{ from: [27, 17, 266, 767], to: [7, 726, 118, 341] }],
  },
  wave: {
    view: [600, 0, 700, 420],
    tile: [690, 0, 500, 110],
    ground: placeWave,
    shot: [600, 0, 700, 420],
    size: { width: 1440, height: 360 },
    laid: [{ from: [0, 0, 1440, 360], to: [778, 1, 288, 72] }],
  },
  slider: {
    view: [0, 560, 860, 516],
    tile: [132, 607, 690, 460],
    ground: placeSlider,
    shot: [0, 560, 860, 516],
    size: { width: 640, height: 400 },
    // Under the row of tabs, which says what they are the sliders of.
    laid: [{ from: [0, 0, 640, 400], to: [132, 641, 690, 431] }],
  },
  graph: {
    view: [132, 74, 870, 522],
    tile: [132, 74, 783, 522],
    ground: placeGraph,
    shot: GRAPH_PAGE,
    size: { width: 640, height: 400 },
    // As wide as the view: its foot on the graph's, its empty head cut off.
    laid: [{ from: [0, 52, 640, 348], to: [132, 129, 870, 473] }],
    over: LINES,
  },
  scene: {
    view: GRAPH_PAGE,
    tile: [132, 74, 860, 573],
    ground: placeGraph,
    shot: GRAPH_PAGE,
    size: { width: 1280, height: 720 },
    laid: [{ from: [0, 150, 1280, 421], to: GRAPH }],
    over: LINES,
  },
  rack: {
    view: GRAPH_PAGE,
    tile: [276, 74, 1294, 863],
    ground: placeRack,
    shot: GRAPH_PAGE,
    size: { width: 900, height: 697 },
    laid: [{ from: [0, 0, 900, 697], to: [428, 90, 1094, 847] }],
  },
};

/** A box of the window as a place in another box of it, in its percents. */
export const boxIn = (box: TBox, [left, top, width, height]: TBox) => ({
  left: `${((box[0] - left) / width) * 100}%`,
  top: `${((box[1] - top) / height) * 100}%`,
  width: `${(box[2] / width) * 100}%`,
  height: `${(box[3] / height) * 100}%`,
});
