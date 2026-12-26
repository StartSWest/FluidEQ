/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  CONTROLS_SCHEMA,
  LAMP_FACES,
  LAYER_WHEN,
  POWER_WHEN,
  type IKnobLayer,
  type IKnobMarks,
  type IKnobRecipe,
  type IKnobRing,
  type IKnobStroke,
  type ILampShape,
  type IPowerRecipe,
  type ISliderFill,
  type ISliderRail,
  type ISliderRecipe,
  type ISliderScale,
  type TAcross,
  type TControlColour,
  type TControlsRead,
} from './controlsPack';
import {
  MAX_LAYERS,
  MAX_STOPS,
  MAX_STROKES,
  isRecord,
  layersOf,
  numberIn,
  oneOf,
  parseControlColour,
  parseLayer,
} from './controlsPackParts';
import readKnobTurned from './knobTurnedRead';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import readSliderPanel from './sliderPanelRead';

// The reader of a knobs-and-sliders pack (`controlsPack.ts` says the format
// and how forward-compatibly it is read): a knob, the power key it brings,
// and a handle.

const parseKnobLayer = (
  value: unknown,
  pictures: Record<string, string>,
): IKnobLayer | undefined => {
  const layer = parseLayer(value, pictures, LAYER_WHEN);
  if (layer === undefined || !isRecord(value)) {
    return undefined;
  }
  const turn = oneOf(value.turn, ['still', 'value'] as const, 'still');
  const light = oneOf(value.light, ['steady', 'value'] as const, 'steady');
  const place = oneOf(value.place, ['over', 'under'] as const, 'over');
  // A shape whose light cannot be drawn would show the shape's own picture,
  // a silhouette never meant to be seen: the layer is dropped.
  const shade =
    typeof value.shade === 'string' && pictures[value.shade] !== undefined
      ? value.shade
      : undefined;
  if (
    turn === undefined ||
    light === undefined ||
    place === undefined ||
    (value.shade !== undefined && shade === undefined)
  ) {
    return undefined;
  }
  return {
    ...layer,
    turn,
    light,
    place,
    ...(shade === undefined ? {} : { shade }),
  };
};

/**
 * A lamp's picture: dropped when its picture is not in the pack or its size
 * is out of bounds, and the lamps are drawn as stretches of the line.
 */
const parseLampShape = (
  value: unknown,
  pictures: Record<string, string>,
): ILampShape | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const picture =
    typeof value.picture === 'string' && pictures[value.picture] !== undefined
      ? value.picture
      : undefined;
  // From a speck to a third of the dial: wider would cover the body.
  const size = numberIn(value.size, 0.4, 24);
  const face = oneOf(value.face, LAMP_FACES, 'out');
  return picture === undefined || size === undefined || face === undefined
    ? undefined
    : { picture, size, face };
};

const parseStroke = (
  value: unknown,
  pictures: Record<string, string>,
): IKnobStroke | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  // As wide as a glow round the ring may be: the neon knob's widest is 12.5.
  const width = numberIn(value.width, 0.2, 16);
  const colour = parseControlColour(value.colour);
  const opacity = numberIn(value.opacity, 0, 1, 1);
  const ends = oneOf(value.ends, ['round', 'butt'] as const, 'round');
  if (
    width === undefined ||
    colour === undefined ||
    opacity === undefined ||
    ends === undefined
  ) {
    return undefined;
  }
  const r = numberIn(value.r, 4, 36);
  if (value.r !== undefined && r === undefined) {
    return undefined;
  }
  const stroke = {
    width,
    colour,
    opacity,
    ends,
    ...(r === undefined ? {} : { r }),
  };
  if (value.lamps === undefined) {
    return stroke;
  }
  const count = isRecord(value.lamps)
    ? numberIn(value.lamps.count, 2, 64)
    : undefined;
  const fill = isRecord(value.lamps)
    ? numberIn(value.lamps.fill, 0.01, 0.95)
    : undefined;
  if (
    !isRecord(value.lamps) ||
    count === undefined ||
    fill === undefined ||
    !Number.isInteger(count)
  ) {
    return undefined;
  }
  // What only adorns the lamps is left out when unreadable: they still light.
  const to =
    value.lamps.to === undefined
      ? undefined
      : parseControlColour(value.lamps.to);
  const lift =
    value.lamps.lift === undefined
      ? undefined
      : numberIn(value.lamps.lift, 0, 1);
  const shape = parseLampShape(value.lamps.shape, pictures);
  return {
    ...stroke,
    lamps: {
      count,
      fill,
      ...(to === undefined ? {} : { to }),
      ...(lift === undefined ? {} : { lift }),
      ...(shape === undefined ? {} : { shape }),
    },
  };
};

