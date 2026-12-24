/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import isBase64 from './base64';
import type {
  IControlsRecipe,
  ISliderPanel,
  TSliderPanelSide,
} from './controlsPack';
import readControlsRecipe from './controlsPackRead';
import { readLookPages, type ILookPages } from './lookPages';
import { readGraphRecipe, type IGraphRecipe } from './graphPack';
import {
  readMeterRecipe,
  readWaveRecipe,
  type IMeterRecipe,
  type IWaveRecipe,
  type TInstrumentRefusal,
} from './instrumentPack';
import { parseLookColour, type TLookColour } from './lookPackColour';
import { parseThemeFrame, type IThemeFrame } from './lookPackFrame';
import type { IRackLayout } from './lookPackLayout';
import { parseRackLayout } from './lookPackLayoutRead';
import {
  parseOrnaments,
  parsePetAccessory,
  parseSeason,
  type IOrnament,
  type IOrnamentSeason,
  type IPetAccessory,
} from './lookPackOrnaments';
import { parseThemeHand, type IThemeHand } from './lookPackHand';
import { parsePlayerPieces, type TPlayerPieces } from './lookPackPlayer';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import { parseThemeSheet, type IThemeSheet } from './lookPackSheet';
import {
  parseStagePlate,
  parseStageShape,
  type IStagePlate,
  type IStageShape,
} from './lookPackStage';
import {
  MAX_SURFACE_STRENGTH,
  parseHex,
  parseThemeWords,
  sayUnmeasured,
  strengthWithin,
  type IMaterialWords,
  type IWordGround,
  type TThemeWords,
} from './lookPackWords';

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
 * A pack this app is too old for (a higher `schema`, or a kind it does not
 * know) is answered `too-new` with its id: the signed file is kept, the
 * window wears the plain look in its place, and Yours says a newer FluidEQ
 * draws it. Every look Ivan publishes after 2.7 draws in 2.7 unless it needs
 * a part 2.7 cannot draw; then it says so, and never draws wrong.
 *
 * The server checks the same rules before it signs a pack
 * (`supabase/functions/_shared/lookpack.ts`, premium 0156).
 */

export const LOOK_PACK_FORMAT = 'fluideq-look-pack';
export const LOOK_PACK_SCHEMA = 1;
export const LOOK_PACK_ID = /^[a-z][a-z0-9-]{1,31}$/;
export const LOOK_PACK_KINDS = [
  'rack',
  'theme',
  'knob',
  'slider',
  'graph',
  'wave',
  'meter',
] as const;
export type TLookPackKind = (typeof LOOK_PACK_KINDS)[number];

const PICTURE_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** WebP or PNG, base64: the only pictures a pack may bring. */
const PICTURE_HEAD = /^data:image\/(?:webp|png);base64,/;
/**
 * The base64 after the head is read a character at a time (`base64.ts`):
 * a pattern over the whole picture keeps a backtracking entry per character,
 * which a long one runs out of stack with, and the server holds its copy of
 * this file to the same rule.
 */
const isPictureData = (data: string): boolean => {
  const head = PICTURE_HEAD.exec(data);
  return head !== null && isBase64(data.slice(head[0].length));
};
// A whole theme brings a skin, textures, a knob with its power key, a slider,
// a meter and a wave: Card table came to 63, and the 65th was dropped without
// a word. The file's size, capped by the server, is what really bounds them.
// An app that predates this takes the first 64 as the file lists them.
const MAX_PICTURES = 128;
/** One grain tile at 512 px or a set of fittings; far above any of them. */
export const MAX_PICTURE_CHARS = 600_000;
const MAX_LAYERS = 6;
const MAX_STOPS = 6;
const MAX_FITTINGS = 8;
const LANGUAGE = /^[a-z]{2}(-[A-Za-z]{2,4})?$/;
const MAX_NAME = 40;

/** How a picture layer repeats over the card. */
export const LAYER_REPEATS = [
  'repeat',
  'no-repeat',
  'repeat-x',
  'repeat-y',
] as const;
export type TLayerRepeat = (typeof LAYER_REPEATS)[number];

/** One layer of a plate's skin, top first. */
export type TSkinLayer =
  | {
      picture: string;
      width: number;
      height: number;
      /** Tiled from the card's corner unless the pack says otherwise. */
      repeat?: TLayerRepeat;
      /** Where its first tile sits, in percent of the card: [x, y]. */
      at?: [number, number];
    }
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
  /** What it makes of a stage's whole card (`lookPackStage.ts`). */
  stage?: IStagePlate;
}

/** A picture on a card's edge: a screw at a corner, an ear down a side, a badge. */
export interface IFitting {
  picture: string;
  /** `center` sits it across the middle, where `dx` is not used. */
  x: 'left' | 'right' | 'center';
  dx: number;
  /** `stretch` runs the picture the card's whole height; `center` sits it halfway down. */
  y: 'top' | 'bottom' | 'center' | 'stretch';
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
  /** The stage card's shape (`lookPackStage.ts`). */
  stage?: IStageShape;
  /** How a stage's parts stand on its card (`lookPackLayout.ts`). */
  layout?: IRackLayout;
}

