/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { SWEEP_DEG, SWEEP_START_DEG } from '../widgets/packDialLamps';
import type { IRingLook, TRingManner } from './deviceRing';

const RADIAN = Math.PI / 180;
const TURN = 2 * Math.PI;
/** The knob's own way round, on a canvas's clock: open at the foot. */
const FROM = SWEEP_START_DEG * RADIAN;
const SWEEP = SWEEP_DEG * RADIAN;

/** How far towards white a light's heart is. */
const LIFT = 0.5;
/** How far a light's picture reaches, its glow included, in half boxes. */
const REACH = 0.36;
/** Half the canvas a ring needs, in half boxes: the ring and its glow. */
export const RING_ROOM = 1.6;

export interface IRingMoment {
  /** 0 to 1, round the knob's own way. */
  level: number;
  held: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

type TRgb = readonly [number, number, number];

const rgbOf = (hex: string): TRgb => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256];
};

const hexOf = (rgb: TRgb) =>
  `#${rgb.map((one) => Math.round(one).toString(16).padStart(2, '0')).join('')}`;

const mixed = (a: string, b: string, share: number) => {
  const [r0, g0, b0] = rgbOf(a);
  const [r1, g1, b1] = rgbOf(b);
  return hexOf([
    r0 + (r1 - r0) * share,
    g0 + (g1 - g0) * share,
    b0 + (b1 - b0) * share,
  ]);
};

/** A light's colour: its place's on the way, or its turn among the colours. */
const colourAt = ({ colours, isCycled }: IRingLook, u: number, i: number) => {
  if (isCycled) {
    return colours[i % colours.length].colour;
  }
  const next = colours.findIndex(({ at }) => at >= u);
  if (next === -1) {
    return colours[colours.length - 1].colour;
  }
  const to = colours[next];
  const from = colours[Math.max(0, next - 1)];
  return to.at === from.at
    ? to.colour
    : mixed(from.colour, to.colour, (u - from.at) / (to.at - from.at));
};

/**
 * One light's outline round 0,0 as it stands at the top of the ring: x runs
 * along it, y towards the knob. `s` is half the hand's box.
 */
const outline = (
  c: CanvasPath & Pick<CanvasRenderingContext2D, 'beginPath'>,
  manner: TRingManner,
  s: number,
  i: number,
) => {
  c.beginPath();
  switch (manner) {
    case 'pixel':
      c.rect(-0.046 * s, -0.046 * s, 0.092 * s, 0.092 * s);
      return;
    case 'bar':
      c.roundRect(-0.026 * s, -0.046 * s, 0.052 * s, 0.092 * s, 0.012 * s);
      return;
    case 'chevron': {
      // Every other one leans the other way: a herringbone's two threads.
      const lean = (i % 2 ? 1 : -1) * 0.024 * s;
      c.moveTo(-0.022 * s + lean, -0.046 * s);
      c.lineTo(0.022 * s + lean, -0.046 * s);
      c.lineTo(0.022 * s - lean, 0.046 * s);
      c.lineTo(-0.022 * s - lean, 0.046 * s);
      break;
    }
    case 'stitch':
      c.roundRect(-0.066 * s, -0.024 * s, 0.132 * s, 0.048 * s, 0.024 * s);
      return;
    case 'diamond':
      c.moveTo(0, -0.05 * s);
      c.lineTo(0.046 * s, 0);
      c.lineTo(0, 0.05 * s);
      c.lineTo(-0.046 * s, 0);
      break;
    case 'hair':
      c.rect(-0.012 * s, -0.045 * s, 0.024 * s, 0.09 * s);
      return;
    case 'hex':
      for (let side = 0; side < 6; side += 1) {
        const a = (side * TURN) / 6;
        c.lineTo(0.052 * s * Math.sin(a), 0.052 * s * Math.cos(a));
      }
      break;
    case 'leaf':
      c.moveTo(-0.068 * s, 0.02 * s);
      c.quadraticCurveTo(-0.01 * s, -0.062 * s, 0.068 * s, -0.018 * s);
      c.quadraticCurveTo(0.01 * s, 0.056 * s, -0.068 * s, 0.02 * s);
      break;
    default:
      c.arc(0, 0, 0.044 * s, 0, TURN);
      return;
  }
  c.closePath();
};

/**
 * Paints one ring round 0,0, for a knob whose hand is `2 * r` pixels wide. A
 * light and its glow are painted once and laid as a picture after that: a
 * blur worked out again for forty lights in every frame is what makes such a
 * ring stutter.
 */
