/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  MAX_ART_LAYERS,
  MAX_ART_STOPS,
  isRecord,
  numberIn,
  oneOf,
  readArtColour,
  readArtStops,
  readPicture,
  type IArtStop,
  type TArtColour,
} from './instrumentArt';

/**
 * THE TOP WAVE DRAWN A PACK'S OWN WAY (`instrumentArt.ts`): up to four
 * figures over an optional ground and axis, each one of a few kinds the
 * wave draws from what it already reads, the spectrum's bands across the
 * pane and the trace of the sound:
 *
 *   - `bars`: a bar for each step of the spectrum, standing on the foot,
 *     hanging from the top, or mirrored about the middle; plain, rounded,
 *     diamond-cut or a ruled line with frost branches; filled in colours
 *     group by group, with a run across each bar and along it, a cap, a
 *     stack of blocks, a reflection, or as a hexagonal cell filling up;
 *   - `line`: the trace itself, or its envelope mirrored, with a dash, a
 *     fill between the two edges, construction points or branching veins;
 *   - `band`: the envelope as one filled stroke, wider up than down if the
 *     pack says, filled with a colour or a picture;
 *   - `layers`: the envelope as stacked hills, each a share of the last;
 *   - `ripples`: lines offset from the middle that open where it is loud.
 *
 * Nothing here is drawn from the clock: a still is the same picture every
 * time, and the figure moves with the music alone.
 */

export interface IWaveGround {
  fill: TArtColour;
  edge?: TArtColour;
  grid?: TArtColour;
  /** The grid's cells across and down. */
  columns: number;
  rows: number;
}

export interface IWaveAxis {
  colour: TArtColour;
  width: number;
  /** A dash and its gap, in CSS pixels; unset, solid. */
  dash?: [number, number];
  at: 'middle' | 'top';
}

export const BAR_ANCHORS = ['bottom', 'top', 'middle', 'above'] as const;
export const BAR_SHAPES = ['rect', 'pill', 'diamond', 'cell', 'frost'] as const;

export interface IWaveBars {
  kind: 'bars';
  count: number;
  anchor: (typeof BAR_ANCHORS)[number];
  /** The bar's width as a share of its step. */
  width: number;
  shape: (typeof BAR_SHAPES)[number];
  /** Colours taken in turn, `group` bars to each. */
  colours: TArtColour[];
  group: number;
  /** A run across each bar's width (a pipe's roundness), over its colour. */
  across?: IArtStop[];
  /** A run along each bar from its foot to its tip, in place of its colour. */
  along?: IArtStop[];
  /** A cap at the tip, in CSS pixels, in its own run from the tip down. */
  cap?: { size: number; stops: IArtStop[] };
  /** Blocks stacked up the bar: their pitch and gap, and the top block's own colour once loud. */
  stack?: { pitch: number; gap: number; top?: TArtColour; from: number };
  /** The bar again below the middle, this opaque, for `above`. */
  reflection: number;
  /** Bars offset up and down in turn by this many CSS pixels (cells in a comb). */
  stagger: number;
  /** A cell's ink and its rim, for `cell`. */
  rim?: TArtColour;
}

export interface IWaveLine {
  kind: 'line';
  /** The trace of the sound, or its envelope. */
  source: 'trace' | 'envelope';
  mirrored: boolean;
  colour: TArtColour;
  width: number;
  dash?: [number, number];
  /** The envelope swung up and down this many times across the pane (a zigzag, a vein). */
  swing: number;
  /** Between the two edges of a mirrored line, this opaque. */
  fill?: { colour: TArtColour; opacity: number };
  /** Every `every`th point ringed and dropped to the axis. */
  points?: { every: number; ring: TArtColour; drop: TArtColour };
  /** A branch off every `every`th point, as a vein's. */
  branches?: { every: number; colour: TArtColour };
  /** A fine bright line over the figure. */
  highlight?: TArtColour;
}

export interface IWaveBand {
  kind: 'band';
  /** How far the band reaches up and down from the middle, as shares of half the pane. */
  up: number;
  down: number;
  colour: TArtColour;
  texture?: string;
  tile: number;
  edge?: TArtColour;
  /** The band's middle swung up and down this many times across the pane (a pen's flourish). */
  swing: number;
  /** How thin the band runs where it is quiet, as a share of its reach. */
  floor: number;
}

export interface IWaveLayers {
  kind: 'layers';
  colours: TArtColour[];
  edge: TArtColour;
  edgeWidth: number;
}

export interface IWaveRipples {
  kind: 'ripples';
  count: number;
  spacing: number;
  colour: TArtColour;
  width: number;
}

export type TWaveFigure =
  IWaveBars | IWaveLine | IWaveBand | IWaveLayers | IWaveRipples;

export interface IWaveArt {
  ground?: IWaveGround;
  axis?: IWaveAxis;
  figures: TWaveFigure[];
}

const readPair = (value: unknown): [number, number] | undefined => {
  if (!Array.isArray(value) || value.length !== 2) {
    return undefined;
  }
  const a = numberIn(value[0], 0.5, 40);
  const b = numberIn(value[1], 0.5, 40);
  return a === undefined || b === undefined ? undefined : [a, b];
};

