/** @jest-environment jsdom */

/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What's New's walk of the knob EQ, drawn: its needles read the level the
 * walk makes up, and its third step is Isolate, where they fall to what the
 * stage alone changes.
 *
 * Drawn here with the app's own live audio, because the harness the walk is
 * looked at in stands a mock in its place whose pictures ignore the frames
 * they are handed: there the needles sat on the harness's own music at every
 * step, and nothing on screen could say whether the walk's level reached
 * them (2026-12-11).
 */

import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import { loadLocale } from 'common/i18n';
import KnobEqLive, {
  KNOB_EQ_SHOTS,
} from 'renderer/components/featureTour/live27/KnobEqLive';
import { TourClock } from 'renderer/components/featureTour/useTourFrames';
import { I18nProvider } from 'renderer/utils/I18nContext';

const frames = new Map<number, FrameRequestCallback>();
let frameId = 0;
let clock = 0;

/** Paints the frames asked for so far, 16 ms after the last. */
const paintFrames = (count: number) => {
  for (let frame = 0; frame < count; frame += 1) {
    clock += 16;
    const at = clock;
    const callbacks = [...frames.values()];
    frames.clear();
    act(() => callbacks.forEach((callback) => callback(at)));
  }
};

/** Long enough for a needle to arrive: it closes a fifth of the way a frame. */
const SETTLE_FRAMES = 120;

/**
 * The walk standing still at one of its moments, which is when the level it
 * makes up is one level and not a swaying one.
 */
const walkAt = (shot: number) => (
  <I18nProvider>
    <TourClock.Provider value={{ isPaused: true, pace: 1 }}>
      <KnobEqLive shot={shot} />
    </TourClock.Provider>
  </I18nProvider>
);

/**
 * The walk drawn and settled: the window's tab strips measure their lit tab
 * again when its underline arrives, which a mutation observer reports just
 * after the render, inside an act that waits.
 */
const draw = async (shot: number) => {
  const view = render(walkAt(shot));
  await act(async () => undefined);
  return view;
};

/** Each needle's turn, in degrees from upright: left, then right. */
const needles = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll('.dsp-knob-eq__meter > g[transform]'),
  ).map((needle) =>
    Number(
      /rotate\((-?[\d.]+)/.exec(needle.getAttribute('transform') ?? '')?.[1],
    ),
  );

/** Where a needle rests with no sound at all. */
const REST = -47;

const isolateIsOn = (container: HTMLElement) =>
  container.querySelector('.dsp-monitor-isolate-label.is-on') !== null;

/** The first moment of the walk's third step, and its last. */
const pressed = KNOB_EQ_SHOTS.findIndex(({ point }) => point === 3);
const isolated = KNOB_EQ_SHOTS.length - 1;

beforeAll(() => loadLocale('en'));

beforeEach(() => {
  frames.clear();
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frameId += 1;
    frames.set(frameId, callback);
    return frameId;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

describe('What’s New’s walk of the knob EQ', () => {
  it('ends on Isolate: its third step presses the switch, then shows it on', async () => {
    expect(pressed).toBeGreaterThan(0);
    expect(KNOB_EQ_SHOTS[pressed].press).toBe('left');
    expect(isolated).toBeGreaterThan(pressed);

    const before = await draw(pressed);
    expect(
      before.container.querySelector(KNOB_EQ_SHOTS[pressed].spot ?? 'none'),
    ).not.toBeNull();
    expect(isolateIsOn(before.container)).toBe(false);
    before.unmount();

    const after = await draw(isolated);
    expect(isolateIsOn(after.container)).toBe(true);
  });

  it('moves its needles by the level it makes up, well over their rest', async () => {
    const { container } = await draw(pressed);
    paintFrames(SETTLE_FRAMES);
    const turns = needles(container);
    expect(turns).toHaveLength(2);
    // Levelled music stands near 0 VU: past the middle of the scale.
    turns.forEach((turn) => expect(turn).toBeGreaterThan(0));
  });

  it('lets them fall once Isolate is on: what a stage changes is a small part of a record', async () => {
    const view = await draw(pressed);
    paintFrames(SETTLE_FRAMES);
    const whole = needles(view.container);

    view.rerender(walkAt(isolated));
    await act(async () => undefined);
    paintFrames(SETTLE_FRAMES);
    const alone = needles(view.container);

    expect(alone).toHaveLength(2);
    alone.forEach((turn, side) => {
      // Clearly lower, and still off its rest: something is playing.
      expect(turn).toBeLessThan(whole[side] - 15);
      expect(turn).toBeGreaterThan(REST + 5);
    });
  });

  it('shows no menu and no picker: the rack’s frames and materials are not in the app', () => {
    KNOB_EQ_SHOTS.forEach((_shot, at) => {
      const { container, unmount } = render(walkAt(at));
      expect(
        container.querySelector('.actions-menu__panel, .controls-picker'),
      ).toBeNull();
      unmount();
    });
  });
});
