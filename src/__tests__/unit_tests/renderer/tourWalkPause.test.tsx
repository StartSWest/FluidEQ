/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A What's New page that walks its feature can be stopped and read (Ivan,
 * 2026-12-11: "can videos be slower or user can pause them?").
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useContext } from 'react';
import useTourFrames, {
  TourClock,
} from '../../../renderer/components/featureTour/useTourFrames';
import WalkSlide from '../../../renderer/components/featureTour/walk/WalkSlide';
import { WALK_PACE } from '../../../renderer/components/featureTour/walk/walkShots';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

let frames: FrameRequestCallback[] = [];
let clock = 0;

const paint = () => {
  const due = frames;
  frames = [];
  due.forEach((frame) => frame(clock));
};

/** Paints `seconds` of the reader's time, a tenth at a time. */
const pass = (seconds: number) =>
  act(() => {
    for (let tenth = 0; tenth < seconds * 10; tenth += 1) {
      clock += 100;
      paint();
    }
  });

beforeEach(() => {
  frames = [];
  clock = 0;
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((frame) => frames.push(frame));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
});

afterEach(() => jest.restoreAllMocks());

const SHOTS = [
  { point: 1, seconds: 2 },
  { point: 2, seconds: 2 },
  { point: 3, seconds: 2 },
] as const;

/** The drawing: which moment it is at, and whether its clock stands. */
const Drawing = ({ shot }: { shot: number }) => {
  const { isPaused } = useContext(TourClock);
  return <p data-testid="drawing">{`${shot} ${isPaused ? 'still' : 'on'}`}</p>;
};

const slide = () =>
  render(
    <WalkSlide
      prefix="tour.v27.controls"
      onOpen={() => undefined}
      Drawing={Drawing}
      shots={SHOTS}
      still={2}
      width={1600}
      height={900}
    />,
  );
const drawing = () => screen.getByTestId('drawing').textContent;

describe('a page that walks its feature', () => {
  it('takes its time over each moment', () => {
    slide();
    pass(2.4);
    expect(drawing()).toBe('0 on');
    pass(2 * WALK_PACE - 2);
    expect(drawing()).toBe('1 on');
  });

  it('stands where it is paused, and goes on from there', () => {
    slide();
    pass(1);
    fireEvent.click(screen.getByRole('button', { name: 'library.pause' }));
    pass(20);
    expect(drawing()).toBe('0 still');
    fireEvent.click(screen.getByRole('button', { name: 'library.play' }));
    pass(2);
    expect(drawing()).toBe('0 on');
    pass(1);
    expect(drawing()).toBe('1 on');
  });

  it('goes on from a step pressed while it stands', () => {
    slide();
    fireEvent.click(screen.getByRole('button', { name: 'library.pause' }));
    fireEvent.click(
      screen.getByRole('button', { name: /tour\.v27\.controls\.point3/ }),
    );
    expect(drawing()).toBe('2 on');
  });
});

describe("a drawing's own clock", () => {
  it('adds nothing while it is paused', () => {
    const seen: number[] = [];
    const Clocked = () => {
      useTourFrames((seconds) => seen.push(seconds), { fps: 10 });
      return null;
    };
    const at = (isPaused: boolean) => (
      <TourClock.Provider value={{ isPaused, pace: 2 }}>
        <Clocked />
      </TourClock.Provider>
    );
    const { rerender } = render(at(false));
    pass(2);
    const before = seen[seen.length - 1];
    expect(before).toBeCloseTo(0.95, 1);
    rerender(at(true));
    pass(10);
    rerender(at(false));
    pass(0.2);
    expect(seen[seen.length - 1]).toBeLessThan(before + 0.2);
  });
});
