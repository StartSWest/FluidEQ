/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The glass over a scene reaches the worker that draws it (`sceneFrost.ts`):
 * told as the scene is made and as a pane moves, and taken off when it goes.
 */

import { act, render } from '@testing-library/react';
import type { IScenePack } from '../../../common/scenePacks';
import { SCENE_CONTRACT_VERSION } from '../../../common/sceneUniformContract';
import type { ISceneFrostPane } from '../../../renderer/graph/sceneFrost';
import useSceneRunner, {
  type ISceneSource,
} from '../../../renderer/graph/useSceneRunner';

const mockFrost = jest.fn();
const mockKick = jest.fn();

jest.mock('../../../renderer/audio/SceneAudioContext', () => ({
  useSceneAudio: () => ({
    frames: {
      read: () => ({ points: [], waveform: [] }),
      subscribe: () => () => undefined,
    },
    isPaused: false,
    readFrame: () => undefined,
  }),
}));
jest.mock('../../../renderer/utils/useSmoothFrames', () => ({
  __esModule: true,
  default: () => mockKick,
}));
jest.mock('../../../renderer/graph/sceneWorkerClient', () => ({
  createSceneWorkerClient: () => ({
    load: () => Promise.resolve({ kind: 'ready', rebuilt: true }),
    canDraw: () => true,
    draw: jest.fn(),
    idle: jest.fn(),
    holdPicture: jest.fn(),
    probe: jest.fn(),
    frost: mockFrost,
    dispose: jest.fn(),
  }),
}));

const pack: IScenePack = {
  schema: 1,
  id: 'test-scene',
  version: 1,
  contract: SCENE_CONTRACT_VERSION,
  names: { en: 'Test' },
  fallbackStyle: 'skyline',
  swatch: ['#000000', '#ffffff'],
  source: 'vec4 sceneColour(vec2 uv) { return vec4(uv, 0., 1.); }',
  params: [],
};
const source: ISceneSource = {
  identity: 'scene',
  surface: 'player',
  version: '1',
  name: 'Test',
  load: () => Promise.resolve(pack),
  block: jest.fn(),
  reportFailure: jest.fn(),
  tooSlow: jest.fn(),
  madeBy: 'fluideq',
};
const glass = (top: number): readonly ISceneFrostPane[] => [
  { rect: [0, top, 1, 1], blur: 0.03, saturate: 1.15 },
];

let loaded: () => void = () => undefined;
const Stage = ({ frost }: { frost?: readonly ISceneFrostPane[] }) => {
  const ref = useSceneRunner({
    source,
    width: 480,
    height: 270,
    spectrumRect: [0, 1, 0, 1],
    onLoaded: () => loaded(),
    frost,
  });
  return <div ref={ref} />;
};

it('tells the worker of the glass as the scene is made, as it moves and as it goes', async () => {
  const settled = new Promise<void>((resolve) => {
    loaded = resolve;
  });
  const first = glass(0.5);
  const { rerender } = render(<Stage frost={first} />);
  await act(() => settled);
  expect(mockFrost).toHaveBeenLastCalledWith(first);

  // The same glass on another render says nothing more.
  mockFrost.mockClear();
  mockKick.mockClear();
  rerender(<Stage frost={first} />);
  expect(mockFrost).not.toHaveBeenCalled();

  const next = glass(0.7);
  rerender(<Stage frost={next} />);
  expect(mockFrost).toHaveBeenLastCalledWith(next);
  // And a frame is asked for: a scene standing still would keep the old glass.
  expect(mockKick).toHaveBeenCalled();

  rerender(<Stage />);
  expect(mockFrost).toHaveBeenLastCalledWith([]);
});
