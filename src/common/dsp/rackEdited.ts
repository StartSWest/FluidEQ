/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from './chainSettings';

/** The empty chain None puts on a rack: an edit of it came from no preset. */
const EMPTY_CHAIN_ID = 'empty';

/**
 * What an edit of the rack leaves of its preset: none is on any more, and the
 * one it started from is kept by name, so the picker can say "Pop (modified)"
 * and put Pop back (Ivan, 2026-12-02: "show the preset name still and
 * (modified) and have a button right there ... to reset it to origin"). It
 * said Custom, and with it forgot which preset there had been to go back to.
 *
 * A second edit keeps the first one's origin: the rack is still that preset,
 * changed further. An edit of None, or of a rack that came from no preset,
 * remembers nothing.
 */
export const editedRack = (
  rack: IDspSettings,
): Pick<IDspSettings, 'presetId' | 'modifiedFrom'> => {
  const origin = rack.presetId !== '' ? rack.presetId : rack.modifiedFrom;
  return origin === undefined || origin === EMPTY_CHAIN_ID
    ? { presetId: '', modifiedFrom: undefined }
    : { presetId: '', modifiedFrom: origin };
};

/**
 * The preset a rack was changed from, or undefined while a preset is on as
 * it was (or nothing was ever on). Only a rack with no preset on is a
 * changed one, so a pick or a save, which name a preset, end it whatever the
 * field still holds.
 */
export const rackModifiedFrom = (rack: IDspSettings): string | undefined =>
  rack.presetId === '' ? rack.modifiedFrom : undefined;