/** How a surface layer mixes with what is under it, from CSS's own list. */
export const SURFACE_BLENDS = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'soft-light',
  'color',
  'luminosity',
] as const;
export type TSurfaceBlend = (typeof SURFACE_BLENDS)[number];

/** A round gradient: its centre in percent of the box, and its stops outwards. */
export interface IRadialLayer {
  radial: { at: [number, number]; stops: [TLookColour, number][] };
}

/**
 * How a picture takes its surface's size instead of its own: filling it,
 * cropped (`cover`), as wide as it is, or as high. `at` says which point of
 * it stays.
 */
export const LAYER_FITS = ['cover', 'width', 'height'] as const;
export type TLayerFit = (typeof LAYER_FITS)[number];

/** One layer of a window surface, top first. */
export type TSurfaceLayer = (
  | {
      picture: string;
      width: number;
      height: number;
      fit?: TLayerFit;
      repeat?: TLayerRepeat;
      /** Where its first tile sits, in percent of the surface: [x, y]. */
      at?: [number, number];
    }
  | { gradient: { angle: number; stops: [TLookColour, number][] } }
  | IRadialLayer
) & { blend?: TSurfaceBlend };

const MAX_SURFACE_LAYERS = 4;

export interface ISurface {
  /** How much of the layers shows, 0 to 1 (`strengthWithin`). */
  strength: number;
  layers: TSurfaceLayer[];
  /** The colour in its material the words on it read worst on (`lookPackWords.ts`). */
  hardest?: string;
  /**
   * What lies under its layers is the window's own ground, in its place, and
   * not the surface's colour: one picture runs behind the whole window. The
   * surface draws the ground again, so it stays opaque to what slides under
   * it.
   */
  through?: true;
}

/** The window's surfaces a theme paints; one it leaves out keeps its own. */
export const SURFACE_NAMES = ['ground', 'panes', 'cards', 'bars'] as const;
export type TSurfaceName = (typeof SURFACE_NAMES)[number];

/**
 * The compact player's surfaces a theme paints (Ivan, 2026-12-13: "each look
 * need to come with the amp version too"): its floor (the strip it is
 * dragged by, the ground under the picture and the foot) and its panes (the
 * transport, the sound and the queue). Read and capped as the window's are;
 * the amp keeps its glass in the Backdrop, where the picture is the point.
 */
export const AMP_SURFACE_NAMES = ['floor', 'panes'] as const;
export type TAmpSurfaceName = (typeof AMP_SURFACE_NAMES)[number];

/**
 * The window's two side columns, the sound strip on the left and the EQ's
 * own pane on the right (Ivan, 2026-12-14: "some themes can set the left
 * pane bg", "the right pane bg so they don't sit on the texture"): a theme
 * whose ground texture fights their words and controls stands them off it.
 */
export const SIDE_NAMES = ['left', 'right'] as const;
export type TSideName = (typeof SIDE_NAMES)[number];

/**
 * A side column's own surface, laid over the window's colour and not its
 * texture (read and capped as the theme's surfaces are, so its words keep
 * their contrast), and the line where it meets the page.
 */
export interface ISideSurface extends ISurface {
  edge?: TLookColour;
}

/** The sides of Brightness a theme can keep to; `both` is the field left out. */
export const THEME_BRIGHTNESS = ['dark', 'light'] as const;
export type TThemeBrightness = (typeof THEME_BRIGHTNESS)[number];

