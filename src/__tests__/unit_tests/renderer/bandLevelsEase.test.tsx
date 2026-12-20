/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * The music's light inside each EQ slider rises quickly and settles back
 * slowly, never snapping on and off with every frame (Ivan, 2026-12-14: "make
 * sure in all cases the meters that showcase the music inside the sliders to
 * be more soft smooth less blinky so it doesn't cause eye strain"). Silence
 * still puts it out at once.
 */

import { act, render } from '@testing-library/react';
import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import BandLevels from 'renderer/components/BandLevels';

type TFrame = { graphPoints: { x: number; y: number }[] };
let deliver: (frame: TFrame) => void = () => {};

jest.mock('renderer/audio/LiveAudioContext', () => ({
  useLiveAudioCapture: () => undefined,
  useLiveAudioFrameListener: (listener: (frame: TFrame) => void) => {
    deliver = listener;
  },
}));

let now = 0;
beforeEach(() => {
  now = 1000;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => jest.restoreAllMocks());

/** One band at 1 kHz, as the EQ page draws it. */
const row = () => {
  const element = document.createElement('div');
  element.innerHTML =
    '<div class="bandWrapper" data-frequency="1000"><span class="range__glow"></span></div>';
  return element;
};

const LOUD = [{ x: 1000, y: MAX_GAIN }];
const QUIET = [{ x: 1000, y: MIN_GAIN }];

/** A frame `ms` after the last, as the capture would publish it. */
const frame = (graphPoints: TFrame['graphPoints'], ms: number) =>
  act(() => {
    now += ms;
    deliver({ graphPoints: [...graphPoints] });
  });

const lightOf = (element: HTMLElement) =>
  Number(
    element.querySelector<HTMLElement>('.range__glow')?.style.opacity ?? 'NaN',
  );

describe('the music’s light inside a slider', () => {
  it('rises quickly but not in one frame, and falls slowly', () => {
    const element = row();
    render(<BandLevels row={element} />);
    frame(QUIET, 33);
    expect(lightOf(element)).toBe(0);

    // One frame of a loud band lights it a third of the way, not all of it.
    frame(LOUD, 33);
    const first = lightOf(element);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(1);
    // A quarter of a second more and it is there.
    for (let at = 0; at < 7; at += 1) {
      frame(LOUD, 33);
    }
    expect(lightOf(element)).toBeGreaterThanOrEqual(0.9);

    // The music gone from the band: a frame later the light is still most of
    // the way up, where it used to be out.
    frame(QUIET, 33);
    expect(lightOf(element)).toBeGreaterThan(0.8);
    // And it settles over a second, not in the next frame.
    for (let at = 0; at < 30; at += 1) {
      frame(QUIET, 33);
    }
    expect(lightOf(element)).toBeLessThan(0.2);
  });

  // The control: no spectrum (silence, or no capture) puts it out at once,
  // since no frame may come after to ease it down.
  it('goes out at once with no sound at all', () => {
    const element = row();
    render(<BandLevels row={element} />);
    // The first frame counts no time: there is none before it.
    for (let at = 0; at < 9; at += 1) {
      frame(LOUD, 33);
    }
    expect(lightOf(element)).toBeGreaterThan(0.9);
    frame([], 33);
    expect(lightOf(element)).toBe(0);
  });
});
