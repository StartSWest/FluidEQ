/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  GRAPH_PALETTES,
  GRAPH_STYLES,
  GRAPH_STYLE_LABELS,
  GraphPalette,
  GraphStyle,
  IGraphLook,
  MAX_GRAPH_COLUMNS,
  MIN_GRAPH_COLUMNS,
  clampGraphColumns,
  getGraphBallistics,
  getGraphColumnCount,
  getGraphBarGap,
  getGraphFillOpacity,
  isFilledGraphStyle,
  resolveGraphPalette,
} from './graphStyles';
import {
  ACCENT_STYLES,
  AccentStyle,
  getDefaultAccentStyle,
  hasGraphAccent,
} from './graphShapes';
import {
  type TFillTexture,
  type TTextureFit,
  MAX_PATTERN_SIZE,
  MAX_TEXTURE_SIZE,
  MIN_PATTERN_SIZE,
  MIN_TEXTURE_SIZE,
  PATTERN_TILE,
  TEXTURE_TILE,
  isFillTexture,
  isTextureFit,
  isTextureImage,
} from './graphTextures';
import { type TGraphChannels, isGraphChannels } from './graphChannels';
import {
  DEFAULT_GRAPH_FINISH,
  type IGraphFinish,
  readGraphFinish,
} from './graphFinish';
import {
  REMOVED_STYLE_FALLBACK,
  isRemovedGraphStyle,
} from './removedGraphStyles';
import { PRODUCT_NAME } from './branding';
import {
  type ILookStop,
  MIN_LOOK_STOPS,
  legacyColoursFromStops,
  lookRampFromStops,
  lookStopsFromColours,
  normalizeLookStops,
} from './lookGradient';

/**
 * A look the user made, rather than one of the seventy-two that ship.
 *
 * The forms themselves are not user-editable and deliberately so: every one of
 * them is a piece of geometry somebody drew, looked at, and gave its own
 * density and ballistics to. What a custom look changes is those numbers —
 * the settings the author chose by eye — while the geometry stays exactly the
 * code that is already tested. So there is no such thing as a custom look that
 * draws something invalid; the worst it can be is one somebody dislikes.
 *
 * That is also why this is a tuning of a named base form rather than a
 * free-form description of a drawing. A stored shape would have to be
 * validated, versioned and defended against every future change to the engine.
 * A stored base plus seven numbers cannot outlive the form it names, and if the
 * form is ever removed the look simply falls back like any unknown id.
 */
/**
 * The form's settings, and how its figure is built up and answers the music
 * (`IGraphFinish`, `graphFinish.ts`).
 */
