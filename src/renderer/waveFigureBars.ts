/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TWaveTouch } from 'common/waveFigure';
import {
  type IFigureStage,
  type TFigureDrawer,
  TURN,
  along,
  clamp01,
  clear,
  columnsOf,
  downwards,
  lineAlong,
  loudestAt,
  mixed,
  scatter,
  snowdrift,
  valueAt,
} from './waveFigureKit';

/** The title bar figures made of bars, lamps and points (`waveFigure.ts`). */

const LAMP = { pitch: 7, row: 3.5, width: 5.5, height: 2.5 };
const BULB = { pitch: 5.5, row: 5, width: 4 };

/** Colours: the lamps from the foot to the top, then the unlit ones. */
export const createLamps = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, height, ratio, colours, isLight } = stage;
  const isRound = stage.touch === 'round';
  const wide = isRound ? BULB.width : LAMP.width;
  const lit = colours.slice(0, -1);
  const unlit = colours[colours.length - 1];
  const step = isRound ? BULB.row : LAMP.row;
  const columns = columnsOf(stage, isRound ? BULB.pitch : LAMP.pitch, wide);
  const rows = Math.max(2, Math.floor((height - 2) / step));
  const topOf = (row: number) =>
    Math.round((height - (row + 1) * step) * ratio) / ratio;
  const tall = isRound ? BULB.width : LAMP.height;
  const lamp = (x: number, y: number, more: number) => {
    if (!isRound) {
      context.fillRect(x - more, y - more / 2, wide + more * 2, tall + more);
      return;
    }
    context.beginPath();
    context.arc(x + wide / 2, y + tall / 2, wide / 2 + more * 0.8, 0, TURN);
    context.fill();
  };
  const levels = columns.map(({ share }) => {
    const reach = 0.5 / columns.length;
    const peak = Math.round(valueAt(reading.peak, share) * rows) - 1;
    return { level: loudestAt(reading.level, share, reach) * rows, peak };
  });
  for (let row = 0; row < rows; row += 1) {
    const y = topOf(row);
    const colour = along(lit, row / (rows - 1));
    context.fillStyle = clear(unlit, isLight ? 0.14 : 0.1);
    context.beginPath();
    columns.forEach(({ x }) => {
      if (isRound) {
        context.moveTo(x + wide, y + tall / 2);
        context.arc(x + wide / 2, y + tall / 2, wide / 2, 0, TURN);
      } else {
        context.rect(x, y, wide, tall);
      }
    });
    context.fill();
    columns.forEach(({ x }, index) => {
      const { level, peak } = levels[index];
      const isHeld = peak > 0 && peak === row && peak >= level;
      const on = isHeld ? 0.95 : clamp01(level - row);
      if (on <= 0.02) {
        return;
      }
      context.fillStyle = colour;
      if (!isLight) {
        context.globalAlpha = on * 0.3;
        lamp(x, y, 1);
      }
      context.globalAlpha = on;
      lamp(x, y, 0);
      context.fillStyle = 'rgba(255, 255, 255, 0.5)';
      if (isRound) {
        context.fillRect(x + 1.2, y + 0.9, 1, 1);
      } else {
        context.fillRect(x + 1, y + 0.5, wide - 2, 0.5);
      }
      context.globalAlpha = 1;
    });
  }
};

const PILL = { pitch: 8, width: 5 };

/** Colours: the lights in turn, then what they stand on. */
export const createPills = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, width, height, isLight } = stage;
  const colours = stage.colours.slice(0, -1);
  const ground = stage.colours[colours.length];
  const foot = height - 3.5;
  const reach = height - 9;
  const columns = columnsOf(stage, PILL.pitch, PILL.width);
  const ink = (
    x: number,
    y: number,
    across: number,
    tall: number,
    round: number,
  ) => {
    context.beginPath();
    context.roundRect(x, y, across, tall, round);
    context.fill();
  };
  columns.forEach(({ x, share, index }) => {
    const colour = colours[index % colours.length];
    const level = loudestAt(reading.level, share, 0.4 / columns.length);
    const tall = Math.max(PILL.width, level * reach);
    const y = foot - tall;
    if (!isLight) {
      context.globalCompositeOperation = 'lighter';
      context.fillStyle = clear(colour, 0.18 + 0.2 * level);
      ink(x - 2, y - 2, PILL.width + 4, tall + 4, 4.5);
      context.globalCompositeOperation = 'source-over';
    }
    context.fillStyle = downwards(context, y, foot, [
      [0, mixed(colour, '#ffffff', 0.55)],
      [0.18, colour],
      [1, mixed(colour, '#12020a', isLight ? 0.3 : 0.62)],
    ]);
    ink(x, y, PILL.width, tall, PILL.width / 2);
    context.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ink(x + 1, y + 1.4, 1, Math.max(1, tall - 5), 0.5);
    const held =
      foot - Math.max(PILL.width, valueAt(reading.peak, share) * reach) - 4;
    if (held < y - 4.5) {
      context.fillStyle = mixed(colour, isLight ? '#000000' : '#ffffff', 0.35);
      context.beginPath();
      context.arc(x + PILL.width / 2, held + 1.5, 1.5, 0, TURN);
      context.fill();
    }
  });
  if (stage.touch === 'rail') {
    context.fillStyle = ground;
    context.fillRect(0, foot - 0.5, width, 2);
    return;
  }
  snowdrift(stage, foot, ground, '#8fb4d4');
};

