/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The amp's grid (Ivan, 2026-12-11: "we need an option to show the grid also
 * in the amp UI in that top part"): off over a picture until asked for, and
 * the graph's own switch over a measuring view.
 */

import { act, renderHook } from '@testing-library/react';
import type { GraphStyle } from 'common/graphStyles';
import usePlayerGrid from 'renderer/player/playerGrid';

const gridOf = (style: GraphStyle, drawn: 'trace' | 'scene' | 'none') =>
  renderHook(() => usePlayerGrid(style, drawn)).result;
const press = (grid: { current: { toggle: () => void } }) =>
  act(() => grid.current.toggle());

it('is off over a scene, and comes and goes on its own switch', () => {
  const scene = gridOf('analyzer', 'scene');
  const meter = gridOf('analyzer', 'trace');
  expect(scene.current).toMatchObject({ isShown: false, canShow: true });
  // The measuring views' is the graph's, which starts on.
  expect(meter.current.isShown).toBe(true);

  press(scene);
  expect(scene.current.paper).toEqual({ frequency: true, level: true });
  expect(window.localStorage.getItem('fluideq.player.pictureGrid')).toBe(
    'true',
  );
  expect(meter.current.isShown).toBe(true);

  press(meter);
  expect(meter.current.paper).toEqual({ frequency: false, level: false });
  expect(scene.current.isShown).toBe(true);
  press(scene);
});

it('rules a standard picture too, and is not offered where it would name nothing', () => {
  const bars = gridOf('bars', 'trace');
  expect(bars.current).toMatchObject({ isShown: false, canShow: true });
  press(bars);
  expect(bars.current.paper).toEqual({ frequency: true, level: true });
  press(bars);
  expect(gridOf('scope', 'trace').current.canShow).toBe(false);
  expect(gridOf('analyzer', 'none').current.canShow).toBe(false);
});