/** A whole window's look: its colours, its rack, its controls. */
export interface IThemeRecipe {
  /** The window's Brightness, 0 (black) to 100 (white), as the slider stores it. */
  shade: number;
  /**
   * The side of Brightness the theme is made for, which the member cannot
   * leave while it is worn (Ivan, 2026-12-16, Arcade at 100%, the window
   * washed light: "some themes shall not allow set light and some dark",
   * "each theme will decide if it allows it and the app needs to enforce
   * that"): a dark window only, a light one only, or, left out, both. An
   * app that predates it reads the whole slider, as before.
   */
  brightness?: TThemeBrightness;
  /** The Tint's colour, if the theme sets one. */
  tint?: string;
  /**
   * The Tint's second colour, where its gradients run to: the graph's
   * curves, the faders, the meters, the wave (Ivan, 2026-12-16: "themes are
   * not setting the sec color"). Left out, the window keeps its own; an app
   * that predates it reads the first alone, as before.
   */
  tintSecond?: string;
  /**
   * What the window's own surfaces are made of under it: its panes, its
   * cards, its fields and its menus take this colour's hue and as much of its
   * colour as a pane can carry, each at its own lightness. Without it they
   * follow the window, which knows only the Tint (`pickedWindow.ts`): a light
   * window's are neutral grey, so cork and handmade paper had bare grey panes;
   * a dark one's lean to the accent, so grey concrete stood between brown
   * panes, and blue denim too, because their buttons are orange (Ivan,
   * 2026-12-22: "find issues and inconsistencies"). Left out, or in an app
   * that predates it, they stay as the window makes them.
   */
  paper?: string;
  /** The window's three inks as the theme writes them, for each side it brings. */
  words?: TThemeWords;
  /** Which of the app's own handles and knobs it wears, by name. */
  handle?: string;
  knob?: string;
  /** Textures and gradients on the window's own surfaces, still, under its text. */
  surfaces?: Partial<Record<TSurfaceName, ISurface>>;
  /** The same on the compact player's own surfaces. */
  amp?: Partial<Record<TAmpSurfaceName, ISurface>>;
  /** The side columns' own surfaces; one left out stands on the ground as always. */
  sides?: Partial<Record<TSideName, ISideSurface>>;
  /**
   * The window's frame: its title bar, its transport bar, the open tab's
   * mark, the name, the panes' rim (`lookPackFrame.ts`). Each part is the
   * theme's own choice; one it leaves out is the window's.
   */
  frame?: IThemeFrame;
  /** One material under the whole window, and its controls' line (`lookPackSheet.ts`). */
  sheet?: IThemeSheet;
  /** Its numbers, its titles and its places' icons (`lookPackHand.ts`). */
  hand?: IThemeHand;
  /** What stands on the compact player and under it (`lookPackPlayer.ts`). */
  player?: TPlayerPieces;
  /** Lights, snow, a star: on the window's edges and its dialogs' (`lookPackOrnaments.ts`). */
  ornaments?: IOrnament[];
  /** What the pet wears while the theme is worn. */
  pet?: { accessory: IPetAccessory };
  /** The days of the year both are worn; all of it when absent. */
  season?: IOrnamentSeason;
}

export interface ILookPack {
  id: string;
  kind: TLookPackKind;
  version: number;
  names: Record<string, string>;
  pictures: Record<string, string>;
  rack?: IRackRecipe;
  theme?: IThemeRecipe;
  /** A knob, a slider handle, or both, and the knob's power key (`controlsPack.ts`). */
  controls?: IControlsRecipe;
  /**
   * A graph style: one of the graph's forms worn as a look (`graphPack.ts`),
   * a graph pack's whole recipe or the look a theme brings with it.
   */
  graph?: IGraphRecipe;
  /** The title bar's wave: one of its forms in the pack's inks (`instrumentPack.ts`). */
  wave?: IWaveRecipe;
  /** The side bar's output meter, the same way. */
  meter?: IMeterRecipe;
  /** The pages the theme draws whole, by their files' hashes (`lookPages.ts`). */
  devices?: ILookPages;
}

export type TLookPackRead =
  | { ok: true; pack: ILookPack }
  /** `too-new` carries the pack's id: its file is kept for a newer FluidEQ. */
  | { ok: false; reason: 'too-new'; id: string }
  | { ok: false; reason: string };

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

