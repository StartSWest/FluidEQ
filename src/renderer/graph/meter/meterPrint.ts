/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { LEVEL_FLOOR_DB, LEVEL_HOT_DB, levelFraction } from '../outputLevel';
import { drawVuScale } from './meterVu';

/**
 * What the meter prints round its strips — the scale, the channel letters,
 * the style's name — drawn once onto a sheet outside the page and copied
 * onto every frame until one of them changes (`OutputLevelMeter.tsx`).
 */

/** The dB marks the strips are read against, on either side of the pair. */
const SCALE_GAP = 5;
/** The VU's numbers have no ticks beside them: its scale is in the slot. */
const VU_GAP = 6;
const SCALE_MARKS: readonly number[] = [0, -6, -12, -20, -30, -40, -60];

/**
 * A ruled scale beside the strips: ticks at the marks above, every one
 * labelled, placed with the same `levelFraction` the strips are drawn with so
 * a label sits exactly where a reading of that value would reach. The ceiling
 * is written in the over colour — it is the one number here that is a limit
 * rather than a place.
 *
 * Drawn on both sides of the pair, ticks pointing in at the strips, so the
 * strips stay centred in the well: with a scale on one side only the pair
 * sat off to the left, which Ivan read as the meter being off-centre before
 * he read the numbers.
 */
const drawScale = (
  context: CanvasRenderingContext2D,
  frame: { x: number; y: number; height: number },
  side: 'left' | 'right',
  ink: string,
  ceiling: string,
  // A ladder's lamp count: the marks then sit on the lamp nearest each
  // value rather than between two.
  rows?: number,
) => {
  const direction = side === 'right' ? 1 : -1;
  const snap = (y: number) => {
    if (!rows) {
      return y;
    }
    const pitch = frame.height / rows;
    const row = Math.max(
      0,
      Math.min(
        rows - 1,
        Math.round((frame.y + frame.height - y) / pitch - 0.5),
      ),
    );
    return frame.y + frame.height - (row + 0.5) * pitch;
  };
  context.save();
  context.font = '700 8px system-ui, sans-serif';
  context.textAlign = side === 'right' ? 'left' : 'right';
  context.textBaseline = 'middle';
  context.lineWidth = 1;
  SCALE_MARKS.forEach((db) => {
    const y =
      Math.round(snap(frame.y + (1 - levelFraction(db)) * frame.height)) + 0.5;
    const isMajor = db === 0 || db === LEVEL_HOT_DB || db === LEVEL_FLOOR_DB;
    context.globalAlpha = 0.3;
    context.strokeStyle = ink;
    context.beginPath();
    context.moveTo(frame.x, y);
    context.lineTo(frame.x + direction * (isMajor ? 5 : 3), y);
    context.stroke();
    context.globalAlpha = db === 0 ? 0.95 : 0.6;
    context.fillStyle = db === 0 ? ceiling : ink;
    context.fillText(db === 0 ? '0' : String(db), frame.x + direction * 8, y);
  });
  context.restore();
};

/**
 * Where the style's name stands: the foot of its chip, the widest the chip
 * may be (the card it stands in), its height on one line and its ink. A
 * second line adds its own height above.
 */
export interface IChipPlace {
  bottom: number;
  maxWidth: number;
  height: number;
  ink: string;
  /**
   * What the chip is filled with: a pack's plate colour, so a busy plate
   * (Blueprint's grid, terrazzo's chips) does not run through the letters.
   * Without one the chip is a faint tint of the ink over the window.
   */
  ground?: string;
  /** The name alone, for a case that has a place of its own for it. */
  isBare?: boolean;
  /**
   * A name on two lines where one line's place leaves no room above it: how
   * far lower it stands, and the largest it is printed.
   */
  twoLines?: { drop: number; size: number };
}

/** The name as it is printed: its lines, their size and tracking, the chip's width. */
export interface IChipFit {
  lines: string[];
  size: number;
  spacing: number;
  width: number;
}

/**
 * The meter's foot under its strips, where the style's name stands: the
 * chip on one line (14 px) or two, clear of the scale's -60 above it.
 */
export const METER_FOOT_BAND = 32;

/** The chip's room either side of the name. */
const CHIP_PAD = 12;

/**
 * The sizes and trackings a name is tried at, loosest first: 8 px with 1 px
 * of tracking is the chip as designed; 6.5 px is the smallest still read at
 * a glance.
 */
const CHIP_FITS: readonly (readonly [number, number])[] = [
  [8, 1],
  [8, 0.5],
  [8, 0],
  [7.5, 0],
  [7, 0],
  [6.5, 0],
];

