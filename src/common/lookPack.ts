/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseLookColour, type TLookColour } from './lookPackColour';

/**
 * A LOOK PACK, AS THE STORE SELLS IT (Ivan, 2026-12-11/12: "those will be
 * stored in the server never the sources"). A look that is sold is never in
 * the app: the server sends its signed file to an account that has it, and
 * the app draws it with its own code from what the file says. FluidEQ is
 * GPL, so a look written into the app would be free for good.
 *
 * So a pack is data the app's drawers read, and nothing they run: colours
 * (`lookPackColour.ts`), numbers in bounds, choices from fixed lists, and
 * pictures as WebP or PNG data. No CSS, no markup, no addresses. Whatever
 * the app cannot use is dropped, not refused, so an older app still draws
 * what it knows of a newer pack (`schema` alone may refuse a file, raised
 * only when an older reader would draw it wrong).
 *
 * The server checks the same rules before it signs a pack
 * (`supabase/functions/_shared/lookpack.ts`, premium 0156).
 */

export const LOOK_PACK_FORMAT = 'fluideq-look-pack';
export const LOOK_PACK_SCHEMA = 1;
export const LOOK_PACK_ID = /^[a-z][a-z0-9-]{1,31}$/;
export const LOOK_PACK_KINDS = ['rack', 'theme', 'controls'] as const;
export type TLookPackKind = (typeof LOOK_PACK_KINDS)[number];

const PICTURE_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** WebP or PNG, base64: the only pictures a pack may bring. */
const PICTURE_DATA = /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_PICTURES = 24;
/** One grain tile at 512 px or a set of fittings; far above any of them. */
export const MAX_PICTURE_CHARS = 600_000;
const MAX_LAYERS = 6;
const MAX_STOPS = 6;
const MAX_FITTINGS = 8;
const LANGUAGE = /^[a-z]{2}(-[A-Za-z]{2,4})?$/;
const MAX_NAME = 40;

/** One layer of a plate's skin, top first. */
export type TSkinLayer =
  | { picture: string; width: number; height: number }
  | { gradient: { angle: number; stops: [TLookColour, number][] } }
  | { veil: number };

/** A plate for one window ink: what the card is filled with and written on. */
export interface IPlate {
  base: TLookColour;
  panel: TLookColour;
  inkMuted: TLookColour;
  inkFaint: TLookColour;
  edge: TLookColour;
  skin: TSkinLayer[];
}

/** A picture in a card's margin: a screw at a corner, an ear down a side. */
export interface IFitting {
  picture: string;
  x: 'left' | 'right';
  dx: number;
  /** `stretch` runs the picture the card's whole height. */
  y: 'top' | 'bottom' | 'stretch';
  dy: number;
  width: number;
  height: number;
}

export interface IFrame {
  radius: number;
  /** The card's side margins, where its fittings stand. */
  side: number;
  fittings: IFitting[];
}

/** A skin for every card of dials on the DSP rack. */
export interface IRackRecipe {
  /** For a dark window and for a light one: a plate never turns the window's ink round. */
  dark: IPlate;
  light: IPlate;
  frame?: IFrame;
}

/** A whole window's look: its colours, its rack, its controls. */
export interface IThemeRecipe {
  /** The window's Brightness, 0 (black) to 100 (white), as the slider stores it. */
  shade: number;
  /** The Tint's colour, if the theme sets one. */
  tint?: string;
  /** Which of the app's own handles and knobs it wears, by name. */
  handle?: string;
  knob?: string;
}

export interface ILookPack {
  id: string;
  kind: TLookPackKind;
  version: number;
  names: Record<string, string>;
  pictures: Record<string, string>;
  rack?: IRackRecipe;
  theme?: IThemeRecipe;
}

export type TLookPackRead =
  { ok: true; pack: ILookPack } | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numberIn = (
  value: unknown,
  low: number,
  high: number,
): number | undefined =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high
    ? value
    : undefined;