const POINT = { hues: 24, steps: 32 };
/** Rows on each side of the middle, and half a point's own picture. */
const FIELD = { pitch: 5, rows: 4, half: 5, small: 0.5, grows: 1.3 };
/** A flake needs its arms seen: fewer and larger. */
const FLAKES = { pitch: 8.5, rows: 2, half: 7, small: 0.8, grows: 1.9 };
const fieldOf = (touch: TWaveTouch | undefined) =>
  touch === 'flake' ? FLAKES : FIELD;

/** One point's outline about its middle, `reach` far. */
const outlineOf = (
  touch: TWaveTouch | undefined,
  atX: number,
  atY: number,
  reach: number,
) => {
  const path = new Path2D();
  switch (touch) {
    case 'square':
      path.rect(atX - reach, atY - reach, reach * 2, reach * 2);
      break;
    case 'diamond':
      path.moveTo(atX, atY - reach * 1.45);
      path.lineTo(atX + reach * 1.15, atY);
      path.lineTo(atX, atY + reach * 1.45);
      path.lineTo(atX - reach * 1.15, atY);
      path.closePath();
      break;
    case 'flake':
      // Three crossed needles, thick enough to read at two pixels.
      for (let arm = 0; arm < 3; arm += 1) {
        const x = Math.sin((arm * Math.PI) / 3);
        const y = Math.cos((arm * Math.PI) / 3);
        const far = reach * 1.35;
        const thick = 0.32;
        path.moveTo(atX - x * far - y * thick, atY - y * far + x * thick);
        path.lineTo(atX + x * far - y * thick, atY + y * far + x * thick);
        path.lineTo(atX + x * far + y * thick, atY + y * far - x * thick);
        path.lineTo(atX - x * far + y * thick, atY - y * far - x * thick);
        path.closePath();
      }
      break;
    default:
      path.arc(atX, atY, reach, 0, TURN);
  }
  return path;
};

/** How far a point in this row has grown at this level, 0..1. */
const grownAt = (level: number, row: number, rows: number) =>
  clamp01((level * 1.2 - Math.abs(row) / (rows + 0.8)) * 2.1);
/** Under this a point is at rest, and only glimmers. */
const LIT = 0.04;