/** How far a second line stands above the first, at a size. */
export const chipLineStep = (size: number) => size + 1;

type TMeasure = (text: string, size: number, spacing: number) => number;

/** The two lines a name breaks into at a size, the widest the narrowest it can be. */
const bestBreak = (
  words: readonly string[],
  size: number,
  spacing: number,
  measure: TMeasure,
) =>
  words
    .slice(1)
    .map((_, index) => {
      const lines = [
        words.slice(0, index + 1).join(' '),
        words.slice(index + 1).join(' '),
      ];
      return {
        lines,
        width:
          Math.max(...lines.map((line) => measure(line, size, spacing))) +
          CHIP_PAD,
      };
    })
    .reduce((best, next) => (next.width < best.width ? next : best));

/**
 * The name at the largest size and tracking whose chip fits `maxWidth`: on
 * one line, else broken at a space into two, and past the smallest size, cut
 * with an ellipsis (the meter's tooltip carries it whole). A pack's own name
 * or a long translation ("PEGELMESSER HÖHENLINIENKARTE") was printed at 8 px
 * whatever its length and ran off both sides of the 96 px column.
 */
export const fitChipName = (
  name: string,
  maxWidth: number,
  measure: TMeasure,
  largestOfTwo = CHIP_FITS[0][0],
): IChipFit => {
  const oneLine = CHIP_FITS.map(([size, spacing]) => ({
    lines: [name],
    size,
    spacing,
    width: measure(name, size, spacing) + CHIP_PAD,
  })).find((fit) => fit.width <= maxWidth);
  if (oneLine) {
    return oneLine;
  }
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const twoLines = CHIP_FITS.filter(([size]) => size <= largestOfTwo)
      .map(([size, spacing]) => ({
        ...bestBreak(words, size, spacing, measure),
        size,
        spacing,
      }))
      .find((fit) => fit.width <= maxWidth);
    if (twoLines) {
      return twoLines;
    }
  }
  const [size, spacing] = CHIP_FITS[CHIP_FITS.length - 1];
  const fits = (text: string) =>
    measure(text, size, spacing) + CHIP_PAD <= maxWidth;
  const cut = (line: string) => {
    if (fits(line)) {
      return line;
    }
    const characters = Array.from(line);
    const shortened = (keep: number) =>
      `${characters.slice(0, keep).join('').trimEnd()}\u2026`;
    let keep = characters.length - 1;
    while (keep > 0 && !fits(shortened(keep))) {
      keep -= 1;
    }
    return shortened(keep);
  };
  const lines =
    words.length > 1
      ? bestBreak(words, size, spacing, measure).lines.map(cut)
      : [cut(name)];
  return {
    lines,
    size,
    spacing,
    width: Math.min(
      maxWidth,
      Math.max(...lines.map((line) => measure(line, size, spacing))) + CHIP_PAD,
    ),
  };
};

/** Where the chip lies, centred on `centreX`, its foot on the place's. */
export const layoutChip = (
  name: string,
  place: IChipPlace,
  centreX: number,
  measure: TMeasure,
) => {
  const fit = fitChipName(name, place.maxWidth, measure, place.twoLines?.size);
  const height = place.height + (fit.lines.length - 1) * chipLineStep(fit.size);
  return {
    fit,
    x: centreX - fit.width / 2,
    y:
      place.bottom +
      (fit.lines.length > 1 ? (place.twoLines?.drop ?? 0) : 0) -
      height,
    width: fit.width,
    height,
  };
};

const setChipType = (
  context: CanvasRenderingContext2D,
  size: number,
  spacing: number,
) => {
  context.font = `700 ${size}px system-ui, sans-serif`;
  if ('letterSpacing' in context) {
    context.letterSpacing = `${spacing}px`;
  }
};

const measureIn =
  (context: CanvasRenderingContext2D): TMeasure =>
  (text, size, spacing) => {
    setChipType(context, size, spacing);
    return context.measureText(text).width;
  };

/** On how many lines the chip prints a name in its place. */
export const chipLines = (
  context: CanvasRenderingContext2D,
  name: string,
  place: IChipPlace,
): number => {
  context.save();
  const { lines } = fitChipName(
    name,
    place.maxWidth,
    measureIn(context),
    place.twoLines?.size,
  );
  context.restore();
  return lines.length;
};

/**
 * The style's name as a small chip under the strips: a pill with the name
 * in it, in the same quiet ink as the scale. It was bare 11px capitals, the
 * loudest text in the column for the one thing there that is furniture.
 */
