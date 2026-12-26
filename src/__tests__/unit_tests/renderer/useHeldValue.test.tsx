/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, fireEvent, renderHook } from '@testing-library/react';
import { useState } from 'react';
import useHeldValue from 'renderer/utils/useHeldValue';

let frames: FrameRequestCallback[];
let clock: number;

/** So many milliseconds go by, with the frames that are asked for in them. */
const pass = async (ms: number) => {
  for (let gone = 0; gone < ms; gone += 4) {
    clock += 4;
    const due = frames;
    const now = clock;
    frames = [];
    // eslint-disable-next-line no-await-in-loop -- one frame after another is what is being played
    await act(async () => due.forEach((frame) => frame(now)));
  }
};

beforeEach(() => {
  frames = [];
  clock = 1000;
  jest.spyOn(performance, 'now').mockImplementation(() => clock);
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
    frames.push(frame);
    return frames.length;
  });
});

afterEach(() => {
  fireEvent.pointerUp(window);
  jest.restoreAllMocks();
});

/** A page that keeps what it is told, and takes `cost` ms to be drawn for it. */
const page = (cost: number) => {
  const told: number[] = [];
  const view = renderHook(() => {
    const [stored, setStored] = useState(0);
    return useHeldValue(stored, (next) => {
      told.push(next);
      clock += cost;
      setStored(next);
    });
  });
  return {
    told,
    view,
    turn: (next: number) => view.result.current.change(next),
  };
};

describe('a value under the hand', () => {
  it('is told as it is made where no hand holds it', () => {
    const { told, view, turn } = page(10);
    act(() => turn(1));
    act(() => turn(2));
    expect(told).toEqual([1, 2]);
    expect(view.result.current.value).toBe(2);
  });

  it('follows the hand at every move, and its page only as it can', async () => {
    const { told, view, turn } = page(20);
    fireEvent.pointerDown(window);
    await act(async () => turn(1));
    expect(told).toEqual([1]);
    await act(async () => turn(2));
    await act(async () => turn(3));
    expect(view.result.current.value).toBe(3);
    // Three times what the last telling cost, for the window itself.
    await pass(56);
    expect(told).toEqual([1]);
    await pass(12);
    expect(told).toEqual([1, 3]);
  });

  it('is told at once where the hand leaves it, and once', async () => {
    const { told, view, turn } = page(20);
    fireEvent.pointerDown(window);
    await act(async () => turn(1));
    await act(async () => turn(5));
    await act(async () => {
      fireEvent.pointerUp(window);
    });
    expect(told).toEqual([1, 5]);
    await pass(200);
    expect(told).toEqual([1, 5]);
    expect(view.result.current.value).toBe(5);
  });

  it('is the page’s again once the hand has let go', async () => {
    const { told, view, turn } = page(0);
    fireEvent.pointerDown(window);
    await act(async () => turn(4));
    await act(async () => {
      fireEvent.pointerUp(window);
    });
    act(() => turn(0));
    expect(told).toEqual([4, 0]);
    expect(view.result.current.value).toBe(0);
  });
});
