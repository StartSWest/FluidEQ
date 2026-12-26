/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT A THEME HANGS ON THE WINDOW AND ON THE PET (Ivan, 2026-12-20: "if I
 * want to put lights or snow outside the windows themes should be able to do
 * so", "¿ya se puede poner cosas al pet como gorro?"): a string of lights
 * along an edge, snow on the page's pane, a star on a corner, and one thing
 * the pet wears.
 *
 * Only pictures of the pack, by name, at a place the app knows and a size the
 * app bounds, so nothing a pack says can cover a control. Reading is the
 * packs' own: an ornament whose place this app does not know, or that is out
 * of bounds, is dropped and the rest is worn; an app that predates both
 * fields never sees them.
 */

/** What the window's own page sends main for what stands outside it. */
export const OUTSIDE_ORNAMENTS_CHANNEL = 'outside-ornaments';

/**
 * The edges something is repeated along. `outside-` is outside the window, on
 * the desktop round it, drawn by a strip of its own (`outsideOrnaments.ts`)
 * while the window does not fill the screen; `window-top` is inside the
 * window's edge, for a window that does, or a theme that wants it there. What
 * is on a dialog's edge stands outside the dialog. `graph-top` hangs from
 * the top of the EQ's graph, under its scale and its curves. An
 * outside or a dialog's string may run past the corners.
 *
 * `header-foot` hangs from the title bar and `bar-top` stands on the transport
 * bar; `side-top` and `sound-top` stand on the two side panes, as `pane-top`
 * does on the page's.
 */
export const ORNAMENT_EDGES = [
  'outside-top',
  'outside-foot',
  'window-top',
  'pane-top',
  'graph-top',
  'dialog-top',
  'dialog-foot',
  'header-foot',
  'bar-top',
  'side-top',
  'sound-top',
  'outside-left',
  'outside-right',
  'pane-left',
  'pane-right',
] as const;
export type TOrnamentEdge = (typeof ORNAMENT_EDGES)[number];

/**
 * The edges that run down a side: along these a tile's height is what is
 * repeated, and its width how far it stands out.
 */
export const UPRIGHT_EDGES: readonly TOrnamentEdge[] = [
  'outside-left',
  'outside-right',
  'pane-left',
  'pane-right',
];

/** The corners one picture is centred on. */
export const ORNAMENT_CORNERS = [
  'outside-top-left',
  'outside-top-right',
  'outside-foot-left',
  'outside-foot-right',
  'pane-top-left',
  'pane-top-right',
  'dialog-top-left',
  'dialog-top-right',
  'dialog-foot-left',
  'dialog-foot-right',
  'pane-foot-left',
  'pane-foot-right',
  'bar-top-left',
  'bar-top-right',
] as const;
export type TOrnamentCorner = (typeof ORNAMENT_CORNERS)[number];
export type TOrnamentPlace = TOrnamentEdge | TOrnamentCorner;

/**
 * How tall an ornament may stand at each place, px; on an upright edge, how
 * wide. The window's top and the
 * pane's have only the bare strip between the window's edge, the title bar's
 * words and the page: at its shortest the bar is 56px and its words start
 * 18px down.
 */
export const ORNAMENT_MAX_HEIGHT: Record<TOrnamentPlace, number> = {
  'outside-top': 56,
  'outside-foot': 56,
  'window-top': 18,
  'pane-top': 16,
  'graph-top': 48,
  'dialog-top': 48,
  'dialog-foot': 48,
  'header-foot': 16,
  'bar-top': 16,
  'side-top': 16,
  'sound-top': 16,
  'outside-left': 56,
  'outside-right': 56,
  'pane-left': 16,
  'pane-right': 16,
  'outside-top-left': 64,
  'outside-top-right': 64,
  'outside-foot-left': 64,
  'outside-foot-right': 64,
  'pane-top-left': 32,
  'pane-top-right': 32,
  'dialog-top-left': 48,
  'dialog-top-right': 48,
  'dialog-foot-left': 48,
  'dialog-foot-right': 48,
  'pane-foot-left': 32,
  'pane-foot-right': 32,
  'bar-top-left': 32,
  'bar-top-right': 32,
};

/**
 * The rest of an ornament's bounds, px but for the two counts. Exported, as
 * the heights are, for Fluid Admin's Studio to offer each control within
 * them: retyped there they would drift from what is read here.
 */
export const ORNAMENT_LIMITS = {
  count: 16,
  lights: 2,
  /** The least an ornament may be, either way. */
  size: 4,
  /** The longest one tile of an edge may be. */
  tile: 1024,
  /** How far an edge may run past a corner, and lie over its box. */
  past: 40,
  overlap: 8,
  /** How far a corner's picture may be moved from it, either way. */
  shift: 16,
} as const;

/** What she wears: shares of her body's width, and degrees. */
export const PET_ACCESSORY_LIMITS = {
  width: [0.2, 1.4],
  shift: 0.5,
  turn: 45,
} as const;

export interface IOrnament {
  place: TOrnamentPlace;
  picture: string;
  /** The size it is drawn at, px: one tile on an edge, the whole of it on a corner. */
  width: number;
  height: number;
  /**
   * One or two pictures laid over it at the same size, which brighten and
   * dim in turn; still for somebody who asked for less motion.
   */
  lights?: string[];
  /** Drawn only on a dark window or only on a light one; left out, on both. */
  window?: 'dark' | 'light';
  /** On an edge: how much of its height lies over the pane or the dialog, px. */
  overlap?: number;
  /** On an outside or a dialog's edge: how far it runs past each corner, px. */
  past?: number;
  /** On a corner: moved from it, right and down, px. */
  at?: [number, number];
}

/** Where on the pet something is worn: a hat's brim, glasses, a scarf. */
export const PET_SPOTS = ['crown', 'brow', 'chin'] as const;
export type TPetSpot = (typeof PET_SPOTS)[number];

export interface IPetAccessory {
  picture: string;
  spot: TPetSpot;
  /** Its width as a share of her body's, so it is right at each of her sizes. */
  width: number;
  /** The point of the picture that sits on the spot, in percent of it. */
  pin: [number, number];
  /** Moved from the spot, right and down, as a share of her body's width. */
  at?: [number, number];
  /** Turned about the pin, degrees clockwise. */
  turn?: number;
}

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

const pairIn = (
  value: unknown,
  low: number,
  high: number,
): [number, number] | undefined => {
  if (!Array.isArray(value) || value.length !== 2) {
    return undefined;
  }
  const x = numberIn(value[0], low, high);
  const y = numberIn(value[1], low, high);
  return x === undefined || y === undefined ? undefined : [x, y];
};

export const isOrnamentEdge = (place: TOrnamentPlace): place is TOrnamentEdge =>
  ORNAMENT_EDGES.some((edge) => edge === place);

export const isUprightEdge = (place: TOrnamentPlace): boolean =>
  UPRIGHT_EDGES.some((edge) => edge === place);

/** Outside the window, on the desktop round it. */
export const isOutsideOrnament = ({ place }: Pick<IOrnament, 'place'>) =>
  place.startsWith('outside-');

/** Hung from the top of the EQ's graph. */
export const isGraphOrnament = ({ place }: Pick<IOrnament, 'place'>) =>
  place === 'graph-top';

/** On a dialog, or on the window itself. */
export const isDialogOrnament = ({ place }: Pick<IOrnament, 'place'>) =>
  place.startsWith('dialog-');

const parseOrnament = (
  value: unknown,
  pictures: Record<string, string>,
): IOrnament | undefined => {
  if (!isRecord(value) || typeof value.picture !== 'string') {
    return undefined;
  }
  const place = [...ORNAMENT_EDGES, ...ORNAMENT_CORNERS].find(
    (option) => option === value.place,
  );
  if (place === undefined || pictures[value.picture] === undefined) {
    return undefined;
  }
  const limits = ORNAMENT_LIMITS;
  const isEdge = isOrnamentEdge(place);
  const tallest = ORNAMENT_MAX_HEIGHT[place];
  // Along its edge a tile is as long as it likes; across it, and both ways on
  // a corner, it is held to the place.
  const isUpright = isUprightEdge(place);
  const width = numberIn(
    value.width,
    limits.size,
    isEdge && !isUpright ? limits.tile : tallest,
  );
  const height = numberIn(
    value.height,
    limits.size,
    isUpright ? limits.tile : tallest,
  );
  // A side of the window this app does not know is a window it cannot name:
  // drawn on both, snow made for a white window would stand on a black one.
  const side =
    value.window === 'dark' || value.window === 'light'
      ? value.window
      : undefined;
  if (
    width === undefined ||
    height === undefined ||
    (value.window !== undefined && side === undefined)
  ) {
    return undefined;
  }
  const ornament: IOrnament = { place, picture: value.picture, width, height };
  if (side !== undefined) {
    ornament.window = side;
  }
  const lights = (Array.isArray(value.lights) ? value.lights : [])
    .filter(
      (light): light is string =>
        typeof light === 'string' && pictures[light] !== undefined,
    )
    .slice(0, limits.lights);
  if (lights.length > 0) {
    ornament.lights = lights;
  }
  if (!isEdge) {
    const at = pairIn(value.at, -limits.shift, limits.shift);
    return at === undefined ? ornament : { ...ornament, at };
  }
  const overlap =
    place === 'window-top' || place === 'graph-top'
      ? undefined
      : numberIn(value.overlap, 0, limits.overlap);
  if (overlap !== undefined) {
    ornament.overlap = overlap;
  }
  const past =
    isDialogOrnament(ornament) || isOutsideOrnament(ornament)
      ? numberIn(value.past, 0, limits.past)
      : undefined;
  if (past !== undefined) {
    ornament.past = past;
  }
  return ornament;
};

/** A theme's ornaments, or none when it brings nothing this app can place. */
export const parseOrnaments = (
  value: unknown,
  pictures: Record<string, string>,
): IOrnament[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const ornaments = value
    .map((raw) => parseOrnament(raw, pictures))
    .filter((ornament): ornament is IOrnament => ornament !== undefined)
    .slice(0, ORNAMENT_LIMITS.count);
  return ornaments.length > 0 ? ornaments : undefined;
};

/** A day of any year, as its month (1 to 12) and its day. */
export type TSeasonDay = [number, number];

/**
 * The days of the year a theme's ornaments and its pet's accessory are worn,
 * both ends included; `from` later than `to` runs over the new year (1
 * December to 6 January). A theme without one wears them all year.
 */
export interface IOrnamentSeason {
  from: TSeasonDay;
  to: TSeasonDay;
}

const dayOf = (value: unknown): TSeasonDay | undefined => {
  if (!Array.isArray(value) || value.length !== 2) {
    return undefined;
  }
  const month = numberIn(value[0], 1, 12);
  const day = numberIn(value[1], 1, 31);
  return month !== undefined &&
    day !== undefined &&
    Number.isInteger(month) &&
    Number.isInteger(day)
    ? [month, day]
    : undefined;
};

/** The season as a pack says it, or nothing when it cannot be read. */
export const parseSeason = (value: unknown): IOrnamentSeason | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const from = dayOf(value.from);
  const to = dayOf(value.to);
  return from && to ? { from, to } : undefined;
};

