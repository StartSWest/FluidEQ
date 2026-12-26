/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What came of bringing all the pages a look draws: every one is here, the
 * server hands none out, or some could not come.
 */
export type TLookDrawings = 'whole' | 'none' | 'part';

/** How many of a look's files are on this computer. */
export interface ILookDrawingsStep {
  id: string;
  done: number;
  all: number;
}

/**
 * A page of a theme as a device of its own (`renderer/device/`), as it is
 * read from this computer: a script, and the pictures it draws with.
 */
export interface ILookDevice {
  /** A script that leaves its module in `FluidDevice`. */
  code: string;
  /** By file name, as the script names them after `parts/`. */
  pictures: Readonly<Record<string, ArrayBuffer>>;
  /** The theme's `frame.json` as it was read (`lookFrame.ts`). */
  frame?: unknown;
  /** Its pictures, by the names it gives them. */
  framePictures?: Readonly<Record<string, ArrayBuffer>>;
}