const strokesOf = (
  value: unknown,
  pictures: Record<string, string>,
): IKnobStroke[] =>
  Array.isArray(value)
    ? value
        .slice(0, MAX_STROKES)
        .map((stroke) => parseStroke(stroke, pictures))
        .filter((stroke): stroke is IKnobStroke => stroke !== undefined)
    : [];

const parseRing = (
  value: unknown,
  pictures: Record<string, string>,
): IKnobRing | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const r = numberIn(value.r, 4, 36);
  const track = strokesOf(value.track, pictures);
  const strokes = strokesOf(value.value, pictures);
  return r === undefined || (track.length === 0 && strokes.length === 0)
    ? undefined
    : { r, track, value: strokes };
};

const parseMarks = (value: unknown): IKnobMarks | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const r = numberIn(value.r, 4, 36);
  const size = numberIn(value.size, 0.2, 4);
  const colour = parseControlColour(value.colour);
  return r === undefined || size === undefined || colour === undefined
    ? undefined
    : { r, size, colour };
};

const parseKnob = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse,
): IKnobRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const layers = Array.isArray(value.layers)
    ? value.layers
        .slice(0, MAX_LAYERS)
        .map((layer) => parseKnobLayer(layer, pictures))
        .filter((layer): layer is IKnobLayer => layer !== undefined)
    : [];
  const turned = readKnobTurned(
    value.turned,
    Array.isArray(value.layers)
      ? parseKnobLayer(value.layers[0], pictures)
      : undefined,
    pictures,
    refuse,
  );
  const ring = parseRing(value.ring, pictures);
  const marks = parseMarks(value.marks);
  // A knob with nothing to turn is not a knob: dropped, and the app's own drawn.
  if (layers.length === 0 && ring === undefined) {
    return undefined;
  }
  return {
    layers,
    ...(turned === undefined ? {} : { turned }),
    ...(ring === undefined ? {} : { ring }),
    ...(marks === undefined ? {} : { marks }),
  };
};

const parseOnOff = (
  value: unknown,
): { off: TControlColour; on: TControlColour } | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const off = parseControlColour(value.off);
  const on = parseControlColour(value.on);
  return off === undefined || on === undefined ? undefined : { off, on };
};

const parsePower = (
  value: unknown,
  pictures: Record<string, string>,
): IPowerRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const layers = layersOf(value.layers, pictures, POWER_WHEN);
  if (layers.length === 0) {
    return undefined;
  }
  const colours = parseOnOff(value.ring);
  const width = isRecord(value.ring)
    ? numberIn(value.ring.width, 0, 6, 2)
    : undefined;
  const glyph = parseOnOff(value.glyph);
  return {
    layers,
    ...(colours === undefined || width === undefined
      ? {}
      : { ring: { width, ...colours } }),
    ...(glyph === undefined ? {} : { glyph }),
  };
};

const parseAcross = (value: unknown): TAcross | undefined => {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_STOPS) {
    return undefined;
  }
  const stops = value.flatMap((stop: unknown): TAcross => {
    if (!Array.isArray(stop) || stop.length !== 2) {
      return [];
    }
    const colour = parseControlColour(stop[0]);
    const at = numberIn(stop[1], 0, 100);
    return colour === undefined || at === undefined ? [] : [[colour, at]];
  });
  // One unreadable stop refuses the strip: a skipped stop would move the rest.
  return stops.length === value.length ? stops : undefined;
};

const parseRail = (value: unknown): ISliderRail | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const width = numberIn(value.width, 0.5, 16);
  const face = parseAcross(value.face);
  if (width === undefined || face === undefined) {
    return undefined;
  }
  const edgeWidth = isRecord(value.edge)
    ? numberIn(value.edge.width, 0.5, 3, 1)
    : undefined;
  const edgeColour = isRecord(value.edge)
    ? parseControlColour(value.edge.colour)
    : undefined;
  return edgeWidth === undefined || edgeColour === undefined
    ? { width, face }
    : { width, face, edge: { width: edgeWidth, colour: edgeColour } };
};