export interface ILookTuning extends IGraphFinish {
  /** How many pieces a discrete form is broken into. Ignored by the rest. */
  columns: number;
  /** Join discrete marks with a thin line. */
  connectingLine: boolean;
  /** Milliseconds to halve the distance upward. */
  attackMs: number;
  /** Milliseconds to halve the distance downward. */
  releaseMs: number;
  /** Painted rather than stroked. */
  filled: boolean;
  /** Stroke width, when stroked. */
  strokeWidth: number;
  /** Fill alpha, when painted. */
  fillOpacity: number;
  /**
   * How much of a column is left empty between one piece and the next.
   *
   * Zero is the width the form was drawn at, whatever that happens to be —
   * each of the bar forms was given its own by eye, and this scales that
   * rather than replacing it, so the default look is untouched and turning
   * it up thins every one of them by the same proportion.
   */
  gap: number;
  /** Lit tips, for the forms that have them. */
  accents: boolean;
  /** Fill the peak marks independently of the main figure. */
  accentFilled: boolean;
  /** Place the marks below the figure instead of above it. */
  accentBehind: boolean;
  /**
   * How heavy a lit tip is, as a multiple of its own default.
   *
   * A multiple rather than a width in pixels, because the mark is drawn in
   * two passes at two weights — a wide faint one under a narrow hot one —
   * and a single number cannot be both. Scaling keeps the pair in
   * proportion, so turning it up makes a fatter mark rather than a mark
   * with a differently-shaped halo.
   */
  accentWidth: number;
  /**
   * Which mark a lit peak makes.
   *
   * A choice rather than a property of the form, because emphasis is the one
   * thing on the graph that says nothing except "this one" — which mark suits
   * it depends on what is underneath and on taste, and neither is decidable
   * from here.
   */
  accentStyle: AccentStyle;
  /**
   * How strongly the euphoria halo burns, from nothing to full.
   *
   * A setting rather than a constant because it trades two things off against
   * each other and only the person looking can say where the line is: the halo
   * is light thrown off the figure, and light thrown off a figure softens its
   * edges. Turned up it pumps; turned up too far the drawing stops being sharp
   * and the graph stops being readable. At zero the figure is exactly as crisp
   * as it is with the mode off.
   */
  glow: number;
  /**
   * Whether euphoria rings the graph in a colour that travels.
   *
   * Separate from the glow, because it is a different idea rather than more of
   * the same one: the glow is light off the figure and stays in the figure's
   * own colours, while this is the frame around the card cycling through the
   * whole wheel — the thing a room full of visualisers does, and the one part
   * of the mode that is decoration rather than a reading. Some looks want it
   * and some are ruined by it, so it is a switch rather than a rule.
   */
  border: boolean;
  /** How heavy that frame is, in pixels. */
  borderWidth: number;
  /**
   * The pattern printed inside a filled figure.
   *
   * A material rather than a second colour: it separates one fill from the
   * fill behind it — an input from an output, a peak from an average — while
   * both stay in the look's own palette.
   */
  texture: TFillTexture;
  /**
   * A picture somebody dropped on the editor.
   *
   * Held only while `texture` is the picture one, and only ever as a data URI
   * this app wrote: the editor redraws whatever is chosen, at its own shape
   * and at most `TEXTURE_PICTURE_SIDE` across, and encodes it under
   * `MAX_TEXTURE_BYTES`, so a look cannot carry a photograph into storage
   * that every other look then has to share space with. Pictures stored
   * before the fit choice are 192-pixel squares.
   */
  textureImage?: string;
  /**
   * How the picture lies in the figure: once over the whole plot, or tiled.
   * Absent on every look saved before the choice, which reads as `tile`, the
   * way those looks always drew; an older FluidEQ ignores the field and
   * tiles.
   */
  textureFit: TTextureFit;
  /** A tiled picture's height in CSS pixels; 192 before the choice existed. */
  textureSize: number;
  /**
   * A pattern's tile side in CSS pixels, apart from the picture's
   * (`PATTERN_TILE`). Absent on every look saved before the slider, which
   * reads as 16, the size those looks always drew at; an older FluidEQ
   * ignores the field and draws 16.
   */
  patternSize: number;
  /**
   * Whether the texture moves with the music (`textureMotion.ts`): drifts
   * as fast as the music has built up, a little further on each kick, and
   * glints with the hats and cymbals.
   * Absent on every look saved before the switch, which reads as off, the
   * way those looks always drew; an older FluidEQ ignores the field and
   * draws the texture still.
   */
  textureMotion: boolean;
  /** One figure for both channels, or one for each. */
  channels: TGraphChannels;
  // No slope: it was here until 2026-11-16 and is now the graph's own, in
  // its View menu beside the frequency range (`graphScaleSettings.ts`). A
  // look saved with one is read without it (`normalizeTuning`).
}

export interface ICustomLook {
  id: string;
  name: string;
  style: GraphStyle;
  palette: GraphPalette;
  tuning: ILookTuning;
  /**
   * Gradient stops, evenly spaced. Empty means the window's colours
   * (`windowInk.ts`). With `stops`, the same gradient as at most seven
   * colours, for the versions that read nothing else (`lookGradient.ts`).
   */
  colours: string[];
  /**
   * The gradient's points, where somebody put them; absent on every look
   * saved before points existed, which draws from `colours` as it always did.
   * A flat look in the editor may hold them too, unseen: the member's
   * gradient, kept for a change of Colour by back to one (`carryLookColours`).
   */
  stops?: ILookStop[];
}

/**
 * How few and how many colours a gradient may be built from.
 *
 * One is a flat fill, which is what the signal palette is. Seven, because
 * Rainbow mode's palette is seven stops and the look editor opens on the
 * window's colours: at six its last stop was dropped the moment somebody
 * changed one. Above that the stops are closer together than the eye can
 * separate on a bar a few pixels wide.
 */
export const MIN_LOOK_COLOURS = 1;
export const MAX_LOOK_COLOURS = 7;

