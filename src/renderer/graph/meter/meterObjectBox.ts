/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMeterRecipe } from '../../../common/instrumentPack';
import type { IMeterColumn, IMeterObject } from '../../../common/meterObject';
import { artImage } from '../../store/artImages';
import type { IWornInstrument } from '../../store/wornInstruments';

/** What every part of an object meter's drawing is given: the pack and its box. */
export interface IMeterObjectBox {
  worn: IWornInstrument<IMeterRecipe>;
  object: IMeterObject;
  isLight: boolean;
  boxWidth: number;
  boxHeight: number;
  /** Device pixels to a CSS pixel. */
  ratio: number;
  /**
   * How much higher than the pack puts them the channels' letters stand, to
   * make room for a name on two lines (`objectLetterLift`); unset, not at all.
   */
  letterLift?: number;
}

/** Fewer pieces than this and the warnings at -12 and -3 dB share one. */
const LEAST_PIECES = 10;

export const pictureOf = (box: IMeterObjectBox, name: string) =>
  artImage(box.worn.pack, name, box.worn.pictures[name]);

/** Where the reading travels in the box: its top and its height. */
export const travelOf = ({ object, boxHeight }: IMeterObjectBox) => ({
  top: object.top,
  height: Math.max(1, boxHeight - object.top - object.foot),
});

/** How far down the box a fraction of the travel stands. */
export const yAt = (box: IMeterObjectBox, fraction: number) => {
  const travel = travelOf(box);
  return travel.top + (1 - fraction) * travel.height;
};

/**
 * How many pieces stand in the travel: near the pitch they were made for,
 * and always a multiple of five, so a piece ends exactly at -12 dB.
 */
export const pieceCount = (column: IMeterColumn, travel: number) =>
  column.blend === undefined
    ? Math.max(LEAST_PIECES, Math.round(travel / column.pitch / 5) * 5)
    : Math.max(1, Math.round(travel / column.pitch));

/** A piece's picture: a run's variants in turn, the right channel two ahead. */
export const pieceAt = (
  names: readonly string[],
  index: number,
  channel: number,
) => names[(index + channel * 2) % names.length] ?? names[0];