const readColours = (value: unknown): TArtColour[] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > MAX_ART_STOPS
  ) {
    return undefined;
  }
  const colours = value.map(readArtColour);
  return colours.every((colour): colour is TArtColour => colour !== undefined)
    ? colours
    : undefined;
};

/** An optional part: absent is fine, present and unreadable refuses the figure. */
const optional = <T>(
  value: unknown,
  parse: (value: unknown) => T | undefined,
): { ok: true; value?: T } | { ok: false } => {
  if (value === undefined) {
    return { ok: true };
  }
  const read = parse(value);
  return read === undefined ? { ok: false } : { ok: true, value: read };
};

const readBars = (value: Record<string, unknown>): IWaveBars | undefined => {
  const count = numberIn(value.count, 8, 160);
  const anchor = oneOf(value.anchor, BAR_ANCHORS, 'bottom');
  const width = numberIn(value.width, 0.1, 1, 0.6);
  const shape = oneOf(value.shape, BAR_SHAPES, 'rect');
  const colours = readColours(value.colours);
  const group = numberIn(value.group, 1, 32, 1);
  const reflection = numberIn(value.reflection, 0, 0.6, 0);
  const stagger = numberIn(value.stagger, 0, 12, 0);
  const across = optional(value.across, readArtStops);
  const along = optional(value.along, readArtStops);
  const cap = optional(value.cap, (raw) => {
    if (!isRecord(raw)) {
      return undefined;
    }
    const size = numberIn(raw.size, 1, 24);
    const stops = readArtStops(raw.stops);
    return size === undefined || stops === undefined
      ? undefined
      : { size, stops };
  });
  const stack = optional(value.stack, (raw) => {
    if (!isRecord(raw)) {
      return undefined;
    }
    const pitch = numberIn(raw.pitch, 2, 24);
    const gap = numberIn(raw.gap, 0, 12, 1);
    const from = numberIn(raw.from, 0, 1, 0.85);
    const top = raw.top === undefined ? undefined : readArtColour(raw.top);
    return pitch === undefined ||
      gap === undefined ||
      from === undefined ||
      (raw.top !== undefined && top === undefined)
      ? undefined
      : { pitch, gap, from, ...(top === undefined ? {} : { top }) };
  });
  const rim = optional(value.rim, readArtColour);
  if (
    count === undefined ||
    !Number.isInteger(count) ||
    anchor === undefined ||
    width === undefined ||
    shape === undefined ||
    colours === undefined ||
    group === undefined ||
    !Number.isInteger(group) ||
    reflection === undefined ||
    stagger === undefined ||
    !across.ok ||
    !along.ok ||
    !cap.ok ||
    !stack.ok ||
    !rim.ok
  ) {
    return undefined;
  }
  return {
    kind: 'bars',
    count,
    anchor,
    width,
    shape,
    colours,
    group,
    reflection,
    stagger,
    ...(across.value === undefined ? {} : { across: across.value }),
    ...(along.value === undefined ? {} : { along: along.value }),
    ...(cap.value === undefined ? {} : { cap: cap.value }),
    ...(stack.value === undefined ? {} : { stack: stack.value }),
    ...(rim.value === undefined ? {} : { rim: rim.value }),
  };
};

/** How often a line's marks fall: a whole number of points, 1 to 64. */
const readEvery = (raw: Record<string, unknown>) => {
  const every = numberIn(raw.every, 1, 64);
  return every !== undefined && Number.isInteger(every) ? every : undefined;
};

const readLine = (value: Record<string, unknown>): IWaveLine | undefined => {
  const source = oneOf(value.source, ['trace', 'envelope'] as const, 'trace');
  const mirrored = value.mirrored === undefined ? false : value.mirrored;
  const colour = readArtColour(value.colour);
  const width = numberIn(value.width, 0.4, 6, 1.4);
  const swing = numberIn(value.swing, 0, 200, 0);
  const dash = optional(value.dash, readPair);
  const fill = optional(value.fill, (raw) => {
    if (!isRecord(raw)) {
      return undefined;
    }
    const fillColour = readArtColour(raw.colour);
    const opacity = numberIn(raw.opacity, 0, 1, 0.2);
    return fillColour === undefined || opacity === undefined
      ? undefined
      : { colour: fillColour, opacity };
  });
  const points = optional(value.points, (raw) => {
    if (!isRecord(raw)) {
      return undefined;
    }
    const every = readEvery(raw);
    const ring = readArtColour(raw.ring);
    const drop = readArtColour(raw.drop);
    return every === undefined || ring === undefined || drop === undefined
      ? undefined
      : { every, ring, drop };
  });
  const branches = optional(value.branches, (raw) => {
    if (!isRecord(raw)) {
      return undefined;
    }
    const every = readEvery(raw);
    const branchColour = readArtColour(raw.colour);
    return every === undefined || branchColour === undefined
      ? undefined
      : { every, colour: branchColour };
  });
  const highlight = optional(value.highlight, readArtColour);
  if (
    source === undefined ||
    typeof mirrored !== 'boolean' ||
    colour === undefined ||
    width === undefined ||
    swing === undefined ||
    !dash.ok ||
    !fill.ok ||
    !points.ok ||
    !branches.ok ||
    !highlight.ok
  ) {
    return undefined;
  }
  return {
    kind: 'line',
    source,
    mirrored,
    colour,
    width,
    swing,
    ...(dash.value === undefined ? {} : { dash: dash.value }),
    ...(fill.value === undefined ? {} : { fill: fill.value }),
    ...(points.value === undefined ? {} : { points: points.value }),
    ...(branches.value === undefined ? {} : { branches: branches.value }),
    ...(highlight.value === undefined ? {} : { highlight: highlight.value }),
  };
};

