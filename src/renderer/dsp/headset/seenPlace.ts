/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore, type CSSProperties } from 'react';
import type { IDevicePlace } from '../../device/devicePiece';
import { useDeviceDesk } from '../../device/deviceStage';

/**
 * The two things of this page that are SEEN on a theme's device: the list and
 * the field it is searched by. Every other control is laid over its drawing
 * and shows nothing; six thousand headphones cannot be drawn, so their list
 * is the app's own, in the inks the device gives it with its place.
 */

/** The inks, by the names a design gives them (`design/headset/HANDOVER.md`). */
export interface ISeenLook {
  ink?: string;
  soft?: string;
  bright?: string;
  pickSoft?: string;
  pick?: string;
  bar?: string;
  play?: string;
  line?: string;
  hover?: string;
  font?: string;
}

/** A place that carries how its control is to look, in the drawing's units. */
export interface ISeenPlace extends IDevicePlace {
  look?: ISeenLook;
  /** A list's row. */
  row?: number;
  /** A field's letter. */
  size?: number;
}

const nothing = () => () => {};
const zero = () => 0;

/** Where a seen control stands, and how it looks; again when that changes. */
export const useSeenPlace = (id: string): ISeenPlace | undefined => {
  const desk = useDeviceDesk();
  useSyncExternalStore(desk?.subscribe ?? nothing, desk?.version ?? zero);
  return desk?.placeOf(id);
};

export const seenInks = ({ look = {}, size }: ISeenPlace): CSSProperties =>
  ({
    '--seen-ink': look.ink,
    '--seen-soft': look.soft,
    '--seen-bright': look.bright ?? look.ink,
    '--seen-pick-soft': look.pickSoft ?? look.soft,
    '--seen-pick': look.pick,
    '--seen-bar': look.bar,
    '--seen-play': look.play ?? look.bar,
    '--seen-line': look.line ?? look.soft,
    '--seen-hover': look.hover,
    '--seen-font': look.font,
    '--seen-size': size,
  }) as CSSProperties;