/**
 * The four colours every level and heat look was handed when nobody chose any:
 * cyan through green and amber into red.
 *
 * Nothing is handed to a look now. One with no colours of its own is painted
 * in the window's (`renderer/utils/windowInk.ts`) — Normal mode's primary and
 * secondary, or Rainbow mode's palette, the visualizer's when one lends it
 * (Ivan, 2026-09-26: "update all meters and standard viz to use ... rainbow
 * ... and primary and sec colors"). A saved look still carrying exactly these
 * four never chose them — they were written in for it — so reading one gives
 * it back to the window.
 */
const HANDED_LEVEL_COLOURS = ['#00e5cf', '#54ff8a', '#ffcc4d', '#ff4f4f'];

const wasHandedColours = (colours: readonly string[]): boolean =>
  colours.length === HANDED_LEVEL_COLOURS.length &&
  colours.every((colour, index) => colour === HANDED_LEVEL_COLOURS[index]);

/** `#rgb` or `#rrggbb`, which is all an SVG stop needs and all a colour input emits. */
const HEX_COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export const isLookColour = (value: unknown): value is string =>
  typeof value === 'string' && HEX_COLOUR.test(value.trim());

/**
 * The stops a look will actually be painted with.
 *
 * Anything unreadable is dropped rather than repaired — there is no sensible
 * "nearest colour" to a value that is not one — and a look left with nothing
 * usable is painted in the window's colours rather than as a blank figure.
 */
export const getMaxLookColours = (palette: GraphPalette): number =>
  // A flat fill is one colour by definition. A second stop cannot be painted —
  // there is no axis to run it along — so it is not an option that does nothing,
  // it is not an option.
  palette === 'signal' ? 1 : MAX_LOOK_COLOURS;

/**
 * Whether this form under this palette is painted in one colour: Flat, and
 * Auto on a form whose own colouring is flat (an oscilloscope, a needle).
 */
export const isFlatLook = (style: GraphStyle, palette: GraphPalette): boolean =>
  resolveGraphPalette(style, palette) === 'signal';

export const normalizeLookColours = (
  raw: unknown,
  palette: GraphPalette,
): string[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  const colours = raw
    .filter(isLookColour)
    .map((colour) => colour.trim().toLowerCase())
    .slice(0, getMaxLookColours(palette));
  return wasHandedColours(colours) ? [] : colours;
};

/**
 * A look with every drawing question already answered.
 *
 * Built-in and custom looks arrive at the chart as the same shape, so `Line`
 * never asks which kind it has — it reads the tuning and draws. Without this
 * the drawing code would carry a branch per setting, each one deciding between
 * a table lookup and a stored value, and that branch would have to be right in
 * seven places.
 */
export interface IResolvedLook {
  id: string;
  label: string;
  style: GraphStyle;
  palette: GraphPalette;
  tuning: ILookTuning;
  /** Gradient stops. Empty means the window's colours (`windowInk.ts`). */
  colours: string[];
  isCustom: boolean;
  /** One FluidEQ ships, with the listener's own changes on it. */
  isEdited?: boolean;
}

/**
 * The width the live trace has always been stroked at, and the alpha it has
 * always been filled at.
 *
 * Named here because they are now defaults rather than constants: a custom look
 * can move them, and a built-in one is the look that leaves them alone.
 */
export const DEFAULT_STROKE_WIDTH = 2;
export const DEFAULT_FILL_OPACITY = 0.55;

/**
 * How heavy a lit tip is, as a multiple. One is what the forms were drawn
 * with, so an untouched look is exactly what it always was.
 */
export const MIN_BAR_GAP = 0;
/** Most of the column, which is a picket fence rather than a bar chart. */
export const MAX_BAR_GAP = 0.85;

export const DEFAULT_ACCENT_WIDTH = 1;
export const MIN_ACCENT_WIDTH = 0.4;
export const MAX_ACCENT_WIDTH = 3;

export const MIN_ATTACK_MS = 1;
export const MAX_ATTACK_MS = 60;
export const MIN_RELEASE_MS = 4;
// 400 so the forms with gravity in them — Stalactites lets go over 320ms —
// stay reachable on the slider; a default no slider can express is
// one the Reset button cannot put back.
export const MAX_RELEASE_MS = 400;
export const MIN_STROKE_WIDTH = 1;
export const MAX_STROKE_WIDTH = 6;
export const MIN_FILL_OPACITY = 0.15;
export const MAX_FILL_OPACITY = 1;
export const MIN_GLOW = 0;
export const MAX_GLOW = 1;

