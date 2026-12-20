/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IKaraokeMakerNote } from '../../common/karaoke/makerProject';
import { readAccent, readAccentLight } from '../utils/theme';
import { inkForSide } from './karaokeCanvasInk';

/**
 * What the Maker's song strip draws, in two layers.
 *
 * WHY TWO. Scrolling a song in the Maker was slow because the strip drew the
 * whole song again for every step of the scroll and every tick of the
 * playhead, and drew it twice: the wave of the whole song (a gradient-filled
 * outline of two points per pixel, 3,300 points on a 1,650 px strip) and a
 * bar for each of its notes, to move a window and a line that lie on top of
 * them. Measured on a 244 s song of 480 notes, 2026-12-20: 982 canvas calls
 * for each wheel step, against 264 for the whole editor above it, and a step
 * that took 421 ms from wheel to frame in a software-drawn window took 155
 * with the strip's drawing taken out.
 *
 * So the song - the wave and the notes, which change when the song is
 * edited or the strip is resized, never when it is scrolled - is drawn once
 * and kept as a picture (`createNavigatorSongLayer`), and a scroll step or a
 * playhead tick lays that picture down and draws the window and the line
 * over it: a dozen calls.
 */

export interface INavigatorInks {
  waveStart: string;
  waveMiddle: string;
  waveEnd: string;
  note: string;
  goldenNote: string;
  freeNote: string;
  windowStart: string;
  windowMiddle: string;
  windowEnd: string;
  windowEdge: string;
  grip: string;
  gripLine: string;
  playhead: string;
}

/**
 * The strip's colours as the window wears them now. Read once for a paint
 * rather than once for each note: a note's bar asked the theme for its
 * colour again, 480 times a frame.
 */
export const readNavigatorInks = (): INavigatorInks => ({
  waveStart: readAccent(0.42, 'rgba(49, 214, 203, .42)'),
  waveMiddle: readAccent(0.65, 'rgba(82, 233, 220, .65)'),
  // All three stops in the accent: the violet the far end had was a hue of
  // its own that no theme and no palette ever set.
  waveEnd: readAccentLight(0.42, 'rgba(180, 246, 250, .42)'),
  note: readAccent(0.68, 'rgba(54, 225, 213, .68)'),
  goldenNote: inkForSide('rgba(255, 207, 87, .78)'),
  // A free note is faint on the strip too, the way it is hollow on the
  // canvas: the strip is how a whole song is read at a glance, and a stretch
  // nobody is scored on should look like one.
  freeNote: readAccent(0.26, 'rgba(54, 225, 213, .26)'),
  windowStart: readAccent(0.27, 'rgba(26, 187, 186, .27)'),
  windowMiddle: readAccent(0.18, 'rgba(54, 232, 216, .18)'),
  windowEnd: readAccent(0.24, 'rgba(79, 230, 239, .24)'),
  windowEdge: readAccentLight(0.98, 'rgba(132, 255, 245, .98)'),
  grip: readAccentLight(1, '#bafff8'),
  gripLine: readAccent(0.55, 'rgba(0, 229, 207, 0.55)'),
  playhead: readAccent(1, '#4fe6ef'),
});

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

/** Where the window onto the editor lies in a strip `width` pixels wide. */
export const karaokeMakerViewportGeometry = (
  width: number,
  durationMs: number,
  viewportStartMs: number,
  viewportDurationMs: number,
) => {
  const viewportWidth = Math.min(
    width,
    Math.max(24, (viewportDurationMs / durationMs) * width),
  );
  const viewportLeft = clamp(
    (viewportStartMs / durationMs) * width,
    0,
    Math.max(0, width - viewportWidth),
  );
  return { viewportLeft, viewportWidth };
};

export interface INavigatorSong {
  width: number;
  height: number;
  durationMs: number;
  waveform: readonly number[] | undefined;
  notes: readonly IKaraokeMakerNote[];
  inks: INavigatorInks;
}

type TSongContext = Pick<
  CanvasRenderingContext2D,
  | 'beginPath'
  | 'closePath'
  | 'createLinearGradient'
  | 'fill'
  | 'fillRect'
  | 'fillStyle'
  | 'globalAlpha'
  | 'lineTo'
  | 'lineWidth'
  | 'moveTo'
  | 'stroke'
  | 'strokeStyle'
>;

/**
 * The song itself: its wave and, along the foot, a bar for each note. No
 * floor and no section lines (Ivan, 2026-11-15: "improve this too, no
 * background"): they stand on the Maker's own card, as the pitch strip's do.
 */
