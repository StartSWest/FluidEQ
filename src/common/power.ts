/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * FluidEQ's power switch, pressed from outside its window: the on/off key
 * (`engineKey.ts`) and the tray's switch. Main holds the position and makes
 * the change (`main/powerSwitch.ts`); the window is told, and shows it.
 */

/** Main → window: the switch was pressed from outside it. `[isOn]`. */
export const POWER_CHANGED = 'power-changed';

/**
 * The power symbol the desktop card wears: lit in the window's accent when
 * FluidEQ is on, an outline in its quiet ink when off, so the state reads
 * before the words do. A picture in the address, the only kind the card
 * takes.
 */
export const powerPicture = (
  isOn: boolean,
  colours: Partial<Record<'accent' | 'muted' | 'base', string>>,
): string => {
  const accent = colours.accent ?? '#00e5cf';
  const muted = colours.muted ?? '#9aa5b1';
  const ink = colours.base ?? '#03141b';
  const svg = isOn
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${accent}"/><path d="M12 6.5v5.5M16.1 8.6a5.8 5.8 0 1 1-8.2 0" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="none" stroke="${muted}" stroke-width="1.5"/><path d="M12 6.5v5.5M16.1 8.6a5.8 5.8 0 1 1-8.2 0" fill="none" stroke="${muted}" stroke-width="2" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