/**
 * How hard the halo burns on a look nobody has set it on.
 *
 * Low deliberately. The glow is the loudest thing on screen when it is up, and
 * a drawing read through its own light is not a drawing you can read — so the
 * default keeps the figure sharp and leaves the spectacle to whoever wants to
 * reach for it.
 */
export const DEFAULT_GLOW = 0.3;

/**
 * How heavy the euphoria frame may be.
 *
 * One pixel is the card's own edge lit up, which is the restrained reading;
 * eight is a band of colour around the picture, which is the other one. Both
 * are wanted by somebody, and neither is right for everyone.
 */
export const MIN_BORDER_WIDTH = 1;
export const MAX_BORDER_WIDTH = 8;
export const DEFAULT_BORDER_WIDTH = 2;

/**
 * How many looks somebody may keep.
 *
 * Not a storage limit — fifty of these is a few kilobytes. It is a limit on the
 * picker, which is already seventy-two entries long and stops being a list you
 * can find anything in some way before it reaches two hundred.
 */
export const MAX_CUSTOM_LOOKS = 50;

/** The marker that tells a saved id apart from a built-in one. */
export const CUSTOM_LOOK_PREFIX = 'custom:';

export const isCustomLookId = (id: string): boolean =>
  id.startsWith(CUSTOM_LOOK_PREFIX);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * A finite number inside its range, or the fallback.
 *
 * Everything here is read back from storage that a user can edit by hand and
 * that a future version may have written differently, so `NaN`, `null`, a
 * string and a missing key all have to land somewhere sensible rather than
 * reaching the drawing loop.
 */