/** Colours: across the pane, low notes first. */
export const createPoints = (): TFigureDrawer => {
  /**
   * A column's lit points for each hue and level, painted the first time they
   * are needed and copied in one piece after it: five hundred points copied one
   * by one made a frame cost ten times the waves before.
   */
  let drawn: { key: string; pictures: Map<number, HTMLCanvasElement> } = {
    key: '',
    pictures: new Map(),
  };
  return (stage) => {
    const { context, reading, height, ratio, colours, isLight, touch } = stage;
    const { half, rows, small, grows, pitch: wanted } = fieldOf(touch);
    const key = `${ratio} ${height} ${isLight} ${touch} ${colours.join()}`;
    if (drawn.key !== key) {
      drawn = { key, pictures: new Map() };
    }
    const { pictures } = drawn;
    const onPixel = (at: number) => Math.round(at * ratio) / ratio;
    // Whole device pixels apart, or every other point would be a blurred one.
    const pitch = Math.floor(wanted * ratio) / ratio;
    const centre = onPixel(height * 0.57);
    const middle = Math.ceil(half * ratio) / ratio;
    const pictureOf = (hue: number, step: number, colour: string) => {
      const known = pictures.get(hue * (POINT.steps + 1) + step);
      if (known) {
        return known;
      }
      const picture = document.createElement('canvas');
      picture.width = Math.round(middle * 2 * ratio);
      picture.height = Math.ceil(height * ratio);
      pictures.set(hue * (POINT.steps + 1) + step, picture);
      const paper = picture.getContext('2d');
      if (!paper) {
        return picture;
      }
      paper.scale(ratio, ratio);
      const lit = Array.from({ length: rows * 2 + 1 }, (_, index) => ({
        y: centre + (index - rows) * pitch,
        grown: grownAt(step / POINT.steps, index - rows, rows),
      })).filter(({ grown }) => grown > LIT);
      paper.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      lit.forEach(({ y, grown }) => {
        const glow = small * 2.4 + grown * half * 0.72;
        const halo = paper.createRadialGradient(middle, y, 0, middle, y, glow);
        halo.addColorStop(0, clear(colour, (isLight ? 0.25 : 0.55) * grown));
        halo.addColorStop(1, clear(colour, 0));
        paper.fillStyle = halo;
        paper.fillRect(0, y - half, middle * 2, half * 2);
      });
      paper.globalCompositeOperation = 'source-over';
      lit.forEach(({ y, grown }) => {
        paper.globalAlpha = 0.3 + 0.7 * grown;
        paper.fillStyle = isLight
          ? colour
          : mixed(colour, '#ffffff', clamp01((grown - 0.58) * 1.7));
        paper.fill(outlineOf(touch, middle, y, small + grows * grown));
      });
      return picture;
    };
    const columns = columnsOf(stage, pitch, pitch);
    const grain = Math.max(1, Math.round(ratio)) / ratio;
    context.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
    // Copied pixel for pixel: at 125 % the pane starts on half a pixel, and
    // smoothing blurred every point there.
    context.imageSmoothingEnabled = false;
    columns.forEach(({ x, share, index }) => {
      const level =
        (valueAt(reading.softLevel, share) +
          loudestAt(reading.level, share, 0.4 / columns.length)) /
        2;
      const hue = Math.round(share * (POINT.hues - 1));
      const colour = along(colours, hue / (POINT.hues - 1));
      const step = Math.round(clamp01(level) * POINT.steps);
      const at = onPixel(x + pitch / 2);
      if (grownAt(step / POINT.steps, 0, rows) > LIT) {
        const picture = pictureOf(hue, step, colour);
        context.globalAlpha =
          0.9 + 0.1 * Math.sin(reading.time * (3 + scatter(index) * 5) + index);
        context.drawImage(
          picture,
          at - middle,
          0,
          picture.width / ratio,
          picture.height / ratio,
        );
      }
      context.fillStyle = colour;
      for (let row = -rows; row <= rows; row += 1) {
        const seed = index * 13 + row;
        const glimmer =
          scatter(seed + 5) *
          0.13 *
          (0.35 +
            0.65 *
              Math.sin(reading.time * (1 + scatter(seed) * 2) + seed) ** 2);
        if (glimmer > 0.013 && grownAt(step / POINT.steps, row, rows) <= LIT) {
          context.globalAlpha = glimmer;
          context.fillRect(
            onPixel(at - grain / 2),
            onPixel(centre + row * pitch - grain / 2),
            grain,
            grain,
          );
        }
      }
    });
    context.imageSmoothingEnabled = true;
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  };
};

const CAPSULE = { pitch: 4.5, width: 2.5 };

/** Colours: the bars at their ends and at the middle, then the hairline. */
export const createCapsules = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, width, height, colours } = stage;
  const [ends, middle, hairline] = colours;
  const centre = height * 0.6;
  const reach = height * 0.39;
  const columns = columnsOf(stage, CAPSULE.pitch, CAPSULE.width);
  context.fillStyle = downwards(context, centre - reach, centre + reach, [
    [0, ends],
    [0.3, mixed(ends, middle, 0.35)],
    [0.5, middle],
    [0.7, mixed(ends, middle, 0.35)],
    [1, ends],
  ]);
  context.beginPath();
  columns.forEach(({ x, share }) => {
    const level = loudestAt(reading.level, share, 0.3 / columns.length);
    const half = Math.max(CAPSULE.width / 2, level ** 1.1 * reach);
    context.roundRect(
      x,
      centre - half,
      CAPSULE.width,
      half * 2,
      CAPSULE.width / 2,
    );
  });
  context.fill();
  context.strokeStyle = clear(hairline, 0.6);
  context.lineWidth = 0.9;
  if (stage.touch === 'stitched') {
    context.lineWidth = 1.2;
    context.setLineDash([4.5, 2.5]);
  }
  [-1, 1].forEach((side) =>
    context.stroke(
      lineAlong(
        width,
        (x) =>
          centre +
          side * (valueAt(reading.softPeak, x / width) ** 1.1 * reach + 3),
      ),
    ),
  );
  context.setLineDash([]);
};
