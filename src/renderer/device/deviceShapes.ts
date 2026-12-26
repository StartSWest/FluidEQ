/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMarkNode } from './deviceMarkup';
import { numberOr } from './deviceNumbers';
import { pathBox, type IDeviceBox } from './devicePathBox';

export const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line']);

/** A shape's line, or nothing for one that has no size. */
export const lineOf = ({ tag, at }: IMarkNode): Path2D | null => {
  const read = (name: string) => numberOr(at[name], 0);
  if (tag === 'path') {
    return at.d ? new Path2D(at.d) : null;
  }
  const line = new Path2D();
  if (tag === 'rect') {
    const [width, height] = [read('width'), read('height')];
    if (width <= 0 || height <= 0) {
      return null;
    }
    const rx = numberOr(at.rx, numberOr(at.ry, 0));
    const ry = numberOr(at.ry, rx);
    if (rx > 0 && ry > 0) {
      line.roundRect(read('x'), read('y'), width, height, {
        x: Math.min(rx, width / 2),
        y: Math.min(ry, height / 2),
      });
    } else {
      line.rect(read('x'), read('y'), width, height);
    }
  } else if (tag === 'circle' || tag === 'ellipse') {
    const rx = read(tag === 'circle' ? 'r' : 'rx');
    const ry = read(tag === 'circle' ? 'r' : 'ry');
    if (rx <= 0 || ry <= 0) {
      return null;
    }
    line.ellipse(read('cx'), read('cy'), rx, ry, 0, 0, Math.PI * 2);
  } else {
    line.moveTo(read('x1'), read('y1'));
    line.lineTo(read('x2'), read('y2'));
  }
  return line;
};

/** The box round a shape, for a gradient given in shares of it. */
export const boxOf = ({ tag, at }: IMarkNode): IDeviceBox | null => {
  const read = (name: string) => numberOr(at[name], 0);
  if (tag === 'path') {
    return pathBox(at.d ?? '');
  }
  if (tag === 'rect') {
    return {
      x: read('x'),
      y: read('y'),
      width: read('width'),
      height: read('height'),
    };
  }
  if (tag === 'line') {
    return {
      x: Math.min(read('x1'), read('x2')),
      y: Math.min(read('y1'), read('y2')),
      width: Math.abs(read('x2') - read('x1')),
      height: Math.abs(read('y2') - read('y1')),
    };
  }
  const rx = read(tag === 'circle' ? 'r' : 'rx');
  const ry = read(tag === 'circle' ? 'r' : 'ry');
  return {
    x: read('cx') - rx,
    y: read('cy') - ry,
    width: rx * 2,
    height: ry * 2,
  };
};

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

/** A gradient's colour with its strength, in the one form a canvas takes. */
export const stopColour = (colour: string, strength: number): string => {
  if (strength >= 1) {
    return colour;
  }
  if (HEX.test(colour)) {
    const long =
      colour.length === 4
        ? [...colour.slice(1)].map((digit) => digit + digit).join('')
        : colour.slice(1);
    const share = Math.round(Math.max(0, strength) * 255);
    return `#${long}${share.toString(16).padStart(2, '0')}`;
  }
  return `color-mix(in srgb, ${colour} ${Math.max(0, strength) * 100}%, transparent)`;
};
