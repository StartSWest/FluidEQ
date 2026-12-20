/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A song or an album as one name: "Title - Artist" (Ivan, 2026-12-11: "just
 * one normal dash"). It was joined by a long dash, and names kept then - a
 * record's own preset, a conversation's pins - are read as these are.
 */
const JOIN = ' - ';
const LONG_JOIN = ` ${String.fromCharCode(0x2014)} `;

export const recordName = (
  title: string,
  artist: string | undefined,
): string => (artist ? `${title}${JOIN}${artist}` : title);

/** A name joined by a long dash, as it is written now. */
export const asRecordName = (name: string): string =>
  name.split(LONG_JOIN).join(JOIN);

/** The title and the artist apart again; no artist where there is none. */
export const recordNameParts = (
  name: string,
): { title: string; artist: string } => {
  const whole = asRecordName(name);
  const at = whole.lastIndexOf(JOIN);
  return at < 0
    ? { title: whole, artist: '' }
    : { title: whole.slice(0, at), artist: whole.slice(at + JOIN.length) };
};
