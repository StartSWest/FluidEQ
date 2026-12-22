/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISurface } from './lookPack';
import type { TLookColour } from './lookPackColour';

/**
 * A KNOB, A SLIDER HANDLE AND A POWER KEY, AS A STORE PACK DRAWS THEM
 * (Ivan, 2026-12-12: "also sliders and knobs we need them on store", "the
 * basic ones stay", "prepare the app so I can publish more sliders and it
 * will work with installed apps on the users machine"). The app keeps its
 * own knob and its two handles; every other look is a `controls` pack
 * (`lookPack.ts`) the app draws with one drawer, from data alone.
 *
 * So a control here is pictures and numbers, never a drawing of its own:
 *
 *   - Layers: a picture from the pack, placed in the control's box by
 *     shares of it, drawn as it is or as a stencil filled with a colour,
 *     for a dark window, a light one or both, in some states or all. A
 *     knob's layer may turn with the value (drawn pointing straight up, at
 *     the middle of the travel) or light with it.
 *   - A knob's ring: strokes of colour round the travel and along the
 *     value, and its marks, all numbers.
 *   - A handle's box (the round one's or the fader cap's, so nothing round
 *     it moves), how far the hand reaches past it, its rail, its fill and
 *     the scale beside it, all numbers.
 *
 * Read forward-compatibly, as the rest of a pack is: a field this app does
 * not know is ignored, a layer it cannot draw is dropped, a part with
 * nothing left to draw is dropped, and only a newer `schema` refuses the
 * recipe, raised only when an older app would draw a pack wrong rather than
 * draw less of it.
 */

export const CONTROLS_SCHEMA = 1;

/**
 * Beyond the pack's own colours: the window's accent, the band's own colour
 * on a slider, and the window's second colour (the accent where it has none).
 */
export const CONTROL_COLOURS = ['accent', 'band', 'second'] as const;
export type TControlRole = (typeof CONTROL_COLOURS)[number];

/** A control's colour: a pack's, or one of the control's own, worked out or mixed as a pack's may be. */
export type TControlColour =
  | TLookColour
  | TControlRole
  | {
      from: TControlRole;
      l: number;
      c: number;
      min: number;
      max: number;
    }
  | {
      mix: TControlColour;
      share: number;
      over: TControlColour | 'transparent';
    };

/** When a layer shows. A power key's layers also say on or off. */
export const LAYER_WHEN = ['always', 'rest', 'hover', 'held'] as const;
export const POWER_WHEN = ['always', 'off', 'on', 'hover'] as const;
export type TLayerWhen = (typeof LAYER_WHEN)[number];
export type TPowerWhen = (typeof POWER_WHEN)[number];

/** One picture in a control's box. */
export interface IControlLayer<TWhen extends string = TLayerWhen> {
  picture: string;
  /** Its centre and its size, as shares of the control's box. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** The picture as a stencil, filled with this; unset, drawn as it is. */
  paint?: TControlColour;
  /**
   * `add`: a stencil's colour is added to what lies under it, as light is.
   * A picture drawn with the colour at black, and the colour's share added
   * over it, is the picture in any colour: its gloss stays over the colour
   * and its shading in it, which a flat fill cannot keep.
   */
  blend?: 'add';
  opacity: number;
  /** For a dark window or a light one only; unset, both. */
  window?: 'dark' | 'light';
  when: TWhen;
}

/** A knob's layer may turn with its value, or light with it. */
export interface IKnobLayer extends IControlLayer {
  /** `value`: turned by the value, drawn pointing straight up at the middle of the travel. */
  turn: 'still' | 'value';
  /** `value`: as opaque as the value is far along its travel. */
  light: 'steady' | 'value';
  /** `under`: under the ring's strokes, as a well the value lights inside; `over`, above them. */
  place: 'over' | 'under';
  /**
   * A picture of the light this layer is filled with, its own picture then
   * its shape alone: the shape turns with the value and its light stays,
   * as a grip turning under a lamp.
   */
  shade?: string;
}