const parseFill = (value: unknown): ISliderFill | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const width = numberIn(value.width, 0.5, 16);
  const face = parseAcross(value.face);
  return width === undefined || face === undefined
    ? undefined
    : { width, face };
};

const parseReach = (
  value: unknown,
): { long: number; mid: number; short: number } | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const long = numberIn(value.long, 0, 20);
  const mid = numberIn(value.mid, 0, 20);
  const short = numberIn(value.short, 0, 20);
  return long === undefined || mid === undefined || short === undefined
    ? undefined
    : { long, mid, short };
};

const parseStrength = (
  value: unknown,
): { long: number; mid: number; short: number } | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const long = numberIn(value.long, 0, 1);
  const mid = numberIn(value.mid, 0, 1);
  const short = numberIn(value.short, 0, 1);
  return long === undefined || mid === undefined || short === undefined
    ? undefined
    : { long, mid, short };
};

/** Each figure of a scale on its own: one the app cannot read leaves the app's own in its place. */
const parseScale = (value: unknown): ISliderScale | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const scale: ISliderScale = {};
  const reach = parseReach(value.reach);
  const reachRight = parseReach(value.reachRight);
  const clear = numberIn(value.clear, 0, 24);
  const thick = numberIn(value.thick, 0.5, 4);
  const colour = parseControlColour(value.colour);
  const strength = parseStrength(value.strength);
  if (reach) {
    scale.reach = reach;
  }
  if (reachRight) {
    scale.reachRight = reachRight;
  }
  if (clear !== undefined) {
    scale.clear = clear;
  }
  if (thick !== undefined) {
    scale.thick = thick;
  }
  if (colour !== undefined) {
    scale.colour = colour;
  }
  if (strength) {
    scale.strength = strength;
  }
  if (isRecord(value.zero)) {
    const width = numberIn(value.zero.width, 2, 48);
    const height = numberIn(value.zero.height, 0.5, 6);
    const zeroClear = numberIn(value.zero.clear, 0, 24);
    const zeroColour =
      value.zero.colour === undefined
        ? undefined
        : parseControlColour(value.zero.colour);
    if (
      width !== undefined &&
      height !== undefined &&
      zeroClear !== undefined
    ) {
      scale.zero = {
        width,
        height,
        clear: zeroClear,
        ...(zeroColour === undefined ? {} : { colour: zeroColour }),
      };
    }
  }
  return Object.keys(scale).length > 0 ? scale : undefined;
};

const parseSlider = (
  value: unknown,
  pictures: Record<string, string>,
): ISliderRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const box = oneOf(value.box, ['round', 'rect'] as const);
  const reach = numberIn(value.reach, 1, 1.6, 1);
  const cap = layersOf(value.cap, pictures, LAYER_WHEN);
  // A handle that cannot be seen is not drawn: the app's own is.
  if (box === undefined || reach === undefined || cap.length === 0) {
    return undefined;
  }
  const rail = parseRail(value.rail);
  const fill = parseFill(value.fill);
  const scale = parseScale(value.scale);
  const panel = readSliderPanel(value.panel);
  return {
    box,
    reach,
    cap,
    ...(rail === undefined ? {} : { rail }),
    ...(fill === undefined ? {} : { fill }),
    ...(scale === undefined ? {} : { scale }),
    ...(panel === undefined ? {} : { panel }),
  };
};

/**
 * A `controls` pack's recipe, or why it cannot be worn: a newer schema than
 * this app reads, or nothing in it this app can draw. A power key comes
 * only with a knob: the knob worn says which switch is drawn.
 */
const readControlsRecipe = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): TControlsRead => {
  if (!isRecord(value)) {
    return { ok: false, reason: 'controls' };
  }
  const schema = numberIn(value.schema, 1, Number.MAX_SAFE_INTEGER, 1);
  if (schema === undefined || schema > CONTROLS_SCHEMA) {
    return { ok: false, reason: 'schema' };
  }
  const knob = parseKnob(value.knob, pictures, refuse);
  const slider = parseSlider(value.slider, pictures);
  const power = knob ? parsePower(value.power, pictures) : undefined;
  if (knob === undefined && slider === undefined) {
    return { ok: false, reason: 'controls' };
  }
  return {
    ok: true,
    recipe: {
      ...(knob === undefined ? {} : { knob }),
      ...(power === undefined ? {} : { power }),
      ...(slider === undefined ? {} : { slider }),
    },
  };
};

export default readControlsRecipe;
