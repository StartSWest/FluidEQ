/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A drawing that reads no clock, in a long silence, is the same picture on
 * every frame: the runner stops asking the graphics card for it, and draws
 * again on the first frame that differs in anything. One that drifts by its
 * clock goes on being drawn, as every scene is at rest.
 */

import { act, render } from '@testing-library/react';
import type { ISceneTuning } from '../../../renderer/graph/sceneTuner';
import type { IScenePack } from '../../../common/scenePacks';
import { SCENE_CONTRACT_VERSION } from '../../../common/sceneUniformContract';
import { SCENE_REST_AFTER_MS } from '../../../renderer/graph/sceneRest';
import { STANDS_AFTER_FRAMES } from '../../../renderer/graph/sceneStands';
import { MIN_GAIN } from '../../../common/constants';
import { createEnergyState, readEnergy } from '../../../common/spectrumEnergy';
import useSceneRunner, {
  type ISceneSource,
} from '../../../renderer/graph/useSceneRunner';

const mockDraw = jest.fn();
const mockIdle = jest.fn();
let mockFrame: ((elapsedMs: number) => boolean) | undefined;
/** What the measurement answers: a tone, or its floor. */
let mockGain = 0;
let mockWaveform: number[] = [];
/** How fast the wheel the music winds is still turning, turns a second. */
let mockSpeed = 0;
/** The window's own reading of the music, otherwise wound down. */
const mockMusic = () => ({
  ...readEnergy(createEnergyState()),
  runSpeed: mockSpeed,
});

// One store for the test's life, as the app's is.
const mockFrames = {
  read: () => ({ points: [{ x: 1000, y: -20 }], waveform: [] }),
  subscribe: () => () => undefined,
};
jest.mock('../../../renderer/audio/SceneAudioContext', () => ({
  useSceneAudio: () => ({
    frames: mockFrames,
    isPaused: false,
    readFrame: () => ({
      points: [{ x: 1000, y: mockGain }],
      waveform: mockWaveform,
      sound: { music: mockMusic },
    }),
  }),
}));
jest.mock('../../../renderer/utils/useSmoothFrames', () => {
  const kick = () => undefined;
  return {
    __esModule: true,
    default: (onFrame: (elapsedMs: number) => boolean) => {
      mockFrame = onFrame;
      return kick;
    },
  };
});
jest.mock('../../../renderer/graph/sceneWorkerClient', () => ({
  createSceneWorkerClient: () => ({
    load: () => Promise.resolve({ kind: 'ready', rebuilt: true }),
    canDraw: () => true,
    draw: mockDraw,
    idle: mockIdle,
    holdPicture: jest.fn(),
    probe: jest.fn(),
    frost: jest.fn(),
    dispose: jest.fn(),
  }),
}));

const packWith = (source: string): IScenePack => ({
  schema: 1,
  id: 'test-scene',
  version: 1,
  contract: SCENE_CONTRACT_VERSION,
  names: { en: 'Test' },
  fallbackStyle: 'skyline',
  swatch: ['#000000', '#ffffff'],
  source,
  params: [
    { id: 'glow', names: { en: 'Glow' }, min: 0, max: 1, value: 0.5 },
  ] as IScenePack['params'],
});
const BY_SOUND = packWith('vec4 sceneColour(vec2 uv) { return vec4(uLevel); }');
const BY_CLOCK = packWith('vec4 sceneColour(vec2 uv) { return vec4(uTime); }');

const open = async (pack: IScenePack, standsInSilence = true) => {
  let loaded: () => void = () => undefined;
  const settled = new Promise<void>((resolve) => {
    loaded = resolve;
  });
  const source: ISceneSource = {
    identity: 'style',
    surface: 'graph',
    version: '1',
    name: 'Test',
    load: () => Promise.resolve(pack),
    block: jest.fn(),
    reportFailure: jest.fn(),
    tooSlow: jest.fn(),
    madeBy: 'fluideq',
  };
  const RECT = [0, 1, 0, 1] as const;
  const onLoaded = () => loaded();
  function Stage({ tuning, width }: { tuning?: ISceneTuning; width: number }) {
    const ref = useSceneRunner({
      source,
      width,
      height: 270,
      spectrumRect: RECT,
      onLoaded,
      tuning,
      standsInSilence,
    });
    return <div ref={ref} />;
  }
  const { rerender } = render(<Stage width={480} />);
  await act(() => settled);
  return {
    tune: (glow: number) =>
      rerender(<Stage width={480} tuning={{ params: { glow } }} />),
    resize: (width: number) => rerender(<Stage width={width} />),
  };
};

let now = 0;
/** So many frames, thirty a second; how many of them were drawn. */
const run = (frames: number) => {
  mockDraw.mockClear();
  mockIdle.mockClear();
  Array.from({ length: frames }).forEach(() => {
    now += 1000 / 30;
    mockFrame?.(1000 / 30);
  });
  return mockDraw.mock.calls.length;
};
/** Silence until the scene rests, its last sound faded and a picture kept. */
const fallSilent = () =>
  run(Math.ceil((SCENE_REST_AFTER_MS / 1000) * 30) + STANDS_AFTER_FRAMES * 6);

beforeEach(() => {
  now = 0;
  mockSpeed = 0;
  mockWaveform = [0, 0, 0];
  mockGain = MIN_GAIN;
  jest.spyOn(window.performance, 'now').mockImplementation(() => now);
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    right: 480,
    bottom: 270,
    width: 480,
    height: 270,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
});
afterEach(() => jest.restoreAllMocks());

describe('a drawing that moves by sound alone', () => {
  it('is left standing in a long silence, the worker told to stop once', async () => {
    await open(BY_SOUND);
    expect(run(30)).toBe(30);
    fallSilent();
    expect(mockIdle).toHaveBeenCalledTimes(1);
    expect(run(90)).toBe(0);
    expect(mockIdle).not.toHaveBeenCalled();
  });

  // Slow enough to be the same frame for longer than it takes to stand.
  it('waits for the wheel the music wound to stop', async () => {
    await open(BY_SOUND);
    mockSpeed = 0.0002;
    fallSilent();
    expect(mockIdle).not.toHaveBeenCalled();
    mockSpeed = 0;
    run(STANDS_AFTER_FRAMES * 2);
    expect(mockIdle).toHaveBeenCalledTimes(1);
    expect(run(30)).toBe(0);
  });

  it('goes on being drawn when it reads the clock', async () => {
    await open(BY_CLOCK);
    fallSilent();
    expect(mockIdle).not.toHaveBeenCalled();
    expect(run(90)).toBe(90);
  });

  // The Studio's stage and a recording count on every frame.
  it('goes on being drawn where its place has a use for the frames', async () => {
    await open(BY_SOUND, false);
    fallSilent();
    expect(mockIdle).not.toHaveBeenCalled();
    expect(run(90)).toBe(90);
  });

  it('is drawn on the first frame with sound in it', async () => {
    await open(BY_SOUND);
    fallSilent();
    mockWaveform = [0.4, 0.4, 0.4];
    mockGain = MIN_GAIN / 2;
    expect(run(1)).toBe(1);
    expect(run(90)).toBe(90);
  });

  it('follows a slider moved and a panel resized, and stands again', async () => {
    const stage = await open(BY_SOUND);
    fallSilent();
    stage.tune(0.9);
    expect(run(1)).toBe(1);
    expect(run(STANDS_AFTER_FRAMES * 4)).toBeGreaterThan(0);
    expect(run(30)).toBe(0);
    stage.resize(300);
    expect(run(1)).toBe(1);
  });
});
