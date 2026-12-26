/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * The Studio stage's graph grid.
 *
 * The grid is only worth having if the scene under it is handed the band the
 * graph would hand it: a grid drawn over a scene still spread edge to edge
 * would measure the wrong thing while looking right. So the band the runner
 * is given is what is asserted, with the grid off as the control.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IScenePack } from '../../../common/scenePacks';
import useSceneRunner from '../../../renderer/graph/useSceneRunner';
import StudioStage from '../../../renderer/studio/StudioStage';
import StudioStageControls from '../../../renderer/studio/StudioStageControls';
import { studioPaper } from '../../../renderer/studio/studioPaper';
import {
  bandAboveControls,
  studioSpectrumRect,
} from '../../../renderer/studio/studioWave';
import { COMPACT_PLAYER_COVERED_SHARE } from '../../../common/stageShapes';
import { pressesOf } from '../../utils/letterPresses';

jest.mock('../../../renderer/audio/LiveAudioContext', () => ({
  useLiveAudioCapture: jest.fn(),
  // No capture running: nothing is heard for the member's AI.
  useLiveAudioControl: () => ({ claim: () => undefined, capture: undefined }),
}));
// The window's sound, which the stage's Bass, Mids and Treble hear their
// part of; none here.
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
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../../../renderer/graph/useSceneRunner', () => ({
  __esModule: true,
  default: jest.fn(() => ({ current: null })),
}));

const runner = jest.mocked(useSceneRunner);
const pack = { names: { en: 'Alpine' }, params: [] } as unknown as IScenePack;
const wave = { height: 1, position: 0 };
const WIDTH = 1200;
const HEIGHT = 480;

/** One stage box, as the layout would measure it. */
let observers: Array<() => void> = [];

beforeEach(() => {
  jest.clearAllMocks();
  observers = [];
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: WIDTH,
    height: HEIGHT,
    top: 0,
    left: 0,
    right: WIDTH,
    bottom: HEIGHT,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  // Calls back when the test says the layout measured, as a real one would
  // once the stage has a box.
  Object.assign(globalThis, {
    ResizeObserver: class {
      private readonly changed: () => void;

      constructor(changed: () => void) {
        this.changed = changed;
      }

      observe() {
        observers.push(this.changed);
      }

      disconnect() {
        observers = observers.filter((changed) => changed !== this.changed);
      }

      unobserve() {
        this.disconnect();
      }
    },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const stage = (isGridShown: boolean, preview: 'stage' | 'player' = 'stage') => (
  <StudioStage
    identity="one"
    pack={pack}
    serial={1}
    signal="live"
    demo={false}
    size="graph"
    preview={preview}
    wave={wave}
    isGridShown={isGridShown}
    readingRef={{ current: null }}
    onTrouble={jest.fn()}
    onDrawn={jest.fn()}
    onExitFullscreen={jest.fn()}
  />
);

const measured = () =>
  act(() => {
    observers.forEach((changed) => changed());
  });

const lastBand = () =>
  runner.mock.calls[runner.mock.calls.length - 1][0].spectrumRect;

it('hands the scene the whole frame with the grid off', () => {
  const { container } = render(stage(false));
  measured();
  expect(container.querySelector('.studio-paper')).toBeNull();
  expect(lastBand()).toEqual(studioSpectrumRect({}, wave));
});

it("draws the graph's grid and hands the scene the graph's band with it on", () => {
  const { container } = render(stage(true));
  measured();
  expect(container.querySelector('.studio-paper')).not.toBeNull();
  expect(
    container.querySelectorAll('.studio-paper text').length,
  ).toBeGreaterThan(0);
  const expected = studioPaper(WIDTH, HEIGHT, {}, wave).spectrumRect;
  expect(lastBand()).toEqual(expected);
  // The control: the gridded band is not the whole frame.
  expect(lastBand()).not.toEqual(studioSpectrumRect({}, wave));
});

it("hands the Compact player's preview the amp's band, standing on its transport", () => {
  render(stage(true, 'player'));
  measured();
  // No grid over the player, whatever the button says, and the band the amp
  // hands: the whole width, its floor on the transport (2026-12-09).
  const expected = bandAboveControls(
    studioSpectrumRect({}, wave),
    COMPACT_PLAYER_COVERED_SHARE,
  );
  expect(lastBand()).toEqual(expected);
  expect(lastBand()[2]).toBeCloseTo(COMPACT_PLAYER_COVERED_SHARE, 6);
  // The control: the stage's own, gridless, is the whole frame.
  expect(lastBand()).not.toEqual(studioSpectrumRect({}, wave));
});

it('keeps one band array while nothing about it changes', () => {
  const { rerender } = render(stage(true));
  measured();
  const first = lastBand();
  rerender(stage(true));
  expect(lastBand()).toBe(first);
});

it('remembers the grid button on the stage', () => {
  window.localStorage.removeItem('fluideq.studioGrid');
  const onFullscreen = jest.fn();
  render(
    <StudioStageControls
      isFullscreen={false}
      onFullscreen={onFullscreen}
      preview="stage"
      onPreview={jest.fn()}
      hasPlayerParts={false}
      onPlayerParts={jest.fn()}
    />,
  );
  const toggle = screen.getByRole('button', { name: 'studio.grid.label' });
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(toggle);
  expect(
    screen.getByRole('button', { name: 'studio.grid.label' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(window.localStorage.getItem('fluideq.studioGrid')).toBe('true');
  // The grid is a way of looking, not full screen: pressing it asked none.
  expect(onFullscreen).not.toHaveBeenCalled();
  // POSITIVE CONTROL: full screen beside it is asked for by its own press.
  fireEvent.click(screen.getByRole('button', { name: 'studio.size.full' }));
  expect(onFullscreen).toHaveBeenCalledTimes(1);
});

it('turns the grid with Ctrl+G on every keyboard, by one key of it', () => {
  window.localStorage.removeItem('fluideq.studioGrid');
  render(
    <StudioStageControls
      isFullscreen={false}
      onFullscreen={jest.fn()}
      preview="stage"
      onPreview={jest.fn()}
      hasPlayerParts={false}
      onPlayerParts={jest.fn()}
    />,
  );
  const isShown = () =>
    screen
      .getByRole('button', { name: 'studio.grid.label' })
      .getAttribute('aria-pressed') === 'true';
  pressesOf('g').forEach(({ layout, key, code, isIt }) => {
    const before = isShown();
    fireEvent.keyDown(document.body, { key, code, ctrlKey: true });
    expect([layout, isShown() !== before]).toEqual([layout, isIt]);
  });
});
