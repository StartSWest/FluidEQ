/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TSurfaceBlend, TSurfaceLayer } from './lookPack';
import { parseLookColour, type TLookColour } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import {
  parseCornerShape,
  parseDrawnFrame,
  type IDrawnFrame,
  type TCornerShape,
} from './lookPackRim';

/**
 * WHAT A WINDOW THEME MAKES OF THE WINDOW'S FRAME (Ivan, 2026-12-15: "I want
 * to make sure we can theme everything, even the header and bottom bar, so
 * when we deliver the release I can build more themes", and, shown three
 * ways to dress them: "this can't be something fixed: each theme chooses
 * how, but it must have access to do whatever it wants").
 *
 * So nothing here is a style of the app's: every part is a choice a theme
 * makes, and a theme that leaves one out keeps the window's own. The parts:
 *   - the title bar and the transport bar: a rail across the window or a
 *     pane floating in the frame, their ground (the theme's plate, or layers
 *     of their own), the line where they meet the panes, their words, and
 *     sunk screens for the wave, the tools and the song;
 *   - the open tab's mark on every row of tabs (the title bar's, a page's
 *     head and the EQ's row, one mark for all three): a line, a capsule, a
 *     key pressed into the plate or nothing, and its colours;
 *   - the name in the title bar: its colours as a run of stops in any
 *     direction, a picture laid into the letters, and relief, raised or sunk;
 *   - the panes' rim, the centre's with the side panes': a line, a bevel or
 *     none, and a fitting (a screw, a rivet) in each corner;
 *   - how the panes stand in the window (Ivan, the same day: "themes choose
 *     pane border corner rounded or not, or more or less, and joined or
 *     floating, like a single UI or islands"): the gap between them and
 *     round them, none for one joined window, their corners' radius, and
 *     whether the side panes wear their own face or the theme's ground, so
 *     the window reads as one surface, or are no panes at all ("themes that
 *     also have centre pane only and the side panes flat as the bg, like our
 *     original ones").
 * Shapes are the same on either window ink; colours and grounds come for a
 * dark window and a light one, as a plate's do (`IRackRecipe`).
 *
 * Read forward-compatibly like the rest of a pack: a field this app cannot
 * use is dropped and the rest drawn, a part with nothing left is no part,
 * and an older app reads a theme that has a frame as the theme it always
 * drew. The app writes the CSS itself (`store/lookPackFrameCss.ts`).
 */

export const RAIL_FORMS = ['rail', 'pane'] as const;
export type TRailForm = (typeof RAIL_FORMS)[number];

export const TAB_MARKS = ['line', 'capsule', 'key', 'none'] as const;
export type TTabMark = (typeof TAB_MARKS)[number];

/**
 * What a control that is lit, chosen or set is drawn in (Ivan, 2026-12-17,
 * the default theme: "make sure the sliders are plate too not that blue"):
 * the accent, as every theme had, or the plate's own metal polished, so a
 * switch that is on, a slider's set part, the seek line and the volume, a
 * ticked box and the chosen one of a set shine as the plate does. The
 * suggested action and Play keep the accent either way.
 */
export const LIT_FACES = ['accent', 'plate'] as const;
export type TLitFace = (typeof LIT_FACES)[number];

export const NAME_RELIEFS = ['flat', 'raised', 'sunk'] as const;
export type TNameRelief = (typeof NAME_RELIEFS)[number];

export const RIM_STYLES = ['line', 'bevel', 'none'] as const;
export type TRimStyle = (typeof RIM_STYLES)[number];

/**
 * What the side panes are: panes with their own face, panes of the theme's
 * ground (one surface), or no panes at all, the side columns flat on the
 * ground with only the centre framed, as the window is with no theme.
 */
export const SIDE_FACES = ['own', 'ground', 'flat'] as const;
export type TSideFace = (typeof SIDE_FACES)[number];

