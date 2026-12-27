/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookDevice } from '../../common/lookDevice';
import type { ILookFrame } from '../../common/lookFrame';
import type { IChannelsJoined } from '../audio/channelLine';

/**
 * A THEME'S DEVICE FOR ONE PAGE (Ivan, 2026-12-22: "I want each theme to be a
 * different thing, a different device"): what a piece is given, and what it
 * answers. The piece is code of the theme's own, run in a worker that can
 * reach nothing (`designLoop.ts`): it gets the page's state and answers with a
 * drawing as text, which another worker paints (`devicePlayer.worker.ts`).
 * The page lays its own real controls over the drawing, unseen, where the
 * piece says its hands go (`DeviceBoard.tsx`): what a hand does is always the
 * app's.
 */

/** Which of its two drawings: 'a' for a window at 150 %, 'b' for a large one. */
export type TDeviceWindow = 'a' | 'b';

export type TDeviceValue = unknown;

/** What the page says of one control beside its value. */
export interface IDeviceText {
  label?: string;
  text?: string;
  unit?: string;
  min?: number;
  max?: number;
  off?: boolean;
  options?: Readonly<Record<string, string>>;
  [more: string]: unknown;
}

/**
 * One reading: a figure, a history or a spectrum, lowest or oldest first, or
 * a state by its name (what the Room is fed).
 */
export type TDeviceReading = number | string | Float32Array;

/** The page as a piece sees it (`DEVICE.md`, "The app's state"). */
export interface IDeviceState {
  win: TDeviceWindow;
  lang: string;
  on: boolean;
  /** The control in the hand, and the one under the pointer or the focus. */
  hand?: string;
  near?: string;
  v: Readonly<Record<string, TDeviceValue>>;
  x: Readonly<Record<string, IDeviceText>>;
  w: Readonly<Record<string, string>>;
  /** Where a held control stood when the hand went down on it. */
  was: Readonly<Record<string, TDeviceValue>>;
  /** A piece with a size of its own is told it (the front, the EQ's bank). */
  size: Readonly<Record<string, number>>;
}

export interface IDeviceFrame {
  /** Seconds of sound: stands still in silence. */
  t: number;
  playing: boolean;
  r: Readonly<Record<string, TDeviceReading>>;
}

/** A hand's place on the drawing, in the drawing's own units. */
export interface IDevicePlace {
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** A slide's way: up, or to the right. */
  axis?: 'x' | 'y';
  /**
   * How far a slide's grip reaches past its throw at each end. The place
   * itself is the throw: from the grip's middle at one end to the other.
   */
  pad?: number;
  /** A slide whose highest value stands at the left, or at the foot. */
  isFlipped?: boolean;
  /**
   * A slide's scale where it is neither the app's own nor an even one: the
   * values at even steps from its low end to its high one.
   */
  scale?: readonly number[];
  /** Its scale is even, where the app's dial would turn by proportion. */
  isEven?: boolean;
  /**
   * What a control that is seen on the drawing (a field, a list) is written
   * in: colours and a letter, a list's row and a field's size in the
   * drawing's units.
   */
  look?: object;
  row?: number;
  size?: number;
  /** How many others it lies on top of on purpose: a knob on a knob. */
  over?: number;
  /** The light round its knob, as the piece's code says it (`deviceRing.ts`). */
  ring?: unknown;
  /**
   * The nearest the grips of a band's width come to its node
   * (`graph/widthGrips.ts`), in the drawing's units.
   */
  least?: number;
}

/** What a piece says of itself once, for each of its windows. */
export interface IDevicePlan {
  width: number;
  height: number;
  /** By control; one of several is `<control>=<option>`. */
  places: Readonly<Record<string, IDevicePlace>>;
}

/** What it wants to be told: words by the app's own keys, readings by name. */
export interface IDeviceNeeds {
  words: Readonly<Record<string, string>>;
  readings: readonly string[];
}

/** A piece as the page plays it: its code, its pictures by name, its edge. */
export interface IDevicePiece extends Pick<ILookDevice, 'code' | 'pictures'> {
  /** The theme's edge for this page; it has none of its own. */
  frame?: ILookFrame;
  /** The picture that edge is laid from, where it has one. */
  frameImage?: ArrayBuffer;
}

/** The readers a device's own thread can read the sound by (`deviceEars.ts`). */
export type TDeviceEar = 'front-wave' | 'front-column';

/* What crosses between the page, the player and the design. */

export type TToPlayer =
  | {
      kind: 'open';
      canvas: OffscreenCanvas;
      /** Where `live` is painted, when it is a sheet of its own over the other. */
      over?: OffscreenCanvas;
      design: MessagePort;
      pictures: Readonly<Record<string, ArrayBuffer>>;
    }
  | {
      kind: 'size';
      /** The canvas, in its own pixels, and how many of the drawing's units it is wide. */
      width: number;
      height: number;
      units: number;
    }
  | { kind: 'state'; state: IDeviceState }
  | { kind: 'frame'; frame: IDeviceFrame }
  /**
   * Hear the sound by `port` from now on (`listening/soundLine.ts`), read as
   * `ear` reads it, for while the page is held.
   */
  | { kind: 'hear'; port: MessagePort; ear: TDeviceEar }
  /** Meanwhile, those shown in place of left and right (`audio/channelLine.ts`). */
  | { kind: 'channels'; channels: IChannelsJoined | undefined }
  /** The page is back: its frames alone again. */
  | { kind: 'deafen' }
  /**
   * The window is put away: what a drawing is made with is let go, and what
   * stands on the canvas stays (`deviceClient.ts`, "Put away").
   */
  | { kind: 'rest' }
  /** It is back: another design to ask, and the whole drawing made again. */
  | { kind: 'wake'; design: MessagePort };

export type TFromPlayer =
  | { kind: 'shown' }
  /** Painted at a size it was not painted at before. */
  | { kind: 'stands'; width: number; height: number }
  | { kind: 'failed'; message: string };

/** The player asks the design for a drawing. */
export interface IDesignAsk {
  state: IDeviceState;
  frame: IDeviceFrame;
  /** Whether what only changes when something is set has to be drawn again. */
  still: boolean;
}

export interface IDesignAnswer {
  still?: string;
  live: string;
  failed?: string;
}

/** The page asks the design where things are and what a drag means. */
export type TToDesign =
  | { kind: 'player'; port: MessagePort }
  | { kind: 'plan'; id: number; state: IDeviceState }
  | { kind: 'at'; id: number; control: string; x: number; y: number }
  | {
      kind: 'to';
      id: number;
      control: string;
      part: unknown;
      x: number;
      y: number;
    };

export type TFromDesign =
  | { kind: 'needs'; needs: IDeviceNeeds }
  | { kind: 'answer'; id: number; value: unknown }
  | { kind: 'failed'; message: string };
