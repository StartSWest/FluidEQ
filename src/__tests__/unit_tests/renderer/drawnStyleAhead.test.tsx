/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The graph style of a theme about to go on, compiled while the one before it
 * plays (Ivan, 2026-12-25). Begun with its theme, the graph's place stood empty
 * until a worker had started and the graphics card had compiled it.
 */

import { renderHook } from '@testing-library/react';
import {
  buildDrawnStyleAhead,
  dropDrawnStyleAhead,
  takeDrawnStyle,
  useDrawsGraphStyle,
} from 'renderer/graph/drawnStyleAhead';
import { createSceneWorkerClient } from 'renderer/graph/sceneWorkerClient';
import type { IDrawnStyle } from 'renderer/utils/drawnStyles';

jest.mock('renderer/graph/sceneWorkerClient', () => ({
  createSceneWorkerClient: jest.fn(),
}));

const dispose = jest.fn();
let kind = 'ready';
beforeEach(() => {
  kind = 'ready';
  dispose.mockClear();
  jest.mocked(createSceneWorkerClient).mockReset();
  jest.mocked(createSceneWorkerClient).mockImplementation(
    () =>
      ({
        load: async () => ({ kind, rebuilt: true }),
        dispose,
      }) as unknown as ReturnType<typeof createSceneWorkerClient>,
  );
});
afterEach(dropDrawnStyleAhead);

const style = (id: string): IDrawnStyle =>
  ({
    lookId: `store-look:${id}`,
    name: id,
    pack: { id, version: 3 },
  }) as unknown as IDrawnStyle;

it('is handed over once, built, to the place that draws it', async () => {
  const graph = renderHook(() => useDrawsGraphStyle(true));
  await buildDrawnStyleAhead(style('pine'));
  expect(takeDrawnStyle('store-look:oak', '3')).toBeUndefined();
  expect(takeDrawnStyle('store-look:pine', '4')).toBeUndefined();
  expect(takeDrawnStyle('store-look:pine', '3')?.pack.id).toBe('pine');
  expect(takeDrawnStyle('store-look:pine', '3')).toBeUndefined();
  dropDrawnStyleAhead();
  expect(dispose).not.toHaveBeenCalled();
  graph.unmount();
});

it('is not built for a graph nobody draws', async () => {
  const graph = renderHook(({ isOn }) => useDrawsGraphStyle(isOn), {
    initialProps: { isOn: false },
  });
  await buildDrawnStyleAhead(style('pine'));
  expect(createSceneWorkerClient).not.toHaveBeenCalled();
  // The control: with one on the page it is.
  graph.rerender({ isOn: true });
  await buildDrawnStyleAhead(style('pine'));
  expect(createSceneWorkerClient).toHaveBeenCalledTimes(1);
  graph.unmount();
});

it('is let go when another is wanted, and when it would not compile', async () => {
  const graph = renderHook(() => useDrawsGraphStyle(true));
  await buildDrawnStyleAhead(style('pine'));
  await buildDrawnStyleAhead(style('oak'));
  expect(dispose).toHaveBeenCalledTimes(1);
  kind = 'compile';
  await buildDrawnStyleAhead(style('elm'));
  expect(dispose).toHaveBeenCalledTimes(3);
  expect(takeDrawnStyle('store-look:elm', '3')).toBeUndefined();
  graph.unmount();
});