const drawStyleChip = (
  context: CanvasRenderingContext2D,
  name: string,
  centreX: number,
  place: IChipPlace,
) => {
  context.save();
  const chip = layoutChip(name, place, centreX, measureIn(context));
  setChipType(context, chip.fit.size, chip.fit.spacing);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.beginPath();
  context.roundRect(
    chip.x,
    chip.y,
    chip.width,
    chip.height,
    Math.min(chip.height, place.height) / 2,
  );
  if (place.ground) {
    context.globalAlpha = 0.92;
    context.fillStyle = place.ground;
    context.fill();
  }
  if (!place.isBare) {
    context.globalAlpha = 0.06;
    context.fillStyle = place.ink;
    context.fill();
    context.globalAlpha = 0.22;
    context.strokeStyle = place.ink;
    context.lineWidth = 1;
    context.stroke();
  }
  context.globalAlpha = place.ground || place.isBare ? 0.9 : 0.7;
  context.fillStyle = place.ink;
  // The tracking follows every letter, the last included: half of it back
  // keeps the word centred in its pill.
  const step = chipLineStep(chip.fit.size);
  const firstY =
    chip.y + chip.height / 2 - ((chip.fit.lines.length - 1) * step) / 2 + 0.5;
  chip.fit.lines.forEach((line, index) => {
    context.fillText(
      line,
      centreX + chip.fit.spacing / 2,
      firstY + index * step,
    );
  });
  context.restore();
};

/** Everything the meter prints around its strips, in CSS pixels of its box. */
export interface IMeterPrint {
  boxWidth: number;
  boxHeight: number;
  startX: number;
  totalWidth: number;
  channelWidth: number;
  channelGap: number;
  rectY: number;
  rectHeight: number;
  /**
   * Absent for a style with no scale, and while the meter is off; `rows` is
   * a ladder's lamp count, which the marks snap to. The VU's is its own.
   */
  scale: { rows: number | undefined } | 'vu' | undefined;
  letters: readonly string[];
  /** Absent while the meter is off. */
  styleName: string | undefined;
  /**
   * Where the name stands; by default at the foot of the box, as wide as
   * the box, in `ink`. A pack-drawn meter puts it inside its plate.
   */
  chip?: IChipPlace;
  ink: string;
  /** The ceiling's colour: the over zone's, as this window draws it. */
  ceiling: string;
}

/**
 * The scale, the channel letters and the style chip, in the order the frame
 * used to draw them after the strips.
 */
export const drawMeterPrint = (
  context: CanvasRenderingContext2D,
  print: IMeterPrint,
) => {
  if (print.scale === 'vu') {
    const { ink, ceiling, rectY: y, rectHeight: height } = print;
    const left = print.startX - VU_GAP;
    const right = print.startX + print.totalWidth + VU_GAP;
    drawVuScale(context, { x: left, y, height }, 'left', ink, ceiling);
    drawVuScale(context, { x: right, y, height }, 'right', ink, ceiling);
  } else if (print.scale) {
    const { rows } = print.scale;
    drawScale(
      context,
      {
        x: print.startX - SCALE_GAP,
        y: print.rectY,
        height: print.rectHeight,
      },
      'left',
      print.ink,
      print.ceiling,
      rows,
    );
    drawScale(
      context,
      {
        x: print.startX + print.totalWidth + SCALE_GAP,
        y: print.rectY,
        height: print.rectHeight,
      },
      'right',
      print.ink,
      print.ceiling,
      rows,
    );
  }

  // The channel letters above each strip. Drawn in canvas rather than
  // as DOM so the whole meter is one image and the labels track the
  // channel rects exactly.
  context.font = '700 8px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'top';
  context.fillStyle = print.ink;
  print.letters.forEach((letter, i) => {
    const cx =
      print.startX +
      i * (print.channelWidth + print.channelGap) +
      print.channelWidth / 2;
    context.fillText(letter, cx, 1);
  });

  /**
   * The style's name, centred under the strips and always there.
   *
   * It used to appear for two seconds after a click and fade out. That is
   * the wrong shape for this control: the meter is cycled by clicking the
   * meter itself, with nothing else on it to say what the current style
   * is, so a label that leaves means the only way to find out is to click
   * again and change the thing you were asking about.
   *
   * Quiet enough to be furniture rather than a reading — it names the
   * instrument, it is not part of what the instrument says.
   */
  if (print.styleName !== undefined) {
    drawStyleChip(
      context,
      print.styleName,
      print.boxWidth / 2,
      print.chip ?? {
        bottom: print.boxHeight - 3,
        maxWidth: print.boxWidth - 4,
        height: 14,
        ink: print.ink,
      },
    );
  }
};