/**
 * The gap between the panes and round them, px: 0 joins them into one
 * window. At most what the title bar made a pane keeps room for.
 */
export const FRAME_GAP_MAX = 12;
/** A pane's corners, px: square to round. */
export const FRAME_RADIUS_MAX = 24;

/**
 * How much of a rail's ground shows over the window's colour when the theme
 * gives the rail no words of its own: the window's surfaces' own cap, for the
 * window's words keep the contrast they were made for only that far
 * (`MAX_SURFACE_STRENGTH`). A rail whose theme names its words' ink is its
 * own device and may show its ground whole.
 */
export const RAIL_STRENGTH_WITHOUT_INK = 0.35;
/** A rail on the theme's plate with no strength named shows this much of it. */
export const RAIL_MATERIAL_STRENGTH = 0.62;

/** A rail's dress for one window ink. */
export interface IRailSkin {
  /** The theme's plate (its rack recipe's material) as the rail's ground. */
  material?: boolean;
  /** Or layers of its own, top first. */
  layers?: TSurfaceLayer[];
  /** How much of the ground shows over the window's colour, 0 to 1. */
  strength?: number;
  /** The line where the rail meets the panes, and that line's second line. */
  edge?: TLookColour;
  relief?: TLookColour;
  /** Its words, and its quiet words and glyphs. */
  ink?: TLookColour;
  inkMuted?: TLookColour;
  /** The fill of the screens sunk into it. */
  screen?: TLookColour;
}

/** The open tab's mark, for one window ink. */
export interface ITabsSkin {
  /** The mark: the line, or a capsule's or a key's edge. */
  lamp?: TLookColour;
  /** A capsule's or a key's fill. */
  fill?: TLookColour;
  /** The words of a tab, and of the open one. */
  ink?: TLookColour;
  inkActive?: TLookColour;
}

/**
 * Every page's top band (the 48px row the rail's head and the page's first
 * row stand in, the rack's bar, the EQ page's head), for one window ink: its
 * fill and the line under it, each a colour or `stage`, the theme's own
 * stage band or rule as the rack's bar wears it. A theme with none draws no
 * band on the pages or the rack's bar; the EQ page's head keeps the stage's.
 */
export type TPagePaint = TLookColour | 'stage';

export interface IPageSkin {
  band?: TPagePaint;
  rule?: TPagePaint;
}

const parsePagePaint = (value: unknown): TPagePaint | undefined =>
  value === 'stage' ? 'stage' : parseLookColour(value);

/** A picture laid into the name's letters. */
export interface INameTexture {
  picture: string;
  width: number;
  height: number;
  /** How much of it shows over the letters' colours, 0 to 1. */
  strength: number;
  blend?: TSurfaceBlend;
}

/** The name in the title bar, for one window ink. */
export interface INameSkin {
  /** Its colours, two to six stops spread evenly along `IFrameShape.name.angle`. */
  stops?: TLookColour[];
  texture?: INameTexture;
  /** Relief's two lines: the light one and the dark one. */
  light?: TLookColour;
  dark?: TLookColour;
  /** The version written over the Q. */
  version?: TLookColour;
}

/** The panes' rim, for one window ink: its line, and a bevel's inner line. */
export interface IRimSkin {
  edge?: TLookColour;
  inner?: TLookColour;
}

export interface IFrameSkin {
  header?: IRailSkin;
  bar?: IRailSkin;
  tabs?: ITabsSkin;
  name?: INameSkin;
  rim?: IRimSkin;
  page?: IPageSkin;
}

/** A picture in each corner of every pane. */
export interface IRimFitting {
  picture: string;
  /** Its side, and how far in from the pane's corner it stands, px. */
  size: number;
  inset: number;
}