/** Names in several languages, English among them. */
export const parseLookNames = (
  value: unknown,
): Record<string, string> | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const names: Record<string, string> = {};
  Object.entries(value).forEach(([language, word]) => {
    if (
      LANGUAGE.test(language) &&
      typeof word === 'string' &&
      word.trim() !== '' &&
      word.length <= MAX_NAME
    ) {
      names[language] = word.trim();
    }
  });
  return names.en === undefined ? undefined : names;
};

const parsePictures = (value: unknown): Record<string, string> => {
  const pictures: Record<string, string> = {};
  if (!isRecord(value)) {
    return pictures;
  }
  Object.entries(value)
    .slice(0, MAX_PICTURES)
    .forEach(([id, data]) => {
      if (
        PICTURE_ID.test(id) &&
        typeof data === 'string' &&
        data.length <= MAX_PICTURE_CHARS &&
        PICTURE_DATA.test(data)
      ) {
        pictures[id] = data;
      }
    });
  return pictures;
};

const parseLayer = (
  value: unknown,
  pictures: Record<string, string>,
): TSkinLayer | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  if (typeof value.picture === 'string') {
    const width = numberIn(value.width, 4, 1024);
    const height = numberIn(value.height, 4, 1024);
    return pictures[value.picture] !== undefined &&
      width !== undefined &&
      height !== undefined
      ? { picture: value.picture, width, height }
      : undefined;
  }
  if (isRecord(value.gradient)) {
    const angle = numberIn(value.gradient.angle, 0, 360);
    const raw = value.gradient.stops;
    if (
      angle === undefined ||
      !Array.isArray(raw) ||
      raw.length < 2 ||
      raw.length > MAX_STOPS
    ) {
      return undefined;
    }
    const stops = raw.flatMap((stop: unknown): [TLookColour, number][] => {
      if (!Array.isArray(stop) || stop.length !== 2) {
        return [];
      }
      const colour = parseLookColour(stop[0]);
      const at = numberIn(stop[1], 0, 100);
      return colour === undefined || at === undefined ? [] : [[colour, at]];
    });
    // One unreadable stop refuses the gradient: a skipped stop would move the rest.
    return stops.length === raw.length
      ? { gradient: { angle, stops } }
      : undefined;
  }
  const veil = numberIn(value.veil, 0, 1);
  return veil === undefined ? undefined : { veil };
};

const parsePlate = (
  value: unknown,
  pictures: Record<string, string>,
): IPlate | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const base = parseLookColour(value.base);
  const panel = parseLookColour(value.panel);
  const inkMuted = parseLookColour(value.inkMuted);
  const inkFaint = parseLookColour(value.inkFaint);
  const edge = parseLookColour(value.edge);
  if (
    base === undefined ||
    panel === undefined ||
    inkMuted === undefined ||
    inkFaint === undefined ||
    edge === undefined
  ) {
    return undefined;
  }
  const skin = Array.isArray(value.skin)
    ? value.skin
        .slice(0, MAX_LAYERS)
        .map((layer) => parseLayer(layer, pictures))
        .filter((layer): layer is TSkinLayer => layer !== undefined)
    : [];
  return { base, panel, inkMuted, inkFaint, edge, skin };
};

const parseFitting = (
  value: unknown,
  pictures: Record<string, string>,
): IFitting | undefined => {
  if (
    !isRecord(value) ||
    typeof value.picture !== 'string' ||
    pictures[value.picture] === undefined
  ) {
    return undefined;
  }
  const x = value.x === 'left' || value.x === 'right' ? value.x : undefined;
  const y =
    value.y === 'top' || value.y === 'bottom' || value.y === 'stretch'
      ? value.y
      : undefined;
  const dx = numberIn(value.dx, 0, 40);
  const dy = numberIn(value.dy, 0, 40);
  const width = numberIn(value.width, 1, 64);
  const height = numberIn(value.height, 1, 64);
  if (
    x === undefined ||
    y === undefined ||
    dx === undefined ||
    dy === undefined ||
    width === undefined ||
    height === undefined
  ) {
    return undefined;
  }
  return { picture: value.picture, x, dx, y, dy, width, height };
};