/** A pack's pictures by name: only data the app may draw, whoever hands it over. */
export const parsePictures = (
  value: unknown,
  refuse: TLookRefuse = refuseSilently,
): Record<string, string> => {
  // With nothing in it but what is put there: `constructor`, asked of an
  // ordinary object, is a picture the pack never brought.
  const pictures = Object.create(null) as Record<string, string>;
  if (!isRecord(value)) {
    return pictures;
  }
  if (Object.keys(value).length > MAX_PICTURES) {
    refuse({
      at: 'pictures',
      wrong: 'too-many-pictures',
      read: MAX_PICTURES,
    });
  }
  Object.entries(value)
    .slice(0, MAX_PICTURES)
    .forEach(([id, data]) => {
      if (
        PICTURE_ID.test(id) &&
        typeof data === 'string' &&
        data.length <= MAX_PICTURE_CHARS &&
        isPictureData(data)
      ) {
        pictures[id] = data;
        return;
      }
      refuse(
        typeof data === 'string' && data.length > MAX_PICTURE_CHARS
          ? {
              at: `pictures.${id}`,
              wrong: 'out-of-range',
              range: [1, MAX_PICTURE_CHARS],
            }
          : { at: `pictures.${id}`, wrong: 'incomplete' },
      );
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
    if (
      pictures[value.picture] === undefined ||
      width === undefined ||
      height === undefined
    ) {
      return undefined;
    }
    const layer: TSkinLayer = { picture: value.picture, width, height };
    const repeat = LAYER_REPEATS.find((option) => option === value.repeat);
    if (repeat !== undefined) {
      layer.repeat = repeat;
    }
    if (Array.isArray(value.at) && value.at.length === 2) {
      const x = numberIn(value.at[0], 0, 100);
      const y = numberIn(value.at[1], 0, 100);
      if (x !== undefined && y !== undefined) {
        layer.at = [x, y];
      }
    }
    return layer;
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

const parseStops = (raw: unknown): [TLookColour, number][] | undefined => {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > MAX_STOPS) {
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
  return stops.length === raw.length ? stops : undefined;
};

const placeOf = (value: unknown): [number, number] | undefined => {
  if (!Array.isArray(value) || value.length !== 2) {
    return undefined;
  }
  const x = numberIn(value[0], 0, 100);
  const y = numberIn(value[1], 0, 100);
  return x === undefined || y === undefined ? undefined : [x, y];
};

const parseRadial = (value: unknown): IRadialLayer | undefined => {
  if (!isRecord(value) || !isRecord(value.radial)) {
    return undefined;
  }
  const at = placeOf(value.radial.at);
  const stops = parseStops(value.radial.stops);
  return at === undefined || stops === undefined
    ? undefined
    : { radial: { at, stops } };
};

const parseSurfaceLayer = (
  value: unknown,
  pictures: Record<string, string>,
): TSurfaceLayer | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const blend = SURFACE_BLENDS.find((option) => option === value.blend);
  const withBlend = (layer: TSurfaceLayer): TSurfaceLayer =>
    blend === undefined ? layer : { ...layer, blend };
  if (typeof value.picture === 'string') {
    const width = numberIn(value.width, 4, 2048);
    const height = numberIn(value.height, 4, 2048);
    if (
      pictures[value.picture] === undefined ||
      width === undefined ||
      height === undefined
    ) {
      return undefined;
    }
    const layer: TSurfaceLayer = { picture: value.picture, width, height };
    const repeat = LAYER_REPEATS.find((option) => option === value.repeat);
    if (repeat !== undefined) {
      layer.repeat = repeat;
    }
    const at = placeOf(value.at);
    if (at !== undefined) {
      layer.at = at;
    }
    const fit = LAYER_FITS.find((option) => option === value.fit);
    if (fit !== undefined) {
      layer.fit = fit;
    }
    return withBlend(layer);
  }
  if (isRecord(value.gradient)) {
    const angle = numberIn(value.gradient.angle, 0, 360);
    const stops = parseStops(value.gradient.stops);
    return angle === undefined || stops === undefined
      ? undefined
      : withBlend({ gradient: { angle, stops } });
  }
  const radial = parseRadial(value);
  return radial === undefined ? undefined : withBlend(radial);
};

/** Says what of a layer was not taken: all of it, or a choice this app does not know. */
const refuseLayer = (
  value: unknown,
  read: TSurfaceLayer | undefined,
  pictures: Record<string, string>,
  at: string,
  refuse: TLookRefuse,
) => {
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return;
  }
  if (read === undefined) {
    const isMissing =
      typeof value.picture === 'string' &&
      pictures[value.picture] === undefined;
    refuse(
      isMissing
        ? { at: `${at}.picture`, wrong: 'no-such-picture' }
        : { at, wrong: 'incomplete' },
    );
    return;
  }
  const choices = 'picture' in read ? ['blend', 'fit', 'repeat'] : ['blend'];
  const taken: Record<string, unknown> = { ...read };
  choices
    .filter((name) => value[name] !== undefined && taken[name] === undefined)
    .forEach((name) => refuse({ at: `${at}.${name}`, wrong: 'not-a-choice' }));
};

/** What a theme's surface is read with: where it stands in the file, and the words on it. */
interface ISurfacePlace {
  at: string;
  on: IMaterialWords;
  refuse: TLookRefuse;
  /** Whether the window's ground lies under it, and not the player's or nothing. */
  isOverGround: boolean;
}

const parseSurface = (
  value: unknown,
  pictures: Record<string, string>,
  strengthOf: (asked: number, hardest: string | undefined) => number,
  mayLetThrough = false,
  { at, refuse }: Pick<ISurfacePlace, 'at' | 'refuse'> = {
    at: '',
    refuse: refuseSilently,
  },
): ISurface | undefined => {
  if (!isRecord(value)) {
    if (value !== undefined) {
      refuse({ at, wrong: 'not-an-object' });
    }
    return undefined;
  }
  const isThrough = mayLetThrough && value.through === true;
  // One that lets the ground through may have nothing of its own over it.
  const given = value.layers ?? (isThrough ? [] : undefined);
  if (!Array.isArray(given)) {
    refuse({ at: `${at}.layers`, wrong: 'incomplete' });
    return undefined;
  }
  const asked = numberIn(value.strength, 0, 1);
  if (asked === undefined) {
    refuse({ at: `${at}.strength`, wrong: 'out-of-range', range: [0, 1] });
  }
  if (given.length > MAX_SURFACE_LAYERS) {
    refuse({
      at: `${at}.layers`,
      wrong: 'too-many-layers',
      read: MAX_SURFACE_LAYERS,
    });
  }
  const layers = given
    .slice(0, MAX_SURFACE_LAYERS)
    .map((layer, index) => {
      const read = parseSurfaceLayer(layer, pictures);
      refuseLayer(layer, read, pictures, `${at}.layers.${index}`, refuse);
      return read;
    })
    .filter((layer): layer is TSurfaceLayer => layer !== undefined);
  if (asked === undefined || (layers.length === 0 && !isThrough)) {
    return undefined;
  }
  const hardest = parseHex(value.hardest);
  return {
    strength: strengthOf(asked, hardest),
    layers,
    ...(hardest === undefined ? {} : { hardest }),
    ...(isThrough ? { through: true } : {}),
  };
};

/** A device's own face, drawn whole: the pack brings the inks printed on it. */
const whole = (asked: number) => asked;
/** A surface under the window's words that cannot say what they stand on. */
const heldBack = (asked: number) => Math.min(asked, MAX_SURFACE_STRENGTH);

/** One of a theme's surfaces, with as much of its material as its words allow. */
const parseThemeSurface = (
  value: unknown,
  pictures: Record<string, string>,
  { at, on, refuse, isOverGround }: ISurfacePlace,
): ISurface | undefined => {
  if (
    isRecord(value) &&
    value.hardest !== undefined &&
    !parseHex(value.hardest)
  ) {
    refuse({ at: `${at}.hardest`, wrong: 'not-a-colour' });
  }
  if (isRecord(value) && value.through !== undefined && !isOverGround) {
    refuse({ at: `${at}.through`, wrong: 'not-known' });
  }
  return parseSurface(
    value,
    pictures,
    (asked, hardest) =>
      strengthWithin(asked, hardest, on, `${at}.strength`, refuse),
    isOverGround,
    { at, refuse },
  );
};

/** The surfaces of one set that lay material of their own, before any is read. */
const groundsIn = (
  value: unknown,
  names: readonly string[],
  at: string,
): IWordGround[] =>
  names.flatMap((name) => {
    const surface = isRecord(value) ? value[name] : undefined;
    return isRecord(surface) &&
      Array.isArray(surface.layers) &&
      surface.layers.length > 0 &&
      (numberIn(surface.strength, 0, 1) ?? 0) > 0
      ? [{ at: `${at}.${name}`, hardest: parseHex(surface.hardest) }]
      : [];
  });

/** A side of a slider's panel with the face the pack gives it, if it can be drawn. */
const sideWithFace = (
  side: TSliderPanelSide | undefined,
  value: unknown,
  pictures: Record<string, string>,
): TSliderPanelSide | undefined => {
  const face = isRecord(value)
    ? parseSurface(value.face, pictures, whole)
    : undefined;
  return face ? { ...side, face } : side;
};

/**
 * A slider's pane, read here with the rest of the pack's surfaces: the
 * controls' own reader knows pictures and numbers, and a surface is the
 * window's. One it cannot draw is dropped and the slider kept.
 */
const withSliderPane = (
  recipe: IControlsRecipe,
  value: unknown,
  pictures: Record<string, string>,
): IControlsRecipe => {
  const slider =
    isRecord(value) && isRecord(value.slider) ? value.slider : undefined;
  if (!recipe.slider || !slider) {
    return recipe;
  }
  const pane = parseSurface(slider.pane, pictures, heldBack);
  // The panel's faces, its own and each side's, are the device's own, drawn
  // whole: the pack brings the inks its words are printed in
  // (`ISliderPanel`), so no veil is kept.
  const given = isRecord(slider.panel) ? slider.panel : {};
  const read = recipe.slider.panel;
  const face = parseSurface(given.face, pictures, whole);
  const dark = sideWithFace(read?.dark, given.dark, pictures);
  const light = sideWithFace(read?.light, given.light, pictures);
  const all: ISliderPanel = {
    ...read,
    ...(face ? { face } : {}),
    ...(dark ? { dark } : {}),
    ...(light ? { light } : {}),
  };
  const panel = Object.keys(all).length > 0 ? all : undefined;
  return {
    ...recipe,
    slider: {
      ...recipe.slider,
      ...(pane ? { pane } : {}),
      ...(panel ? { panel } : {}),
    },
  };
};

const parseSurfaces = <TName extends string>(
  value: unknown,
  names: readonly TName[],
  pictures: Record<string, string>,
  place: ISurfacePlace,
): Partial<Record<TName, ISurface>> | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  Object.keys(value)
    .filter((name) => !names.some((known) => known === name))
    .forEach((name) =>
      place.refuse({ at: `${place.at}.${name}`, wrong: 'not-known' }),
    );
  const surfaces: Partial<Record<TName, ISurface>> = {};
  names.forEach((name) => {
    const surface = parseThemeSurface(value[name], pictures, {
      ...place,
      at: `${place.at}.${name}`,
      isOverGround: place.isOverGround && name !== 'ground',
    });
    if (surface !== undefined) {
      surfaces[name] = surface;
    }
  });
  return Object.keys(surfaces).length > 0 ? surfaces : undefined;
};