export const paintNavigatorSong = (
  context: TSongContext,
  { width, height, durationMs, waveform, notes, inks }: INavigatorSong,
) => {
  if (waveform?.length) {
    const middle = height * 0.47;
    const amplitude = height * 0.27;
    const waveformGradient = context.createLinearGradient(0, 0, width, 0);
    waveformGradient.addColorStop(0, inks.waveStart);
    waveformGradient.addColorStop(0.55, inks.waveMiddle);
    waveformGradient.addColorStop(1, inks.waveEnd);
    context.strokeStyle = waveformGradient;
    context.lineWidth = 1;
    context.beginPath();
    const valueAt = (x: number) => {
      const index = Math.min(
        waveform.length - 1,
        Math.floor((x / Math.max(1, width - 1)) * waveform.length),
      );
      return clamp(Math.abs(waveform[index] ?? 0), 0, 1);
    };
    for (let x = 0; x < width; x += 1) {
      const y = middle - valueAt(x) * amplitude;
      if (x === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    for (let x = width - 1; x >= 0; x -= 1) {
      context.lineTo(x, middle + valueAt(x) * amplitude);
    }
    context.closePath();
    context.globalAlpha = 0.34;
    context.fillStyle = waveformGradient;
    context.fill();
    context.globalAlpha = 1;
    context.stroke();
  }

  notes.forEach((note) => {
    const left = (note.startMs / durationMs) * width;
    const right = (note.endMs / durationMs) * width;
    let tick = inks.note;
    if (note.kind === 'golden') {
      tick = inks.goldenNote;
    } else if (note.kind === 'free') {
      tick = inks.freeNote;
    }
    context.fillStyle = tick;
    context.fillRect(left, height - 5, Math.max(1, right - left), 2);
  });
};

export interface INavigatorSongLayerInput extends INavigatorSong {
  /** Device pixels to a CSS pixel, as the strip's own canvas is drawn. */
  ratio: number;
}

type TLayerCanvas = Pick<HTMLCanvasElement, 'width' | 'height'> & {
  getContext: (kind: '2d') => CanvasRenderingContext2D | null;
};

/**
 * The song as a picture, drawn again only when what it shows changes: the
 * song's wave, notes or length, the strip's size, or the window's colours.
 * Asked on every paint; the same question twice returns the same picture
 * without a line drawn. `undefined` where a canvas cannot be had.
 */
export const createNavigatorSongLayer = <TCanvas extends TLayerCanvas>(
  makeCanvas: () => TCanvas,
) => {
  let canvas: TCanvas | undefined;
  let drawn: INavigatorSongLayerInput | undefined;
  const isDrawn = (input: INavigatorSongLayerInput) =>
    drawn !== undefined &&
    drawn.width === input.width &&
    drawn.height === input.height &&
    drawn.ratio === input.ratio &&
    drawn.durationMs === input.durationMs &&
    drawn.waveform === input.waveform &&
    drawn.notes === input.notes &&
    (Object.keys(input.inks) as (keyof INavigatorInks)[]).every(
      (name) => drawn?.inks[name] === input.inks[name],
    );
  return (input: INavigatorSongLayerInput): TCanvas | undefined => {
    if (canvas && isDrawn(input)) {
      return canvas;
    }
    canvas ??= makeCanvas();
    const pixelWidth = Math.round(input.width * input.ratio);
    const pixelHeight = Math.round(input.height * input.ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const context = canvas.getContext('2d');
    if (!context) {
      drawn = undefined;
      return undefined;
    }
    context.setTransform(input.ratio, 0, 0, input.ratio, 0, 0);
    context.clearRect(0, 0, input.width, input.height);
    paintNavigatorSong(context, input);
    drawn = input;
    return canvas;
  };
};

export interface INavigatorFrame {
  width: number;
  height: number;
  ratio: number;
  /** The song's picture, at the strip's own pixel size. */
  song: CanvasImageSource | undefined;
  viewportLeft: number;
  viewportWidth: number;
  playheadX: number;
  inks: INavigatorInks;
}

/**
 * One frame of the strip: the song's picture, what is off screen faded, the
 * window onto the editor and the playhead.
 */
export const paintNavigatorFrame = (
  context: CanvasRenderingContext2D,
  {
    width,
    height,
    ratio,
    song,
    viewportLeft,
    viewportWidth,
    playheadX,
    inks,
  }: INavigatorFrame,
) => {
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (song) {
    // Pixel for pixel: the picture was drawn at this canvas's own size, and
    // scaled through the transform it would be laid a fraction of a pixel
    // off wherever the width times the ratio is not whole.
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(song, 0, 0);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  // What is off screen is faded, not veiled: a veil over no floor would
  // paint one. Taking alpha away from what is already drawn fades it on
  // whatever stands behind the canvas.
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = 'rgba(0, 0, 0, 0.55)';
  context.fillRect(0, 0, viewportLeft, height);
  context.fillRect(
    viewportLeft + viewportWidth,
    0,
    Math.max(0, width - viewportLeft - viewportWidth),
    height,
  );
  context.restore();

  const viewportGradient = context.createLinearGradient(
    viewportLeft,
    0,
    viewportLeft + viewportWidth,
    0,
  );
  viewportGradient.addColorStop(0, inks.windowStart);
  viewportGradient.addColorStop(0.5, inks.windowMiddle);
  viewportGradient.addColorStop(1, inks.windowEnd);
  // The window onto the editor, flat: its edge and its fill, no glow round
  // it or its grips (the window's drawings lost theirs, 2026-09-26/27).
  context.fillStyle = viewportGradient;
  context.strokeStyle = inks.windowEdge;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(viewportLeft, 2, viewportWidth, height - 4, 6);
  context.fill();
  context.stroke();

  [viewportLeft, viewportLeft + viewportWidth].forEach((edgeX) => {
    context.fillStyle = inks.grip;
    context.beginPath();
    context.roundRect(edgeX - 3, height / 2 - 10, 6, 20, 3);
    context.fill();
    context.fillStyle = inks.gripLine;
    context.fillRect(edgeX - 0.6, height / 2 - 5, 1.2, 10);
  });

  // The editor's playhead, in the same accent and with no glow; it was a
  // pink of its own here, against the cyan one right above it.
  context.strokeStyle = inks.playhead;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(playheadX, 3);
  context.lineTo(playheadX, height - 3);
  context.stroke();
};