/** How a lamp's picture faces: its top out from the knob's centre, or upright as printed words are. */
export const LAMP_FACES = ['out', 'up'] as const;
export type TLampFace = (typeof LAMP_FACES)[number];

/** A lamp drawn as a picture: which, how big, and which way it faces. */
export interface ILampShape {
  picture: string;
  /** Its square's side, in the knob's 72-unit box. */
  size: number;
  face: TLampFace;
}

/** A line round the knob's travel or along its value. */
export interface IKnobStroke {
  width: number;
  colour: TControlColour;
  opacity: number;
  ends: 'round' | 'butt';
  /**
   * Cut into this many lamps standing at even steps from the travel's start
   * to its end, as a printed scale's marks stand, each this share of a step
   * long; unset, one line.
   */
  lamps?: {
    count: number;
    fill: number;
    /** The colour the lit lamps run to along the travel, from the stroke's own. */
    to?: TControlColour;
    /** How far towards white the lamp the dial points at is lifted, 0 to 1. */
    lift?: number;
    /**
     * Each lamp drawn as a picture of the pack's instead of a stretch of
     * the line (Ivan, 2026-12-16: "can be dots and any thing ... I don't
     * want it to be limited"): a pip, a hexagon, a suit, a rivet, a pixel,
     * filled with the stroke's colour as a stencil, centred on its step.
     * An app that reads no shapes draws the stretches, so `fill` still says
     * how long those are.
     */
    shape?: ILampShape;
  };
  /** Its own radius, in the knob's 72-unit box; unset, the ring's. */
  r?: number;
}

export interface IKnobRing {
  /** The ring's radius, in the knob's 72-unit box. */
  r: number;
  track: IKnobStroke[];
  value: IKnobStroke[];
}

export interface IKnobMarks {
  r: number;
  size: number;
  colour: TControlColour;
}

/**
 * A BODY THAT TURNS UNDER A LIGHT THAT DOES NOT (Ivan, 2026-12-22: "arregla
 * los botones: el cuerpo gira, no la luz"). A picture that is turned takes
 * its highlights and its shadow round with it, so a fluted or knurled body
 * was drawn still and only its mark moved. Here one picture holds the body
 * at even steps through ONE of its flutes, side by side, each lit from the
 * same place; the body repeats, so those few steps are every angle there is
 * (20 to 60 KB for a knob).
 */
export interface IKnobTurned {
  picture: string;
  /** How many steps the picture holds, left to right. */
  frames: number;
  /** One flute, in degrees: what the steps go through together. */
  period: number;
}

export interface IKnobRecipe {
  layers: IKnobLayer[];
  /**
   * The body turned, drawn where the first layer stands and in its place. An
   * app from before this draws that layer, the same body standing still.
   */
  turned?: IKnobTurned;
  ring?: IKnobRing;
  marks?: IKnobMarks;
}

/** FluidEQ's own switch, as the knob that brings it draws it. */
export interface IPowerRecipe {
  layers: IControlLayer<TPowerWhen>[];
  /**
   * The ring the switch keeps for its state: off, and on. A width of 0 is
   * a key whose pictures draw its ring themselves.
   */
  ring?: { width: number; off: TControlColour; on: TControlColour };
  /** The sign's colour: off, and on. */
  glyph?: { off: TControlColour; on: TControlColour };
}

/** A strip of colours across a rail or its fill, left to right. */
export type TAcross = [TControlColour, number][];

export interface ISliderRail {
  width: number;
  face: TAcross;
  edge?: { width: number; colour: TControlColour };
}

export interface ISliderFill {
  width: number;
  face: TAcross;
}

/** The marks beside an EQ band's slider, and its mark at 0 dB, in pixels. */
export interface ISliderScale {
  reach?: { long: number; mid: number; short: number };
  reachRight?: { long: number; mid: number; short: number };
  clear?: number;
  thick?: number;
  colour?: TControlColour;
  /** How strong each kind of mark is, 0 to 1. */
  strength?: { long: number; mid: number; short: number };
  zero?: {
    width: number;
    height: number;
    clear: number;
    colour?: TControlColour;
  };
}