export interface IThemeFrame {
  header?: { form?: TRailForm; screens?: boolean };
  bar?: { form?: TRailForm; screen?: boolean };
  tabs?: {
    mark?: TTabMark;
    thickness?: number;
    radius?: number;
    lit?: TLitFace;
  };
  name?: { relief?: TNameRelief; depth?: number; angle?: number };
  rim?: { style?: TRimStyle; fitting?: IRimFitting; frame?: IDrawnFrame };
  layout?: {
    gap?: number;
    radius?: number;
    corner?: Exclude<TCornerShape, 'round'>;
    sides?: TSideFace;
  };
  dark?: IFrameSkin;
  light?: IFrameSkin;
}

/** Reads one surface layer; the pack's reader passes its own, which knows the pack's pictures. */
export type TFrameLayerReader = (raw: unknown) => TSurfaceLayer | undefined;

const MAX_RAIL_LAYERS = 4;
const MIN_NAME_STOPS = 2;
const MAX_NAME_STOPS = 6;
const BLENDS: readonly TSurfaceBlend[] = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'soft-light',
  'color',
  'luminosity',
];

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

const choiceOf = <T extends string>(
  options: readonly T[],
  value: unknown,
): T | undefined => options.find((option) => option === value);

/** Only the fields that were read: a part with none left is no part. */
const kept = <T extends object>(part: T): T | undefined =>
  Object.values(part).some((value) => value !== undefined)
    ? (Object.fromEntries(
        Object.entries(part).filter(([, value]) => value !== undefined),
      ) as T)
    : undefined;

const colours = <K extends string>(
  value: Record<string, unknown>,
  names: readonly K[],
): Partial<Record<K, TLookColour>> =>
  Object.fromEntries(
    names.map((name) => [name, parseLookColour(value[name])]),
  ) as Partial<Record<K, TLookColour>>;

const parseRailSkin = (
  value: unknown,
  parseLayer: TFrameLayerReader,
): IRailSkin | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const layers = Array.isArray(value.layers)
    ? value.layers
        .slice(0, MAX_RAIL_LAYERS)
        .map(parseLayer)
        .filter((layer): layer is TSurfaceLayer => layer !== undefined)
    : [];
  const read = colours(value, [
    'edge',
    'relief',
    'ink',
    'inkMuted',
    'screen',
  ] as const);
  const asked = numberIn(value.strength, 0, 1);
  const material = value.material === true;
  // A ground with no words of its own keeps under the window's cap: the
  // window's words were made for its own colour, not for the picture. The
  // theme's plate brings its own inks, which the rail then writes in.
  const cap =
    read.ink === undefined && !material ? RAIL_STRENGTH_WITHOUT_INK : 1;
  return kept<IRailSkin>({
    material: material ? true : undefined,
    layers: layers.length > 0 ? layers : undefined,
    strength: asked === undefined ? undefined : Math.min(asked, cap),
    ...read,
  });
};

const parseNameTexture = (
  value: unknown,
  pictures: Record<string, string>,
): INameTexture | undefined => {
  if (!isRecord(value) || typeof value.picture !== 'string') {
    return undefined;
  }
  const width = numberIn(value.width, 4, 1024);
  const height = numberIn(value.height, 4, 1024);
  const strength = numberIn(value.strength, 0, 1);
  if (
    pictures[value.picture] === undefined ||
    width === undefined ||
    height === undefined ||
    strength === undefined
  ) {
    return undefined;
  }
  const blend = choiceOf(BLENDS, value.blend);
  return {
    picture: value.picture,
    width,
    height,
    strength,
    ...(blend === undefined ? {} : { blend }),
  };
};

const parseNameSkin = (
  value: unknown,
  pictures: Record<string, string>,
): INameSkin | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const raw: unknown[] = Array.isArray(value.stops) ? value.stops : [];
  const stops = raw
    .map((stop) => parseLookColour(stop))
    .filter((stop): stop is TLookColour => stop !== undefined);
  // One unreadable stop refuses the run: a skipped one would move the rest.
  const run =
    stops.length === raw.length &&
    stops.length >= MIN_NAME_STOPS &&
    stops.length <= MAX_NAME_STOPS
      ? stops
      : undefined;
  return kept<INameSkin>({
    stops: run,
    texture: parseNameTexture(value.texture, pictures),
    ...colours(value, ['light', 'dark', 'version'] as const),
  });
};

