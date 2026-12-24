/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { parseLookColour, type TLookColour } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

/**
 * A THEME'S OWN HAND: the numbers, the titles and the places' icons of the
 * window (Ivan, 2026-12-22, of the mockup: "ok la letra y el compacto van
 * así"). Three parts, each the theme's own choice; one it leaves out is the
 * window's.
 *
 * - `numbers`: the readouts and the bands' captions. Their units, and every
 *   other word, keep the window's letter.
 * - `titles`: the panes' titles and an empty page's own. Never a label, a
 *   tab, a key or a price.
 * - `icons`: the places' drawings, by another pen or by the theme's own
 *   strip of them.
 *
 * A pack names one of the faces the app ships and never brings a font: a font
 * is a program the system's text engine runs, and each of these had its
 * licence read at its author's and its digits looked at side by side. A face
 * this app does not have is dropped, and the window writes in its own.
 */

export const HAND_FACES = [
  'vt323',
  'zen-antique',
  'jost',
  'manuscript',
  // The next twelve came with the rest of the themes. A name that is not the
  // letter's own stands for one its author keeps for his own file.
  'wireless',
  'marquee',
  'varsity',
  'bubble',
  'jukebox',
  'oswald',
  'oxanium',
  'chakra-petch',
  'philosopher',
  'libre-caslon',
  'dm-serif',
  'patrick-hand',
  // The lettering of a working drawing.
  'draughtsman',
] as const;
export type THandFace = (typeof HAND_FACES)[number];

/** The places a strip draws, left to right, each in a square cell. */
export const HAND_ICON_PLACES = [
  'community',
  'share',
  'mic',
  'games',
  'eq',
  'dsp',
  'library',
  'karaoke',
  'video',
] as const;
export type THandIconPlace = (typeof HAND_ICON_PLACES)[number];

/** How the pen ends a line and turns a corner. */
export const PEN_NIBS = ['round', 'cut'] as const;
export type TPenNib = (typeof PEN_NIBS)[number];

export const HAND_LIMITS = {
  /** The pen's width on the drawings' own 24 units, where the app's is 1.7. */
  pen: [1, 2.4],
  /** The drawing against the box it has; the box never changes. */
  size: [0.85, 1.25],
  /** How far the second stroke stands from the first, px, either way. */
  echo: [-1.5, 1.5],
} as const;

/** The app's own drawings by another pen: every one of them keeps what it says. */
export interface IHandPen {
  width?: number;
  nib?: TPenNib;
  /** The stroke drawn once more beside itself, in its own ink or in another. */
  echo?: { at: [number, number]; colour?: TLookColour };
}

export type THandIcons = { size?: number } & (
  { pen: IHandPen } | { strip: string }
);

export interface IThemeHand {
  numbers?: THandFace;
  titles?: THandFace;
  icons?: THandIcons;
}

const AT = 'theme.hand';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const within = (
  value: unknown,
  [low, high]: readonly [number, number],
): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high;

/** A number in its bounds; one that is out of them is said, and left out. */
const numberOf = (
  value: unknown,
  range: readonly [number, number],
  at: string,
  refuse: TLookRefuse,
): number | undefined => {
  if (value === undefined || within(value, range)) {
    return value;
  }
  refuse({ at, wrong: 'out-of-range', range });
  return undefined;
};

const faceOf = (
  value: unknown,
  at: string,
  refuse: TLookRefuse,
): THandFace | undefined => {
  const face = HAND_FACES.find((name) => name === value);
  if (value !== undefined && face === undefined) {
    refuse({ at, wrong: 'not-known' });
  }
  return face;
};

const echoOf = (value: unknown, refuse: TLookRefuse): IHandPen['echo'] => {
  if (value === undefined) {
    return undefined;
  }
  const at = `${AT}.icons.pen.echo`;
  if (!isRecord(value) || !Array.isArray(value.at) || value.at.length !== 2) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  const [x, y]: unknown[] = value.at;
  if (!within(x, HAND_LIMITS.echo) || !within(y, HAND_LIMITS.echo)) {
    refuse({ at: `${at}.at`, wrong: 'out-of-range', range: HAND_LIMITS.echo });
    return undefined;
  }
  const colour = parseLookColour(value.colour);
  if (value.colour !== undefined && colour === undefined) {
    refuse({ at: `${at}.colour`, wrong: 'not-a-colour' });
  }
  return { at: [x, y], ...(colour === undefined ? {} : { colour }) };
};

const penOf = (
  value: Record<string, unknown>,
  refuse: TLookRefuse,
): IHandPen | undefined => {
  const at = `${AT}.icons.pen`;
  const width = numberOf(value.width, HAND_LIMITS.pen, `${at}.width`, refuse);
  const nib = PEN_NIBS.find((name) => name === value.nib);
  if (value.nib !== undefined && nib === undefined) {
    refuse({ at: `${at}.nib`, wrong: 'not-a-choice' });
  }
  const echo = echoOf(value.echo, refuse);
  const pen: IHandPen = {
    ...(width === undefined ? {} : { width }),
    ...(nib === undefined ? {} : { nib }),
    ...(echo === undefined ? {} : { echo }),
  };
  return Object.keys(pen).length > 0 ? pen : undefined;
};

const iconsOf = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse,
): THandIcons | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const at = `${AT}.icons`;
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  const size = numberOf(value.size, HAND_LIMITS.size, `${at}.size`, refuse);
  const sized = size === undefined ? {} : { size };
  if (typeof value.strip === 'string') {
    if (pictures[value.strip] !== undefined) {
      return { ...sized, strip: value.strip };
    }
    refuse({ at: `${at}.strip`, wrong: 'no-such-picture' });
    return undefined;
  }
  const pen = isRecord(value.pen) ? penOf(value.pen, refuse) : undefined;
  if (pen === undefined) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  return { ...sized, pen };
};

/** A theme's hand, or none when it brings nothing this app can write with. */
export const parseThemeHand = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): IThemeHand | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at: AT, wrong: 'not-an-object' });
    return undefined;
  }
  const numbers = faceOf(value.numbers, `${AT}.numbers`, refuse);
  const titles = faceOf(value.titles, `${AT}.titles`, refuse);
  const icons = iconsOf(value.icons, pictures, refuse);
  const hand: IThemeHand = {
    ...(numbers === undefined ? {} : { numbers }),
    ...(titles === undefined ? {} : { titles }),
    ...(icons === undefined ? {} : { icons }),
  };
  return Object.keys(hand).length > 0 ? hand : undefined;
};