/** Each side's surface on its own, with its edge when the pack gives one it can read. */
const parseSides = (
  value: unknown,
  pictures: Record<string, string>,
  place: ISurfacePlace,
): Partial<Record<TSideName, ISideSurface>> | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const sides: Partial<Record<TSideName, ISideSurface>> = {};
  SIDE_NAMES.forEach((name) => {
    const raw = value[name];
    const surface = parseThemeSurface(raw, pictures, {
      ...place,
      at: `${place.at}.${name}`,
    });
    if (surface === undefined) {
      return;
    }
    const edge = isRecord(raw) ? parseLookColour(raw.edge) : undefined;
    sides[name] = edge === undefined ? surface : { ...surface, edge };
  });
  return Object.keys(sides).length > 0 ? sides : undefined;
};

const parsePlate = (
  value: unknown,
  pictures: Record<string, string>,
  place: { at: string; refuse: TLookRefuse },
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
  const stage = parseStagePlate(
    value.stage,
    (raw) => parseLayer(raw, pictures) ?? parseRadial(raw),
    { ...place, at: `${place.at}.stage` },
  );
  return {
    base,
    panel,
    inkMuted,
    inkFaint,
    edge,
    skin,
    ...(stage === undefined ? {} : { stage }),
  };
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
  const x =
    value.x === 'left' || value.x === 'right' || value.x === 'center'
      ? value.x
      : undefined;
  const y =
    value.y === 'top' ||
    value.y === 'bottom' ||
    value.y === 'center' ||
    value.y === 'stretch'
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
  refuse: TLookRefuse,
): IRackRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const dark = parsePlate(value.dark, pictures, { at: 'rack.dark', refuse });
  const light = parsePlate(value.light, pictures, { at: 'rack.light', refuse });
  if (dark === undefined || light === undefined) {
    return undefined;
  }
  const frame = parseFrame(value.frame, pictures);
  const stage = parseStageShape(value.stage);
  const layout = parseRackLayout(value.layout, pictures, refuse);
  return {
    dark,
    light,
    ...(frame === undefined ? {} : { frame }),
    ...(stage === undefined ? {} : { stage }),
    ...(layout === undefined ? {} : { layout }),
  };
};