/**
 * How the lines between the bands are drawn: one line, two (an engraved
 * double rule), a groove cut into the face (a dark line with a lit one
 * beside it), or none at all.
 */
export const DIVIDER_STYLES = ['line', 'double', 'groove', 'none'] as const;
export type TDividerStyle = (typeof DIVIDER_STYLES)[number];

/** The typeface a legend is printed in: the window's own, or its fixed-width one. */
export const LEGEND_TYPES = ['sans', 'mono'] as const;
export type TLegendType = (typeof LEGEND_TYPES)[number];

/** Printed words on the panel: their ink, and how they are set. */
export interface IPanelLegend {
  colour?: TControlColour;
  type?: TLegendType;
  /** Set in capitals, as gear prints its legends. */
  caps?: boolean;
}

/**
 * The whole panel the sliders stand in, as a piece of gear draws it (Ivan,
 * 2026-12-14: "the slider theme really change including the dividers so
 * they can match real devices"): its face, the lines between the bands, the
 * dB numbers, the frequency labels over the bands and the readouts under
 * them. Every part is the pack's to bring or leave out; one left out is the
 * app's own. The rail, the fill and the marks beside the rail are already
 * the slider's (`rail`, `fill`, `scale`).
 */
export interface ISliderPanel {
  /**
   * The device's face, drawn whole: unlike `pane`, no veil of the window's
   * colour over it, since the pack brings the inks its words are printed in.
   */
  face?: ISurface;
  dividers?: {
    style: TDividerStyle;
    colour?: TControlColour;
    /** A second colour: a groove's lit side. */
    light?: TControlColour;
    /** Each line's width, in pixels. */
    width?: number;
  };
  /** The dB numbers beside the first band, and the 0 among them. */
  numbers?: IPanelLegend & { zero?: TControlColour };
  /** The frequency over each band, and a printed plate behind it. */
  labels?: IPanelLegend & { plate?: TControlColour };
  /** The level under each band, and the display window it is read in. */
  readouts?: IPanelLegend & {
    window?: TControlColour;
    edge?: TControlColour;
  };
  /**
   * The panel on a dark window and on a light one (Ivan, 2026-12-14, a face
   * for each, as a plate has: one face in one brightness laid a dark slab
   * under a light window's plate, or a pale one under a dark window's). A
   * part a side gives stands over the panel's own on that window; one it
   * leaves out is the panel's own. An app that reads no sides draws the
   * panel's own parts on both windows, as before.
   */
  dark?: TSliderPanelSide;
  light?: TSliderPanelSide;
}

/** The panel's parts on one brightness of window: all of them but its sides. */
export type TSliderPanelSide = Omit<ISliderPanel, 'dark' | 'light'>;

/** Which brightness of window a panel's side is drawn on. */
export const PANEL_SIDES = ['dark', 'light'] as const;
export type TPanelSide = (typeof PANEL_SIDES)[number];

export interface ISliderRecipe {
  /** Which of the app's two handles' boxes the cap stands in. */
  box: 'round' | 'rect';
  /** How far past its box, along the travel, the hand may hold it. */
  reach: number;
  cap: IControlLayer[];
  rail?: ISliderRail;
  fill?: ISliderFill;
  scale?: ISliderScale;
  /**
   * The texture of the pane the sliders stand in (Ivan, 2026-12-13: "the
   * slider pane brings its texture too, user can choose if to use its
   * texture or the app one"): a window theme's surface, held at the same
   * cap, read with the pack's pictures (`lookPack.ts`), and worn while the
   * listener keeps the pack's pane (`sliderPane.ts`).
   */
  pane?: ISurface;
  /** The rest of the panel, worn with the pane and given up with it. */
  panel?: ISliderPanel;
}

export interface IControlsRecipe {
  knob?: IKnobRecipe;
  power?: IPowerRecipe;
  slider?: ISliderRecipe;
}

export type TControlsRead =
  | { ok: true; recipe: IControlsRecipe }
  | { ok: false; reason: 'schema' | 'controls' };
