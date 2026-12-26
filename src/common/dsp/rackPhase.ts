/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { engineAtLeast } from '../engineHealth';
import type { IRackTrebleContext } from './rackTreble';

/**
 * The first FluidEQ Engine whose Game mode plays the rack's Equaliser in
 * minimum phase whatever was chosen (`native/system-apo/src/engine.rc`).
 *
 * An older engine keeps the linear phase it was asked for, and its 181 ms, in
 * Game mode too; the EQ after the rack has given its own up since 1.10. The
 * Library player's host is built with the app and always does.
 */
export const ENGINE_GAME_RACK_EQ_SINCE: readonly [number, number] = [1, 40];

/** Whether whatever runs the rack right now plays it in minimum phase while
 * Game mode is on. */
export const gameModePlaysRackMinimum = ({
  engine,
  libraryAudible,
  dllVersion,
}: IRackTrebleContext): boolean =>
  libraryAudible ||
  engine !== 'fluid' ||
  dllVersion === undefined ||
  engineAtLeast(dllVersion, ENGINE_GAME_RACK_EQ_SINCE);
