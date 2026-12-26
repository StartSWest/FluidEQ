/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { onceItStands, standsWhen } from 'renderer/crossing/standing';

/**
 * The window that comes is seen once all of it is painted for the place it has
 * (Ivan, 2026-12-25: "when doing the show swipe the band sliders part flickers
 * like repaints to position").
 */
let frames: FrameRequestCallback[] = [];
const frame = () => {
  const now = frames;
  frames = [];
  now.forEach((each) => each(0));
};

beforeEach(() => {
  frames = [];
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
});
afterEach(() => {
  jest.restoreAllMocks();
});

const never = () => false;

it('goes after three frames with everything in its place, and once', () => {
  const go = jest.fn();
  const forget = standsWhen(() => true);
  onceItStands(go, never);
  frame();
  frame();
  expect(go).not.toHaveBeenCalled();
  frame();
  expect(go).toHaveBeenCalledTimes(1);
  frame();
  expect(go).toHaveBeenCalledTimes(1);
  forget();
});

it('waits for a part that is not there yet, and counts again when one moves', () => {
  let isThere = true;
  const go = jest.fn();
  const forget = standsWhen(() => isThere);
  onceItStands(go, never);
  frame();
  frame();
  // Its room is another by the third frame, as the page is laid out.
  isThere = false;
  for (let count = 0; count < 20; count += 1) {
    frame();
  }
  expect(go).not.toHaveBeenCalled();
  isThere = true;
  frame();
  frame();
  expect(go).not.toHaveBeenCalled();
  frame();
  expect(go).toHaveBeenCalledTimes(1);
  forget();
});

it('waits for nobody who has left the page', () => {
  const go = jest.fn();
  standsWhen(() => false)();
  onceItStands(go, never);
  frame();
  frame();
  frame();
  expect(go).toHaveBeenCalledTimes(1);
});

it('asks for no more frames once the change is over', () => {
  let isOver = false;
  const go = jest.fn();
  const forget = standsWhen(() => false);
  onceItStands(go, () => isOver);
  frame();
  expect(frames).toHaveLength(1);
  isOver = true;
  frame();
  expect(frames).toHaveLength(0);
  expect(go).not.toHaveBeenCalled();
  forget();
});
