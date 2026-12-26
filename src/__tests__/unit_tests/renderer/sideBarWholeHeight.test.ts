/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { SIDE_BAR_FIT } from 'renderer/components/SideBarDevice';

/**
 * The column's foot stands with the panes' beside it at every height of the
 * window. Asked for in whole units, its drawing is often half a unit taller
 * than its room; taken for a lower window, that cost it a pixel of width and
 * seven or eight of height (Ivan, 2026-12-25, eight themes circled).
 */

const UNITS = 124;
const planFor = (room: { width: number; height: number }) => ({
  width: UNITS,
  height: SIDE_BAR_FIT.size(room).H,
  places: {},
});
/** As the board shows it: whole pixels across, the drawing's proportions down. */
const footOf = (room: { width: number; height: number }) => {
  const plan = planFor(room);
  const width = Math.floor(SIDE_BAR_FIT.width(room, plan));
  return { width, height: (width * plan.height) / plan.width };
};

it('fills its room whatever the window’s height, to a pixel', () => {
  const rooms = [117, 120, 123, 128, 136].flatMap((width) =>
    Array.from({ length: 700 }, (_, at) => ({ width, height: 700 + at })),
  );
  const short = rooms.filter((room) => {
    const shown = footOf(room);
    return (
      shown.width !== room.width || Math.abs(shown.height - room.height) > 1
    );
  });
  expect(short).toEqual([]);
  // What it did before, at the same rooms, as a control on the arithmetic.
  const before = rooms.filter((room) => {
    const plan = planFor(room);
    const whole = (room.height * plan.width) / plan.height;
    return Math.floor(Math.min(room.width, whole)) < room.width;
  });
  expect(before.length).toBeGreaterThan(rooms.length / 3);
});

it('shows the whole of it smaller in a window lower than the drawing', () => {
  const room = { width: 124, height: 400 };
  const plan = { width: UNITS, height: 560, places: {} };
  expect(SIDE_BAR_FIT.width(room, plan)).toBeCloseTo((400 * UNITS) / 560, 6);
});
