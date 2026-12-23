/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The box round a path, which a canvas cannot tell and a gradient given in
 * shares of its shape has to know. A curve's extremes are found by walking it
 * in sixteenths: a gradient's end may be a fraction of a unit off, which no
 * eye finds, where the exact answer needs the roots of every curve.
 */

export interface IDeviceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const COMMAND = /([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi;
const STEPS = 16;
/** How many numbers each command takes at a time. */
const TAKES: Readonly<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

/**
 * The numbers after a command. An arc's two flags may be written with nothing
 * between them and the next number ("0 01-5 5"), so they are read one digit
 * at a time.
 */
const numbersOf = (command: string, written: string): number[] => {
  if (command !== 'A') {
    return (written.match(NUMBER) ?? []).map(Number);
  }
  const read: number[] = [];
  let rest = written;
  for (;;) {
    rest = rest.replace(/^[\s,]+/, '');
    const place = read.length % 7;
    const found =
      place === 3 || place === 4
        ? /^[01]/.exec(rest)
        : /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(rest);
    if (!found) {
      return read;
    }
    read.push(Number(found[0]));
    rest = rest.slice(found[0].length);
  }
};

type TReach = (x: number, y: number) => void;

/** An arc from where the pen is, by its centre (SVG 1.1, appendix F.6). */
const reachArc = (
  [x0, y0]: readonly [number, number],
  [rxWritten, ryWritten, turn, large, sweep, x1, y1]: readonly number[],
  reach: TReach,
) => {
  let rx = Math.abs(rxWritten);
  let ry = Math.abs(ryWritten);
  if (rx === 0 || ry === 0) {
    return;
  }
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const px = (cos * (x0 - x1)) / 2 + (sin * (y0 - y1)) / 2;
  const py = (-sin * (x0 - x1)) / 2 + (cos * (y0 - y1)) / 2;
  const short = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (short > 1) {
    rx *= Math.sqrt(short);
    ry *= Math.sqrt(short);
  }
  const under = rx * rx * py * py + ry * ry * px * px;
  const over = rx * rx * ry * ry - under;
  const share =
    under === 0
      ? 0
      : Math.sqrt(Math.max(0, over / under)) * (large === sweep ? -1 : 1);
  const cx = (share * rx * py) / ry;
  const cy = (-share * ry * px) / rx;
  const first = Math.atan2((py - cy) / ry, (px - cx) / rx);
  let around = Math.atan2((-py - cy) / ry, (-px - cx) / rx) - first;
  if (sweep && around < 0) {
    around += 2 * Math.PI;
  } else if (!sweep && around > 0) {
    around -= 2 * Math.PI;
  }
  const middleX = cos * cx - sin * cy + (x0 + x1) / 2;
  const middleY = sin * cx + cos * cy + (y0 + y1) / 2;
  // An arc may go right round, so it is walked in four times as many steps.
  for (let step = 1; step < STEPS * 4; step += 1) {
    const at = first + (around * step) / (STEPS * 4);
    const [ax, ay] = [rx * Math.cos(at), ry * Math.sin(at)];
    reach(middleX + cos * ax - sin * ay, middleY + sin * ax + cos * ay);
  }
};

export const pathBox = (d: string): IDeviceBox | null => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const reach: TReach = (px, py) => {
    left = Math.min(left, px);
    top = Math.min(top, py);
    right = Math.max(right, px);
    bottom = Math.max(bottom, py);
  };
  let [x, y, startX, startY, pullX, pullY] = [0, 0, 0, 0, 0, 0];
  let before = '';
  const curve = (points: readonly number[]) => {
    const [x1, y1, x2, y2, x3, y3] = points;
    for (let step = 1; step < STEPS; step += 1) {
      const t = step / STEPS;
      const u = 1 - t;
      const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      reach(a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3);
    }
  };
  [...d.matchAll(COMMAND)].forEach(([, letter, written]) => {
    const command = letter.toUpperCase();
    const near = letter !== command;
    const numbers = numbersOf(command, written);
    const take = TAKES[command];
    if (command === 'Z') {
      [x, y] = [startX, startY];
      before = command;
      return;
    }
    for (let at = 0; at + take <= numbers.length; at += take) {
      const part = numbers.slice(at, at + take);
      const [ox, oy] = near ? [x, y] : [0, 0];
      const point = (index: number): [number, number] => [
        part[index] + ox,
        part[index + 1] + oy,
      ];
      let to: [number, number] = [x, y];
      if (command === 'H') {
        to = [part[0] + ox, y];
      } else if (command === 'V') {
        to = [x, part[0] + oy];
      } else if (command === 'A') {
        to = point(5);
        reachArc([x, y], [...part.slice(0, 5), ...to], reach);
      } else if (command === 'C' || command === 'S') {
        const mirrored: [number, number] = /[CS]/.test(before)
          ? [2 * x - pullX, 2 * y - pullY]
          : [x, y];
        const first = command === 'C' ? point(0) : mirrored;
        const second = point(command === 'C' ? 2 : 0);
        to = point(command === 'C' ? 4 : 2);
        curve([...first, ...second, ...to]);
        [pullX, pullY] = second;
      } else if (command === 'Q' || command === 'T') {
        const mirrored: [number, number] = /[QT]/.test(before)
          ? [2 * x - pullX, 2 * y - pullY]
          : [x, y];
        const [qx, qy] = command === 'Q' ? point(0) : mirrored;
        to = point(command === 'Q' ? 2 : 0);
        curve([
          x + ((qx - x) * 2) / 3,
          y + ((qy - y) * 2) / 3,
          to[0] + ((qx - to[0]) * 2) / 3,
          to[1] + ((qy - to[1]) * 2) / 3,
          ...to,
        ]);
        [pullX, pullY] = [qx, qy];
      } else {
        to = point(0);
      }
      if (command === 'M' && at === 0) {
        [startX, startY] = to;
      } else if (command !== 'M') {
        reach(x, y);
      }
      [x, y] = to;
      reach(x, y);
      before = command;
    }
  });
  return right >= left
    ? { x: left, y: top, width: right - left, height: bottom - top }
    : null;
};
