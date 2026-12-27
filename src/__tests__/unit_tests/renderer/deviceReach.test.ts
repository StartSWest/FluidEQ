/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How much of the canvas a group is painted apart on (`deviceReach.ts`,
 * `deviceSheets.ts`): never less than it reaches, or its edge would be cut,
 * and far less than the device.
 */

import { readMarkup } from '../../../renderer/device/deviceMarkup';
import type { TMatrix } from '../../../renderer/device/deviceNumbers';
import { reachOf } from '../../../renderer/device/deviceReach';
import createDeviceSheets, {
  sheetSide,
} from '../../../renderer/device/deviceSheets';

const BARE = {
  isStroked: false,
  strokeWidth: 1,
  miter: 4,
  size: 16,
  spacing: 0,
};
const CANVAS = { width: 1000, height: 600 };
const TWICE: TMatrix = [2, 0, 0, 2, 0, 0];
const reached = (text: string, more = {}, move: TMatrix = TWICE) =>
  reachOf(readMarkup(text), { ...BARE, ...more }, move, CANVAS, (written) =>
    written === 'url(#soft)' ? 5 : 0,
  );
/** Left, top, right and bottom, a pixel of air round each taken off. */
const edges = (text: string, more = {}, move: TMatrix = TWICE) => {
  const at = reached(text, more, move);
  return at && [at.x + 1, at.y + 1, at.x + at.width - 1, at.y + at.height - 1];
};

it('is a shape’s own place, at the canvas’s own pixels', () => {
  expect(edges('<rect x="10" y="20" width="30" height="5"/>')).toEqual([
    20, 40, 80, 50,
  ]);
  expect(edges('<circle cx="50" cy="50" r="10"/>')).toEqual([80, 80, 120, 120]);
  expect(edges('<path d="M10 10L30 10 30 40Z"/>')).toEqual([20, 20, 60, 80]);
  // Its letters small, a path is walked and not read as points.
  expect(edges('<path d="M10 10h20v30"/>')).toEqual([20, 20, 60, 80]);
  expect(
    edges('<image href="parts/a.webp" x="5" y="5" width="10" height="20"/>'),
  ).toEqual([10, 10, 30, 50]);
});

it('goes round everything in the group, wherever each was moved', () => {
  expect(
    edges(
      '<circle cx="50" cy="50" r="10"/><g transform="translate(100 0)"><rect x="10" y="20" width="30" height="5"/></g>',
    ),
  ).toEqual([80, 40, 280, 120]);
  // Turned a quarter about its own corner.
  expect(
    edges(
      '<rect x="0" y="0" width="30" height="10" transform="translate(100 100) rotate(90)"/>',
    ),
  ).toEqual([180, 200, 200, 260]);
});

it('counts a line’s sharpest corner, its own or the one it gets from round it', () => {
  const line = '<path d="M50 50L90 50"/>';
  expect(edges(line)).toEqual([100, 100, 180, 100]);
  expect(edges(line, { isStroked: true, strokeWidth: 3 })).toEqual([
    88, 88, 192, 112,
  ]);
  expect(
    edges('<path d="M50 50L90 50" stroke="#fff" stroke-width="3"/>'),
  ).toEqual([88, 88, 192, 112]);
  expect(edges('<path d="M50 50L90 50" stroke="none"/>')).toEqual([
    100, 100, 180, 100,
  ]);
});

it('counts how far a blur in it spreads', () => {
  const box = edges(
    '<rect x="50" y="50" width="20" height="20" filter="url(#soft)"/>',
  );
  // Three times five units, at two pixels a unit.
  expect(box).toEqual([70, 70, 170, 170]);
});

it('leaves a word room for its widest letters, whichever way it is anchored', () => {
  const [left, top, right, bottom] = edges(
    '<text x="200" y="100" font-size="10">WWWW</text>',
  ) as number[];
  // A W of the app's fonts is under a letter's size wide.
  expect(left).toBeLessThanOrEqual(400 - 4 * 10 * 2);
  expect(right).toBeGreaterThanOrEqual(400 + 4 * 10 * 2);
  expect(top).toBeLessThanOrEqual(200 - 20);
  expect(bottom).toBeGreaterThanOrEqual(200 + 5);
  // And still a part of the canvas.
  expect(right - left).toBeLessThan(CANVAS.width / 2);
});

it('is kept on the canvas, and is nothing for a group that is all outside it', () => {
  expect(reached('<rect x="-50" y="-50" width="2000" height="2000"/>')).toEqual(
    {
      x: 0,
      y: 0,
      ...CANVAS,
    },
  );
  expect(reached('<rect x="600" y="0" width="10" height="10"/>')).toBeNull();
  expect(reached('')).toBeNull();
});

it('is the whole canvas where it cannot be told', () => {
  expect(
    reached('<svg viewBox="0 0 10 10"><rect width="1" height="1"/></svg>'),
  ).toEqual({ x: 0, y: 0, ...CANVAS });
});

describe('the sheets groups are painted on', () => {
  const made: string[] = [];
  const real = globalThis.OffscreenCanvas;

  beforeEach(() => {
    made.length = 0;
    globalThis.OffscreenCanvas = class {
      constructor(
        public width: number,
        public height: number,
      ) {
        made.push(`${width}x${height}`);
      }

      getContext() {
        return { reset: () => undefined, of: this };
      }
    } as unknown as typeof OffscreenCanvas;
  });

  afterEach(() => {
    globalThis.OffscreenCanvas = real;
  });

  it('come in few sizes, each at least as large as asked', () => {
    expect([1, 64, 65, 300, 1025].map(sheetSide)).toEqual([
      64, 64, 128, 512, 2048,
    ]);
  });

  it('are taken again once done, and not before', () => {
    const { sheet } = createDeviceSheets();
    const outer = sheet(200, 100);
    const inner = sheet(200, 100);
    // One inside the other: two at once.
    expect(inner.canvas).not.toBe(outer.canvas);
    inner.done?.();
    outer.done?.();
    for (let group = 0; group < 128; group += 1) {
      sheet(180, 90).done?.();
    }
    expect(made).toEqual(['256x128', '256x128']);
  });

  it('are given back emptied, and made anew when asked for again', () => {
    const { sheet, shed } = createDeviceSheets();
    const first = sheet(200, 100);
    first.done?.();
    // Control: kept, it is the same one the next group takes.
    const again = sheet(200, 100);
    expect(again.canvas).toBe(first.canvas);
    again.done?.();
    shed();
    // Emptied by its size: forgotten alone, it was held until its thread
    // next cleared up.
    const emptied = first.canvas as OffscreenCanvas;
    expect([emptied.width, emptied.height]).toEqual([0, 0]);
    const next = sheet(200, 100);
    expect(next.canvas).not.toBe(first.canvas);
    expect(made).toEqual(['256x128', '256x128']);
  });
});