const readNumber = (
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? clamp(value, min, max)
    : fallback;

const readBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

/**
 * How a form draws itself when nobody has tuned it.
 *
 * Read from the engine's own tables rather than copied, so a form whose
 * ballistics are retuned in `graphStyles.ts` moves the starting point of every
 * new look made from it, and the built-in look it is based on stays identical
 * to what it was before any of this existed.
 */
export const getDefaultTuning = (style: GraphStyle): ILookTuning => {
  const ballistics = getGraphBallistics(style);
  return {
    columns: getGraphColumnCount(style),
    connectingLine: style === 'dots',
    attackMs: ballistics.attackMs,
    releaseMs: ballistics.releaseMs,
    filled: isFilledGraphStyle(style),
    strokeWidth:
      style === 'line' || style === 'dashes' || style === 'slope'
        ? 3
        : DEFAULT_STROKE_WIDTH,
    fillOpacity: getGraphFillOpacity(style, DEFAULT_FILL_OPACITY),
    gap: getGraphBarGap(style),
    accents: hasGraphAccent(style),
    accentFilled: style !== 'fluid',
    accentBehind: false,
    accentWidth: DEFAULT_ACCENT_WIDTH,
    accentStyle: getDefaultAccentStyle(style),
    glow: DEFAULT_GLOW,
    // Off unless asked for. It is the one part of the mode that decorates the
    // window rather than the drawing, and a frame nobody chose is furniture.
    border: false,
    borderWidth: DEFAULT_BORDER_WIDTH,
    // Plain unless asked for, like the frame: a pattern nobody chose is
    // noise inside a reading.
    texture: 'none',
    // Tiled at the size every picture had before the choice, so a look
    // saved then reads exactly as it drew.
    textureFit: 'tile',
    textureSize: TEXTURE_TILE,
    patternSize: PATTERN_TILE,
    // Still unless asked for: a texture is a background to the reading.
    textureMotion: false,
    channels: 'joined',
    // Off, every one, so a look made before them draws as it did.
    ...DEFAULT_GRAPH_FINISH,
  };
};

/**
 * A tuning that the drawing code can be handed without checking anything.
 *
 * The release floor is the interesting one. Every built-in form falls slower
 * than it rises, and that is not a stylistic accident — a meter that drops
 * faster than it climbs reads as broken, because a peak vanishes before the eye
 * that was drawn to it arrives. The designer stops the slider before it can
 * happen; this is the backstop for a hand-edited file, and it is why the
 * ballistics test's rule holds for a custom look too.
 */
export const normalizeTuning = (
  raw: unknown,
  style: GraphStyle,
): ILookTuning => {
  const defaults = getDefaultTuning(style);
  const source = (raw ?? {}) as Record<string, unknown>;
  const attackMs = readNumber(
    source.attackMs,
    MIN_ATTACK_MS,
    MAX_ATTACK_MS,
    defaults.attackMs,
  );
  return {
    columns: clampGraphColumns(
      readNumber(
        source.columns,
        MIN_GRAPH_COLUMNS,
        MAX_GRAPH_COLUMNS,
        defaults.columns,
      ),
    ),
    attackMs,
    releaseMs: Math.max(
      attackMs,
      readNumber(
        source.releaseMs,
        MIN_RELEASE_MS,
        MAX_RELEASE_MS,
        defaults.releaseMs,
      ),
    ),
    filled: readBoolean(source.filled, defaults.filled),
    strokeWidth: readNumber(
      source.strokeWidth,
      MIN_STROKE_WIDTH,
      MAX_STROKE_WIDTH,
      defaults.strokeWidth,
    ),
    fillOpacity: readNumber(
      source.fillOpacity,
      MIN_FILL_OPACITY,
      MAX_FILL_OPACITY,
      defaults.fillOpacity,
    ),
    // A form with no lit tips cannot be given them by asking: the accent is a
    // piece of geometry that only exists for the forms in the engine's table.
    // Not gated on the form any more: every form can carry a lit peak, and
    // the table only decides where the switch starts. Gating here threw away
    // a choice somebody had already made.
    accents: readBoolean(source.accents, hasGraphAccent(style)),
    accentFilled: readBoolean(source.accentFilled, defaults.accentFilled),
    connectingLine: readBoolean(source.connectingLine, defaults.connectingLine),
    accentBehind: readBoolean(source.accentBehind, defaults.accentBehind),
    gap: readNumber(source.gap, MIN_BAR_GAP, MAX_BAR_GAP, defaults.gap),
    accentStyle: isAccentStyle(source.accentStyle)
      ? source.accentStyle
      : defaults.accentStyle,
    accentWidth: readNumber(
      source.accentWidth,
      MIN_ACCENT_WIDTH,
      MAX_ACCENT_WIDTH,
      defaults.accentWidth,
    ),
    glow: readNumber(source.glow, MIN_GLOW, MAX_GLOW, defaults.glow),
    border: readBoolean(source.border, defaults.border),
    borderWidth: readNumber(
      source.borderWidth,
      MIN_BORDER_WIDTH,
      MAX_BORDER_WIDTH,
      defaults.borderWidth,
    ),
    texture: isFillTexture(source.texture) ? source.texture : defaults.texture,
    // Dropped separately from the choice, so a look saved with a picture and
    // then switched back to a plain pattern still has its picture when it is
    // switched again — and a stored string that is not one this app wrote
    // never reaches an `Image`.
    textureImage: isTextureImage(source.textureImage)
      ? source.textureImage
      : undefined,
    textureFit: isTextureFit(source.textureFit)
      ? source.textureFit
      : defaults.textureFit,
    textureSize: Math.round(
      readNumber(
        source.textureSize,
        MIN_TEXTURE_SIZE,
        MAX_TEXTURE_SIZE,
        defaults.textureSize,
      ),
    ),
    patternSize: Math.round(
      readNumber(
        source.patternSize,
        MIN_PATTERN_SIZE,
        MAX_PATTERN_SIZE,
        defaults.patternSize,
      ),
    ),
    textureMotion: readBoolean(source.textureMotion, defaults.textureMotion),
    channels: isGraphChannels(source.channels)
      ? source.channels
      : defaults.channels,
    ...readGraphFinish(source),
  };
};

const isGraphStyle = (value: unknown): value is GraphStyle =>
  typeof value === 'string' && GRAPH_STYLES.includes(value as GraphStyle);

const isAccentStyle = (value: unknown): value is AccentStyle =>
  typeof value === 'string' && ACCENT_STYLES.includes(value as AccentStyle);

const isGraphPalette = (value: unknown): value is GraphPalette =>
  typeof value === 'string' && GRAPH_PALETTES.includes(value as GraphPalette);

/**
 * The longest a name may be.
 *
 * The picker's trigger is sized for "Mirrored ridge · Rainbow" and the menu for
 * a little more; a name past this ellipsises in both, which makes two looks
 * with the same first thirty characters indistinguishable in the one place they
 * have to be told apart.
 */
export const MAX_LOOK_NAME_LENGTH = 32;

/**
 * Trimmed, collapsed, and short enough to read in the picker.
 *
 * Newlines are stripped rather than trimmed because a name is pasted as often
 * as it is typed, and one containing a line break renders as a blank row.
 */
export const normalizeLookName = (name: string): string =>
  name.replace(/\s+/g, ' ').trim().slice(0, MAX_LOOK_NAME_LENGTH);

let idCounter = 0;

/**
 * An id that will not collide with another made in the same millisecond.
 *
 * Deliberately not `crypto.randomUUID`: this runs under jsdom in the unit tests
 * as well as in Electron, and the point of the id is only to be unique within
 * one user's list of at most fifty.
 */
export const createCustomLookId = (): string => {
  idCounter += 1;
  return `${CUSTOM_LOOK_PREFIX}${Date.now().toString(36)}-${idCounter.toString(
    36,
  )}-${Math.floor(Math.random() * 0xffffff).toString(36)}`;
};

/**
 * One stored entry, or `null` if it cannot be made into a look.
 *
 * A missing id or an unrecognised form are the two failures that cannot be
 * repaired by clamping — an id is how the selection points at it, and a form is
 * the geometry itself. Everything else has a defensible default, so a look with
 * a nonsense release time is loaded with a sensible one rather than discarded:
 * losing somebody's saved look over a number is a worse outcome than drawing it
 * slightly differently from how they left it.
 */
export const normalizeCustomLook = (raw: unknown): ICustomLook | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const source = raw as Record<string, unknown>;
  const id = typeof source.id === 'string' ? source.id : '';
  if (!id || !isCustomLookId(id)) {
    return null;
  }
  // A look made from a form taken out of the app keeps its name and colours
  // and draws as the Analyzer, from the Analyzer's own settings: the numbers
  // it was tuned with were the removed drawing's (`removedGraphStyles.ts`).
  const removed = isRemovedGraphStyle(source.style);
  // Pulled out before the guard rather than after it, so the narrowing lands on
  // a plain local. A type guard applied to an index-signature property does not
  // survive being destructured out of it afterwards.
  const style = removed ? REMOVED_STYLE_FALLBACK : source.style;
  if (!isGraphStyle(style)) {
    return null;
  }
  const storedTuning = removed ? undefined : source.tuning;
  const name =
    typeof source.name === 'string' ? normalizeLookName(source.name) : '';
  const palette = isGraphPalette(source.palette) ? source.palette : 'signal';
  // A look drawn in one colour is read as that colour: under Auto on a form
  // painted flat, points kept from a gradient would otherwise rewrite
  // `colours` from themselves and lose the colour somebody picked.
  const stops = isFlatLook(style, palette)
    ? []
    : normalizeLookStops(source.stops, palette);
  if (stops.length) {
    return {
      id,
      name: name || GRAPH_STYLE_LABELS[style],
      style,
      palette,
      tuning: normalizeTuning(storedTuning, style),
      // Worked out again rather than trusted: the points are the gradient,
      // and `colours` is only what an older version is shown of it.
      colours: legacyColoursFromStops(stops),
      stops,
    };
  }
  return {
    id,
    // A look with no name is still a look; naming it after the form it came
    // from is more use than dropping it or showing an empty row.
    name: name || GRAPH_STYLE_LABELS[style],
    style,
    palette,
    tuning: normalizeTuning(storedTuning, style),
    // Looks saved before palettes were colourable have no stops at all, which
    // is exactly the value that means "the palette's own" — so they keep
    // drawing as they did.
    colours: normalizeLookColours(source.colours, palette),
  };
};