/** Whether `now` is in the season, by this computer's own calendar. */
export const isInSeason = (
  { from, to }: IOrnamentSeason,
  now: Date,
): boolean => {
  const orderOf = ([month, day]: TSeasonDay) => month * 100 + day;
  const today = orderOf([now.getMonth() + 1, now.getDate()]);
  const first = orderOf(from);
  const last = orderOf(to);
  return first <= last
    ? today >= first && today <= last
    : today >= first || today <= last;
};

/** What a theme dresses the pet in: `pet.accessory`, or nothing. */
export const parsePetAccessory = (
  value: unknown,
  pictures: Record<string, string>,
): IPetAccessory | undefined => {
  if (!isRecord(value) || !isRecord(value.accessory)) {
    return undefined;
  }
  const raw = value.accessory;
  const limits = PET_ACCESSORY_LIMITS;
  const spot = PET_SPOTS.find((option) => option === raw.spot);
  const width = numberIn(raw.width, ...limits.width);
  const pin = pairIn(raw.pin, 0, 100);
  if (
    typeof raw.picture !== 'string' ||
    pictures[raw.picture] === undefined ||
    spot === undefined ||
    width === undefined ||
    pin === undefined
  ) {
    return undefined;
  }
  const at = pairIn(raw.at, -limits.shift, limits.shift);
  const turn = numberIn(raw.turn, -limits.turn, limits.turn);
  return {
    picture: raw.picture,
    spot,
    width,
    pin,
    ...(at === undefined ? {} : { at }),
    ...(turn === undefined ? {} : { turn }),
  };
};