const CHOICE = /^[a-z][a-z0-9-]{1,15}$/;

const parseTheme = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse,
): IThemeRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const shade = numberIn(value.shade, 0, 100);
  if (shade === undefined) {
    return undefined;
  }
  const theme: IThemeRecipe = { shade };
  // `both`, a side this app does not know, or none: the whole slider.
  const side = THEME_BRIGHTNESS.find((name) => name === value.brightness);
  if (side !== undefined) {
    theme.brightness = side;
  }
  const tint = parseLookColour(value.tint);
  if (typeof tint === 'string' && tint.startsWith('#') && tint.length === 7) {
    theme.tint = tint.toLowerCase();
  }
  const tintSecond = parseLookColour(value.tintSecond);
  if (
    typeof tintSecond === 'string' &&
    tintSecond.startsWith('#') &&
    tintSecond.length === 7
  ) {
    theme.tintSecond = tintSecond.toLowerCase();
  }
  const paper = parseLookColour(value.paper);
  if (
    typeof paper === 'string' &&
    paper.startsWith('#') &&
    paper.length === 7
  ) {
    theme.paper = paper.toLowerCase();
  }
  if (typeof value.handle === 'string' && CHOICE.test(value.handle)) {
    theme.handle = value.handle;
  }
  if (typeof value.knob === 'string' && CHOICE.test(value.knob)) {
    theme.knob = value.knob;
  }
  // Worn in both windows, its material has to be read on in both.
  const wornIn = side === undefined ? THEME_BRIGHTNESS : [side];
  const words = parseThemeWords(value.words, refuse);
  sayUnmeasured(
    words,
    wornIn,
    [
      ...groundsIn(value.surfaces, SURFACE_NAMES, 'theme.surfaces'),
      ...groundsIn(value.amp, AMP_SURFACE_NAMES, 'theme.amp'),
      ...groundsIn(value.sides, SIDE_NAMES, 'theme.sides'),
    ],
    refuse,
  );
  if (words !== undefined) {
    theme.words = words;
  }
  const place = (at: string): ISurfacePlace => ({
    at,
    isOverGround: at !== 'theme.amp',
    on: { sides: wornIn, words },
    refuse,
  });
  const surfaces = parseSurfaces(
    value.surfaces,
    SURFACE_NAMES,
    pictures,
    place('theme.surfaces'),
  );
  if (surfaces !== undefined) {
    theme.surfaces = surfaces;
  }
  const amp = parseSurfaces(
    value.amp,
    AMP_SURFACE_NAMES,
    pictures,
    place('theme.amp'),
  );
  if (amp !== undefined) {
    theme.amp = amp;
  }
  const sides = parseSides(value.sides, pictures, place('theme.sides'));
  if (sides !== undefined) {
    theme.sides = sides;
  }
  const frame = parseThemeFrame(
    value.frame,
    pictures,
    (raw) => parseSurfaceLayer(raw, pictures),
    refuse,
  );
  if (frame !== undefined) {
    theme.frame = frame;
  }
  const sheet = parseThemeSheet(value.sheet, pictures, refuse);
  if (sheet !== undefined) {
    theme.sheet = sheet;
  }
  const hand = parseThemeHand(value.hand, pictures, refuse);
  if (hand !== undefined) {
    theme.hand = hand;
  }
  const player = parsePlayerPieces(value.player, pictures, refuse);
  if (player !== undefined) {
    theme.player = player;
  }
  const season = parseSeason(value.season);
  // A season that cannot be read is not all year: what it dates stays off.
  if (value.season !== undefined && season === undefined) {
    return theme;
  }
  const ornaments = parseOrnaments(value.ornaments, pictures);
  if (ornaments !== undefined) {
    theme.ornaments = ornaments;
  }
  const accessory = parsePetAccessory(value.pet, pictures);
  if (accessory !== undefined) {
    theme.pet = { accessory };
  }
  if (season !== undefined && (theme.ornaments || theme.pet)) {
    theme.season = season;
  }
  return theme;
};