const parseSkin = (
  value: unknown,
  pictures: Record<string, string>,
  parseLayer: TFrameLayerReader,
): IFrameSkin | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  return kept<IFrameSkin>({
    header: parseRailSkin(value.header, parseLayer),
    bar: parseRailSkin(value.bar, parseLayer),
    tabs: isRecord(value.tabs)
      ? kept<ITabsSkin>(
          colours(value.tabs, ['lamp', 'fill', 'ink', 'inkActive'] as const),
        )
      : undefined,
    name: parseNameSkin(value.name, pictures),
    rim: isRecord(value.rim)
      ? kept<IRimSkin>(colours(value.rim, ['edge', 'inner'] as const))
      : undefined,
    page: isRecord(value.page)
      ? kept<IPageSkin>({
          band: parsePagePaint(value.page.band),
          rule: parsePagePaint(value.page.rule),
        })
      : undefined,
  });
};

const parseFitting = (
  value: unknown,
  pictures: Record<string, string>,
): IRimFitting | undefined => {
  if (
    !isRecord(value) ||
    typeof value.picture !== 'string' ||
    pictures[value.picture] === undefined
  ) {
    return undefined;
  }
  // Small enough to stand in a pane's corner, where its radius leaves room
  // that nothing in the pane is written over.
  const size = numberIn(value.size, 4, 14);
  const inset = numberIn(value.inset, 2, 10);
  return size === undefined || inset === undefined
    ? undefined
    : { picture: value.picture, size, inset };
};

/** A theme's frame, or none when it says nothing this app can draw. */
export const parseThemeFrame = (
  value: unknown,
  pictures: Record<string, string>,
  parseLayer: TFrameLayerReader,
  refuse: TLookRefuse = refuseSilently,
): IThemeFrame | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { header, bar, tabs, name, rim, layout } = value;
  return kept<IThemeFrame>({
    header: isRecord(header)
      ? kept({
          form: choiceOf(RAIL_FORMS, header.form),
          screens: header.screens === true ? true : undefined,
        })
      : undefined,
    bar: isRecord(bar)
      ? kept({
          form: choiceOf(RAIL_FORMS, bar.form),
          screen: bar.screen === true ? true : undefined,
        })
      : undefined,
    tabs: isRecord(tabs)
      ? kept({
          mark: choiceOf(TAB_MARKS, tabs.mark),
          thickness: numberIn(tabs.thickness, 1, 4),
          radius: numberIn(tabs.radius, 0, 999),
          lit: choiceOf(LIT_FACES, tabs.lit),
        })
      : undefined,
    name: isRecord(name)
      ? kept({
          relief: choiceOf(NAME_RELIEFS, name.relief),
          depth: numberIn(name.depth, 0.5, 2),
          angle: numberIn(name.angle, 0, 360),
        })
      : undefined,
    rim: isRecord(rim)
      ? kept({
          style: choiceOf(RIM_STYLES, rim.style),
          fitting: parseFitting(rim.fitting, pictures),
          frame: parseDrawnFrame(rim.frame, pictures, refuse),
        })
      : undefined,
    layout: isRecord(layout)
      ? kept({
          gap: numberIn(layout.gap, 0, FRAME_GAP_MAX),
          radius: numberIn(layout.radius, 0, FRAME_RADIUS_MAX),
          corner: parseCornerShape(layout.corner, refuse),
          sides: choiceOf(SIDE_FACES, layout.sides),
        })
      : undefined,
    dark: parseSkin(value.dark, pictures, parseLayer),
    light: parseSkin(value.light, pictures, parseLayer),
  });
};