const readBand = (
  value: Record<string, unknown>,
  pictures: Record<string, string>,
): IWaveBand | undefined => {
  const up = numberIn(value.up, 0.05, 1, 0.8);
  const down = numberIn(value.down, 0.05, 1, 0.8);
  const colour = readArtColour(value.colour);
  const texture =
    value.texture === undefined
      ? undefined
      : readPicture(value.texture, pictures);
  const tile = numberIn(value.tile, 8, 512, 96);
  const edge = optional(value.edge, readArtColour);
  const swing = numberIn(value.swing, 0, 200, 0);
  const floor = numberIn(value.floor, 0, 0.5, 0.04);
  if (
    up === undefined ||
    down === undefined ||
    colour === undefined ||
    tile === undefined ||
    !edge.ok ||
    swing === undefined ||
    floor === undefined
  ) {
    return undefined;
  }
  return {
    kind: 'band',
    up,
    down,
    colour,
    ...(texture === undefined ? {} : { texture }),
    tile,
    ...(edge.value === undefined ? {} : { edge: edge.value }),
    swing,
    floor,
  };
};

const readFigure = (
  value: unknown,
  pictures: Record<string, string>,
): TWaveFigure | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  switch (value.kind) {
    case 'bars':
      return readBars(value);
    case 'line':
      return readLine(value);
    case 'band':
      return readBand(value, pictures);
    case 'layers': {
      const colours = readColours(value.colours);
      const edge = readArtColour(value.edge);
      const edgeWidth = numberIn(value.edgeWidth, 0, 4, 1);
      return colours === undefined ||
        edge === undefined ||
        edgeWidth === undefined
        ? undefined
        : { kind: 'layers', colours, edge, edgeWidth };
    }
    case 'ripples': {
      const count = numberIn(value.count, 2, 12);
      const spacing = numberIn(value.spacing, 1, 20, 6);
      const colour = readArtColour(value.colour);
      const width = numberIn(value.width, 0.4, 4, 1.2);
      return count === undefined ||
        !Number.isInteger(count) ||
        spacing === undefined ||
        colour === undefined ||
        width === undefined
        ? undefined
        : { kind: 'ripples', count, spacing, colour, width };
    }
    default:
      return undefined;
  }
};

const readGround = (raw: unknown): IWaveGround | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const fill = readArtColour(raw.fill);
  const edge = raw.edge === undefined ? undefined : readArtColour(raw.edge);
  const grid = raw.grid === undefined ? undefined : readArtColour(raw.grid);
  const columns = numberIn(raw.columns, 1, 64, 30);
  const rows = numberIn(raw.rows, 1, 16, 4);
  return fill === undefined || columns === undefined || rows === undefined
    ? undefined
    : {
        fill,
        ...(edge === undefined ? {} : { edge }),
        ...(grid === undefined ? {} : { grid }),
        columns,
        rows,
      };
};

const readAxis = (raw: unknown): IWaveAxis | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const colour = readArtColour(raw.colour);
  const width = numberIn(raw.width, 0.4, 4, 1);
  const dash = raw.dash === undefined ? undefined : readPair(raw.dash);
  const at = oneOf(raw.at, ['middle', 'top'] as const, 'middle');
  return colour === undefined || width === undefined || at === undefined
    ? undefined
    : { colour, width, at, ...(dash === undefined ? {} : { dash }) };
};

/**
 * A wave pack's `art`, or none: the wave then draws the recipe's form. The
 * figures this app can draw are kept, the rest dropped; with none left the
 * art is none. A ground or an axis that cannot be read is left out.
 */
export const readWaveArt = (
  value: unknown,
  pictures: Record<string, string>,
): IWaveArt | undefined => {
  if (!isRecord(value) || !Array.isArray(value.figures)) {
    return undefined;
  }
  const figures = value.figures
    .slice(0, MAX_ART_LAYERS)
    .map((figure) => readFigure(figure, pictures))
    .filter((figure): figure is TWaveFigure => figure !== undefined);
  if (figures.length === 0) {
    return undefined;
  }
  const ground = readGround(value.ground);
  const axis = readAxis(value.axis);
  return {
    ...(ground === undefined ? {} : { ground }),
    ...(axis === undefined ? {} : { axis }),
    figures,
  };
};