/** Why a wave or meter pack cannot be drawn: too new for this app, or broken. */
const instrumentRefusal = (
  reason: TInstrumentRefusal,
  kind: 'wave' | 'meter',
  id: string,
): TLookPackRead =>
  reason === 'schema'
    ? { ok: false, reason: 'too-new', id }
    : { ok: false, reason: reason === 'inks' ? kind : reason };

/**
 * A pack's file, as the app reads it once its signature has been checked:
 * the pack, or why it cannot be drawn at all. A rack skin needs its rack, a
 * theme its colours. A higher schema or a kind this app does not know is
 * `too-new`, with the pack's id, so the file is kept for a newer FluidEQ.
 */
export const readLookPack = (
  text: string,
  refuse: TLookRefuse = refuseSilently,
): TLookPackRead => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'json' };
  }
  if (!isRecord(value) || value.format !== LOOK_PACK_FORMAT) {
    return { ok: false, reason: 'format' };
  }
  if (typeof value.id !== 'string' || !LOOK_PACK_ID.test(value.id)) {
    return { ok: false, reason: 'id' };
  }
  const { id } = value;
  const { schema } = value;
  if (
    typeof schema === 'number' &&
    Number.isInteger(schema) &&
    schema > LOOK_PACK_SCHEMA
  ) {
    return { ok: false, reason: 'too-new', id };
  }
  if (schema !== LOOK_PACK_SCHEMA) {
    return { ok: false, reason: 'schema' };
  }
  const kind = LOOK_PACK_KINDS.find((candidate) => candidate === value.kind);
  if (kind === undefined) {
    // A kind of look added after this app: a newer FluidEQ draws it.
    return typeof value.kind === 'string' && LOOK_PACK_ID.test(value.kind)
      ? { ok: false, reason: 'too-new', id }
      : { ok: false, reason: 'kind' };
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
  const pictures = parsePictures(value.pictures, refuse);
  const pack: ILookPack = { id, kind, version, names, pictures };
  const rack = parseRack(value.rack, pictures, refuse);
  if (rack !== undefined) {
    pack.rack = rack;
  }
  const theme = parseTheme(value.theme, pictures, refuse);
  if (theme !== undefined) {
    pack.theme = theme;
  }
  const devices = readLookPages(value.devices);
  if (devices !== undefined) {
    pack.devices = devices;
  }
  if (kind === 'rack' && pack.rack === undefined) {
    return { ok: false, reason: 'rack' };
  }
  if (kind === 'theme' && pack.theme === undefined) {
    return { ok: false, reason: 'theme' };
  }
  if (kind === 'knob' || kind === 'slider') {
    // A knob (with the power key it brings) or a slider's handle, each on
    // its own shelf of the Store, both in the one recipe (`controlsPack.ts`).
    // Its own schema, so a newer knob is too new without every other look
    // being: kept, as any look this app is too old for, and never drawn wrong.
    const controls = readControlsRecipe(value.controls, pictures, refuse);
    if (!controls.ok) {
      return controls.reason === 'schema'
        ? { ok: false, reason: 'too-new', id }
        : { ok: false, reason: controls.reason };
    }
    // A knob with no knob left to draw is not a knob, nor a slider without its handle.
    if (controls.recipe[kind] === undefined) {
      return { ok: false, reason: 'controls' };
    }
    pack.controls = withSliderPane(controls.recipe, value.controls, pictures);
  }
  if (kind === 'graph') {
    // A graph style, read as the server reads it (`graphPack.ts`); its own
    // schema, so a newer recipe is too new without every other look being.
    const graph = readGraphRecipe(value.graph, pictures);
    if (!graph.ok) {
      return graph.reason === 'schema'
        ? { ok: false, reason: 'too-new', id }
        : { ok: false, reason: graph.reason };
    }
    pack.graph = graph.recipe;
  }
  // The top wave or the output meter, each its own shelf of the Store
  // (`instrumentPack.ts`); its own schema, so a newer recipe or a form drawn
  // after this app is too new without every other look being.
  if (kind === 'wave') {
    const wave = readWaveRecipe(value.wave, pictures);
    if (!wave.ok) {
      return instrumentRefusal(wave.reason, kind, id);
    }
    pack.wave = wave.recipe;
  }
  if (kind === 'meter') {
    const meter = readMeterRecipe(value.meter, pictures);
    if (!meter.ok) {
      return instrumentRefusal(meter.reason, kind, id);
    }
    pack.meter = meter.recipe;
  }
  if (kind === 'theme' && value.controls !== undefined) {
    // A theme may bring its own knob and slider, in the knob and slider
    // packs' own recipe (Ivan, 2026-12-12: a theme is the whole look). A
    // recipe this app cannot read, or too new for it, is dropped and the
    // theme still wears its colours: the app's own controls stay.
    const controls = readControlsRecipe(value.controls, pictures, refuse);
    if (
      controls.ok &&
      (controls.recipe.knob !== undefined ||
        controls.recipe.slider !== undefined)
    ) {
      pack.controls = withSliderPane(controls.recipe, value.controls, pictures);
    }
  }
  if (kind === 'theme' && value.graph !== undefined) {
    // A theme may bring the graph's look too, in the graph style packs' own
    // recipe (Ivan, 2026-12-13: "windows theme needs to bring also standard
    // viz with them so the entire look comes with them"), with a drawing made
    // for the theme in it (Ivan, 2026-12-21). A recipe this app cannot read, or
    // too new for it, is dropped and the theme still wears the rest.
    const graph = readGraphRecipe(value.graph, pictures);
    if (graph.ok) {
      pack.graph = graph.recipe;
    }
  }
  if (kind === 'theme') {
    // A theme may bring its own wave and meter too (Ivan, 2026-12-14: the
    // whole look comes with it), in their packs' own recipes; one this app
    // cannot read is dropped and the theme wears the rest.
    const wave = readWaveRecipe(value.wave, pictures);
    if (wave.ok) {
      pack.wave = wave.recipe;
    }
    const meter = readMeterRecipe(value.meter, pictures);
    if (meter.ok) {
      pack.meter = meter.recipe;
    }
  }
  return { ok: true, pack };
};

