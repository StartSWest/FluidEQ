/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * Double-clicking the Studio stage leaves its size alone (Ivan, 2026-11-25:
 * "in Studio double click should not go into full screen, only the icon
 * button does"). The stage is where a member drags, picks and edits; full
 * screen is the stage's own button alone.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import type { IScenePack } from '../../../common/scenePacks';
import StudioStage, {
  type TStudioSize,
} from '../../../renderer/studio/StudioStage';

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

const pack = { names: { en: 'Alpine' }, params: [] } as unknown as IScenePack;

const stage = (size: TStudioSize, onExitFullscreen: () => void) => (
  <StudioStage
    identity="one"
    pack={pack}
    serial={1}
    signal="live"
    demo={false}
    size={size}
    preview="stage"
    wave={{ height: 1, position: 0 }}
    isGridShown={false}
    readingRef={{ current: null }}
    onTrouble={jest.fn()}
    onDrawn={jest.fn()}
    onExitFullscreen={onExitFullscreen}
  />
);

let requestFullscreen: jest.Mock;
/** What the browser reports as filling the screen. */
let full: Element | null = null;

beforeEach(() => {
  full = null;
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => full,
  });
  // The screen fills with what asked, as the browser does: the stage is
  // drawn full screen, its way out with it, once the browser says so.
  requestFullscreen = jest.fn(function fill(this: Element) {
    full = this;
    document.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  });
  Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
    configurable: true,
    value: requestFullscreen,
  });
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: () => {
      full = null;
      document.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen');
  Reflect.deleteProperty(document, 'fullscreenElement');
  Reflect.deleteProperty(document, 'exitFullscreen');
});

it('does not go full screen on a double click on the stage', () => {
  const exit = jest.fn();
  render(stage('graph', exit));
  fireEvent.doubleClick(screen.getByTestId('studio-stage'));
  expect(requestFullscreen).not.toHaveBeenCalled();
  expect(exit).not.toHaveBeenCalled();
});

it('does not leave full screen on a double click on the stage', () => {
  const exit = jest.fn();
  render(stage('full', exit));
  const before = requestFullscreen.mock.calls.length;
  fireEvent.doubleClick(screen.getByTestId('studio-stage'));
  expect(requestFullscreen).toHaveBeenCalledTimes(before);
  expect(exit).not.toHaveBeenCalled();
  // The control: the stage's own exit button still leaves full screen.
  fireEvent.click(screen.getByRole('button', { name: 'studio.size.exit' }));
  expect(exit).toHaveBeenCalled();
  expect(full).toBeNull();
});