const parseFrame = (
  value: unknown,
  pictures: Record<string, string>,
): IFrame | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const radius = numberIn(value.radius, 0, 12);
  const side = numberIn(value.side, 0, 40);
  if (radius === undefined || side === undefined) {
    return undefined;
  }
  const fittings = Array.isArray(value.fittings)
    ? value.fittings
        .slice(0, MAX_FITTINGS)
        .map((fitting) => parseFitting(fitting, pictures))
        .filter((fitting): fitting is IFitting => fitting !== undefined)
    : [];
  return { radius, side, fittings };
};

const parseRack = (
  value: unknown,
  pictures: Record<string, string>,
): IRackRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const dark = parsePlate(value.dark, pictures);
  const light = parsePlate(value.light, pictures);
  if (dark === undefined || light === undefined) {
    return undefined;
  }
  const frame = parseFrame(value.frame, pictures);
  return frame === undefined ? { dark, light } : { dark, light, frame };
};

const CHOICE = /^[a-z][a-z0-9-]{1,15}$/;

const parseTheme = (value: unknown): IThemeRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const shade = numberIn(value.shade, 0, 100);
  if (shade === undefined) {
    return undefined;
  }
  const theme: IThemeRecipe = { shade };
  const tint = parseLookColour(value.tint);
  if (typeof tint === 'string' && tint.startsWith('#') && tint.length === 7) {
    theme.tint = tint.toLowerCase();
  }
  if (typeof value.handle === 'string' && CHOICE.test(value.handle)) {
    theme.handle = value.handle;
  }
  if (typeof value.knob === 'string' && CHOICE.test(value.knob)) {
    theme.knob = value.knob;
  }
  return theme;
};

/**
 * A pack's file, as the app reads it once its signature has been checked:
 * the pack, or why it cannot be drawn at all. A rack skin needs its rack, a
 * theme its colours; a kind this app does not know is refused, since it
 * would have nothing to draw.
 */
export const readLookPack = (text: string): TLookPackRead => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'json' };
  }
  if (!isRecord(value) || value.format !== LOOK_PACK_FORMAT) {
    return { ok: false, reason: 'format' };
  }
  if (value.schema !== LOOK_PACK_SCHEMA) {
    return { ok: false, reason: 'schema' };
  }
  if (typeof value.id !== 'string' || !LOOK_PACK_ID.test(value.id)) {
    return { ok: false, reason: 'id' };
  }
  const kind = LOOK_PACK_KINDS.find((candidate) => candidate === value.kind);
  if (kind === undefined) {
    return { ok: false, reason: 'kind' };
  }
  const version =
    typeof value.version === 'number' &&
    Number.isInteger(value.version) &&
    value.version > 0
      ? value.version
      : undefined;
  if (version === undefined) {
    return { ok: false, reason: 'version' };
  }
  const names = parseLookNames(value.names);
  if (names === undefined) {
    return { ok: false, reason: 'names' };
  }
  const pictures = parsePictures(value.pictures);
  const pack: ILookPack = { id: value.id, kind, version, names, pictures };
  const rack = parseRack(value.rack, pictures);
  if (rack !== undefined) {
    pack.rack = rack;
  }
  const theme = parseTheme(value.theme);
  if (theme !== undefined) {
    pack.theme = theme;
  }
  if (kind === 'rack' && pack.rack === undefined) {
    return { ok: false, reason: 'rack' };
  }
  if (kind === 'theme' && pack.theme === undefined) {
    return { ok: false, reason: 'theme' };
  }
  // Knob-and-slider packs have no drawer in this app yet: nothing to wear.
  if (kind === 'controls') {
    return { ok: false, reason: 'kind' };
  }
  return { ok: true, pack };
};

/** A pack's name in `locale`, or its English one. */
export const lookPackName = (
  names: Record<string, string>,
  locale: string,
): string => names[locale] ?? names[locale.split('-')[0]] ?? names.en ?? '';