export const createRingPainter = (
  c: CanvasRenderingContext2D,
  look: IRingLook,
  r: number,
  /** The share of the way that is dark: the light runs from it, either way. */
  rest = 0,
) => {
  const s = r * look.size;
  const R = r * look.radius;
  const pictures = new Map<string, OffscreenCanvas>();

  const lightOf = (colour: string, i: number) => {
    const name = `${colour}${look.manner === 'chevron' ? i % 2 : ''}`;
    const had = pictures.get(name);
    if (had) {
      return had;
    }
    const side = Math.max(2, Math.ceil(2 * REACH * s));
    const picture = new OffscreenCanvas(side, side);
    const paper = picture.getContext('2d');
    if (paper) {
      paper.translate(side / 2, side / 2);
      paper.fillStyle = colour;
      paper.shadowColor = colour;
      // Laid over itself: one pass of a canvas's shadow is too thin to read
      // as light.
      [0.3, 0.3, 0.2, 0.1].forEach((wide) => {
        paper.shadowBlur = wide * s * look.glow;
        outline(paper, look.manner, s, i);
        paper.fill();
      });
      paper.shadowBlur = 0;
      paper.scale(0.5, 0.62);
      paper.fillStyle = look.core ?? mixed(colour, '#ffffff', LIFT);
      paper.globalAlpha = 0.85;
      outline(paper, look.manner, s, i);
      paper.fill();
    }
    pictures.set(name, picture);
    return picture;
  };

  const paintTube = ({ level, held }: IRingMoment) => {
    const wide = 0.074 * s;
    // It starts half way through the gap at the foot, so that its seam is
    // where no light ever is.
    const gap = (TURN - SWEEP) / 2;
    const way = c.createConicGradient(FROM - gap, 0, 0);
    look.colours.forEach(({ at, colour }) =>
      way.addColorStop(clamp((gap + at * SWEEP) / TURN), colour),
    );
    const start = Math.min(rest, level);
    const end = Math.max(rest, level);
    const arc = (from: number, to: number, width: number, alpha: number) => {
      c.beginPath();
      c.arc(0, 0, R, FROM + from * SWEEP, FROM + to * SWEEP);
      c.lineWidth = width;
      c.globalAlpha = alpha;
      c.stroke();
    };
    c.lineCap = 'round';
    c.strokeStyle = '#000000';
    arc(0, 1, wide * 1.1, 0.42);
    c.strokeStyle = way;
    arc(0, 1, wide * 0.8, 0.2);
    if (end > start) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 1; i <= 7; i += 1) {
        arc(start, end, wide + 0.05 * r * i, 0.09 * look.glow);
      }
      c.globalCompositeOperation = 'source-over';
      arc(start, end, wide, 1);
      c.strokeStyle = look.core ?? '#ffffff';
      arc(start, end, wide * 0.36, 0.86);
    }
    if (held > 0) {
      c.strokeStyle = look.held;
      c.save();
      c.rotate(FROM + held * SWEEP);
      [
        [0.09, 0.25],
        [0.05, 1],
      ].forEach(([width, alpha]) => {
        c.beginPath();
        c.moveTo(R - 0.05 * r, 0);
        c.lineTo(R + 0.05 * r, 0);
        c.lineWidth = width * r;
        c.globalAlpha = alpha;
        c.stroke();
      });
      c.restore();
    }
  };

  const paintLights = ({ level, held }: IRingMoment) => {
    const isPixel = look.manner === 'pixel';
    const last = look.count - 1;
    const grid = 0.046 * s;
    const half = Math.ceil(2 * REACH * s) / 2;
    const from = Math.round(rest * last);
    const reachedBy = (at: number, i: number) => {
      if (at === rest || (at > rest ? i < from : i > from)) {
        return 0;
      }
      return clamp((at > rest ? at * last - i : i - at * last) + 1);
    };
    for (let i = 0; i < look.count; i += 1) {
      const u = i / last;
      const a = FROM + u * SWEEP;
      const colour = colourAt(look, u, i);
      // The last light is as bright as the level has got into it; a game's
      // are lit or not, and stand on one grid, never at a slant.
      const reached = reachedBy(level, i);
      const near = held > 0 ? clamp(1 - Math.abs(held * last - i)) : 0;
      c.save();
      if (isPixel) {
        c.translate(
          Math.round((R * Math.cos(a)) / grid) * grid,
          Math.round((R * Math.sin(a)) / grid) * grid,
        );
      } else {
        c.translate(R * Math.cos(a), R * Math.sin(a));
        c.rotate(a + Math.PI / 2);
      }
      c.save();
      c.scale(1.22, 1.14);
      c.globalAlpha = 0.42;
      c.fillStyle = '#000000';
      outline(c, look.manner, s, i);
      c.fill();
      c.restore();
      c.globalAlpha = 0.22;
      c.fillStyle = colour;
      outline(c, look.manner, s, i);
      c.fill();
      const lay = (of: string, power: number) => {
        const alpha = isPixel ? Math.round(power) : power;
        if (alpha > 0) {
          c.globalAlpha = alpha;
          c.drawImage(lightOf(of, i), -half, -half, 2 * half, 2 * half);
        }
      };
      lay(colour, reached);
      lay(look.held, near);
      c.restore();
    }
  };

  return (moment: IRingMoment) => {
    c.save();
    (look.manner === 'tube' ? paintTube : paintLights)(moment);
    c.restore();
  };
};