/**
 * What a look brings, by part, as the Store lists it (premium 0157): the
 * server names them from the pack when it is put up, since a pack's file
 * reaches only the accounts that own it. A theme is the whole look in one
 * pack (Ivan, 2026-12-12): the window's colours, its frame, the compact
 * player's, a DSP skin, a knob, a slider and the graph's look; a part a later pack
 * brings and this app
 * does not name is left out of the page, never shown as something it is
 * not.
 */
export const LOOK_PACK_PARTS = [
  'colours',
  'surfaces',
  'frame',
  'amp',
  'rack',
  'knob',
  'slider',
  'pane',
  'graph',
  'wave',
  'meter',
  'hand',
  'player',
  'ornaments',
  'pet',
] as const;
export type TLookPackPart = (typeof LOOK_PACK_PARTS)[number];

export const lookPackParts = (pack: ILookPack): TLookPackPart[] => [
  ...(pack.theme ? (['colours'] as const) : []),
  ...(pack.theme?.surfaces ? (['surfaces'] as const) : []),
  ...(pack.theme?.frame ? (['frame'] as const) : []),
  ...(pack.theme?.amp ? (['amp'] as const) : []),
  ...(pack.rack ? (['rack'] as const) : []),
  // A knob or slider pack is that part; a theme brings one when it names one
  // of the app's or carries its own.
  ...(pack.kind === 'knob' ||
  pack.theme?.knob ||
  (pack.kind === 'theme' && pack.controls?.knob)
    ? (['knob'] as const)
    : []),
  ...(pack.kind === 'slider' ||
  pack.theme?.handle ||
  (pack.kind === 'theme' && pack.controls?.slider)
    ? (['slider'] as const)
    : []),
  ...(pack.controls?.slider?.pane ? (['pane'] as const) : []),
  ...(pack.graph ? (['graph'] as const) : []),
  ...(pack.wave ? (['wave'] as const) : []),
  ...(pack.meter ? (['meter'] as const) : []),
  ...(pack.theme?.hand ? (['hand'] as const) : []),
  ...(pack.theme?.player ? (['player'] as const) : []),
  ...(pack.theme?.ornaments ? (['ornaments'] as const) : []),
  ...(pack.theme?.pet ? (['pet'] as const) : []),
];

/** A pack's name in `locale`, or its English one. */
export const lookPackName = (
  names: Record<string, string>,
  locale: string,
): string => names[locale] ?? names[locale.split('-')[0]] ?? names.en ?? '';