/**
 * Everything readable in the stored list.
 *
 * Never throws. Storage holds whatever was last written there, which after a
 * crash, a downgrade or a hand edit may be truncated JSON — and a visualiser
 * setting is not worth failing to start the graph over.
 */
export const parseCustomLooks = (json: string | null): ICustomLook[] => {
  if (!json) {
    return [];
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  const looks: ICustomLook[] = [];
  const seen = new Set<string>();
  raw.forEach((entry) => {
    const look = normalizeCustomLook(entry);
    // Duplicate ids would give the picker two rows that select each other.
    if (look && !seen.has(look.id) && looks.length < MAX_CUSTOM_LOOKS) {
      seen.add(look.id);
      looks.push(look);
    }
  });
  return looks;
};

export const serializeCustomLooks = (looks: readonly ICustomLook[]): string =>
  JSON.stringify(looks);

/**
 * A new look, starting from where the given form already is.
 *
 * Starting from the form's own settings rather than from the middle of every
 * slider is what makes the panel feel like an adjustment: open it on Bars and
 * the first thing shown is Bars, unchanged, and every move from there is
 * visibly the user's.
 */
export const createDraftLook = (
  style: GraphStyle,
  palette: GraphPalette,
  name = '',
): ICustomLook => ({
  id: createCustomLookId(),
  name,
  style,
  palette,
  tuning: getDefaultTuning(style),
  colours: [],
});

/**
 * The look with these points as its gradient, and `colours` worked out from
 * them for older versions. No points is back to the window's colours.
 */
export const withLookStops = (
  look: ICustomLook,
  stops: readonly ILookStop[],
): ICustomLook =>
  stops.length
    ? { ...look, stops: [...stops], colours: legacyColoursFromStops(stops) }
    : { ...look, stops: undefined, colours: [] };

/**
 * A gradient saved before points existed, as its points: evenly spaced, so
 * they draw exactly the colours they came from. One colour or none is not a
 * gradient.
 */
const gradientStopsOf = (colours: readonly string[]): ILookStop[] =>
  colours.length >= MIN_LOOK_STOPS ? lookStopsFromColours(colours) : [];

/**
 * The draft's colours as they stand under another palette.
 *
 * - Between two gradients (Frequency, Level, Heat, Auto on a form it paints
 *   as one), nothing moves: the same points, the same `colours`.
 * - Into one colour (Flat, or Auto on a form it paints flat) the gradient
 *   stays in `stops` and `colours` becomes its first colour, the one a
 *   gradient read as Flat has always been cut to (`getMaxLookColours`); a
 *   gradient saved before points existed is turned into its points first,
 *   which draw exactly the same, so that it can come back too.
 * - Out of one colour, those points come back. With none — the gradient was
 *   never touched — the look follows the window's colours, as it did before
 *   the change (`windowInk.ts`); the flat colour is not stretched into a
 *   gradient of one.
 *
 * What is saved of a flat look is its colour alone (`lookToKeep`): the
 * gradient waits in the draft, for as long as the editor is open.
 */
const carryLookColours = (
  draft: ICustomLook,
  style: GraphStyle,
  palette: GraphPalette,
): ICustomLook => {
  const next = { ...draft, style, palette };
  const wasFlat = isFlatLook(draft.style, draft.palette);
  const isFlat = isFlatLook(style, palette);
  if (wasFlat === isFlat) {
    return next;
  }
  if (!isFlat) {
    return withLookStops(next, draft.stops ?? []);
  }
  const stops = draft.stops?.length
    ? draft.stops
    : gradientStopsOf(draft.colours);
  return stops.length
    ? { ...next, stops, colours: lookRampFromStops(stops).slice(0, 1) }
    : { ...next, stops: undefined, colours: draft.colours.slice(0, 1) };
};

/**
 * What a flat look is kept as, in the list and in a file: its one colour.
 * The gradient `carryLookColours` held for it is the editor's, and a look
 * file carrying a gradient its own drawing never shows would hand it to
 * whoever opens that file (`normalizeCustomLook` reads a flat look without
 * one in any case).
 */
export const lookToKeep = (look: ICustomLook): ICustomLook =>
  isFlatLook(look.style, look.palette) && look.stops
    ? { ...look, stops: undefined }
    : look;

/**
 * The same look, recoloured for a different palette.
 *
 * Only how the colours are applied changes; the member's colours stay theirs
 * (session 0, 2026-11-28, deciding a question the gradient points raised on
 * 11-26). Their gradient goes from Frequency to Level to Heat exactly as they
 * left it, points and positions, because picking a gradient and choosing
 * what it runs along are two decisions, and the second used to throw the
 * first away. The form and its tuning are untouched — a change of colouring,
 * not of shape. See `carryLookColours` for Flat and Auto.
 */
export const recolourDraftLook = (
  draft: ICustomLook,
  palette: GraphPalette,
): ICustomLook =>
  draft.palette === palette
    ? draft
    : carryLookColours(draft, draft.style, palette);

/** Whether `look` draws its form exactly as FluidEQ ships it. */
export const isOriginalLook = (look: ICustomLook): boolean => {
  const original = getDefaultTuning(look.style);
  return (
    look.colours.length === 0 &&
    !look.stops?.length &&
    look.tuning.textureImage === undefined &&
    (Object.keys(original) as (keyof ILookTuning)[]).every(
      (setting) => look.tuning[setting] === original[setting],
    )
  );
};

/**
 * A name for a copy that tells it from the rest: `name`, or with the first
 * number after it that none of `taken` has, inside the length a name has.
 */
export const lookCopyName = (
  name: string,
  taken: readonly string[],
): string => {
  const used = new Set(taken.map((one) => one.toLowerCase()));
  if (!used.has(name.toLowerCase())) {
    return name;
  }
  const numbered = (number: number): string => {
    const end = ` ${number}`;
    const next = `${name
      .slice(0, MAX_LOOK_NAME_LENGTH - end.length)
      .trimEnd()}${end}`;
    return used.has(next.toLowerCase()) ? numbered(number + 1) : next;
  };
  return numbered(2);
};

/**
 * The version of the look file format.
 *
 * Written into every export and read back on import. It is one number and it
 * costs nothing now; without it, the first change to the shape of a look turns
 * every file anybody has shared into something that has to be guessed at.
 *
 * A reader older than the file it is given cannot be trusted to understand it,
 * so it declines rather than importing half of one.
 */
export const LOOK_FILE_SCHEMA = 1;

/** What a `.fluideq-look.json` file holds. */
export interface ILookFile {
  schema: number;
  /** Informational. The app that wrote it, for anybody reading one by hand. */
  app: string;
  looks: readonly ICustomLook[];
}

/**
 * Looks as a file somebody can send to somebody else.
 *
 * Indented, because the whole point of a text format is that it can be opened
 * and read — and a look is a couple of dozen values, not a database. The cost
 * of the whitespace is nothing against being able to see what you are sharing.
 */
export const serializeLookFile = (looks: readonly ICustomLook[]): string =>
  `${JSON.stringify(
    {
      schema: LOOK_FILE_SCHEMA,
      app: PRODUCT_NAME,
      looks,
    } satisfies ILookFile,
    null,
    2,
  )}\n`;

/**
 * Everything readable in a look file, or empty if it is not one.
 *
 * Never throws. This is a file chosen from a disk by a person, which means it
 * is as likely to be a screenshot they misclicked as a look — and the answer to
 * that is a message saying nothing was found, not a stack trace.
 *
 * Every look still goes through `normalizeCustomLook`, so a hand-edited file
 * gets exactly the same clamping and validation as the stored list. A file is
 * no more trustworthy than local storage; it is rather less.
 */
export const parseLookFile = (json: string): ICustomLook[] => {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!raw || typeof raw !== 'object') {
    return [];
  }
  const file = raw as Partial<ILookFile>;
  // A newer file than this build understands. Better to say so than to import
  // the parts that happen to still parse and leave somebody with a look that
  // quietly lost whatever the new version added.
  if (typeof file.schema !== 'number' || file.schema > LOOK_FILE_SCHEMA) {
    return [];
  }
  if (!Array.isArray(file.looks)) {
    return [];
  }
  const looks: ICustomLook[] = [];
  const seen = new Set<string>();
  file.looks.forEach((entry) => {
    const look = normalizeCustomLook(entry);
    if (look && !seen.has(look.id) && looks.length < MAX_CUSTOM_LOOKS) {
      seen.add(look.id);
      looks.push(look);
    }
  });
  return looks;
};

/** A filename that survives being saved on any of the three platforms. */
export const toLookFileName = (name: string): string =>
  `${
    name
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'look'
  }.fluideq-look.json`;

export const resolveBuiltInLook = (look: IGraphLook): IResolvedLook => ({
  id: look.id,
  label: look.label,
  style: look.style,
  palette: look.palette,
  tuning: getDefaultTuning(look.style),
  colours: [],
  isCustom: false,
});

export const resolveCustomLook = (look: ICustomLook): IResolvedLook => ({
  id: look.id,
  label: look.name,
  style: look.style,
  palette: look.palette,
  tuning: look.tuning,
  // The drawing reads an evenly spaced ramp everywhere; with points it is
  // the ramp that retraces them exactly (`lookRampFromStops`). A flat look
  // draws its one colour; points beside it are a gradient the editor is
  // keeping for when it is a gradient again (`carryLookColours`).
  colours:
    look.stops?.length && !isFlatLook(look.style, look.palette)
      ? lookRampFromStops(look.stops)
      : look.colours,
  isCustom: true,
});
