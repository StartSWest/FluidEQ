/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A bar that has no room for its actions' words is never painted with them
 * (Ivan, 2026-12-20: "first shows the full text and looks like it shows 2
 * lines then it contracts ... shows only when is fully as it should
 * display"). The words used to be taken off by a state set from the size
 * observer, which React rendered in a later task: one frame of a wrapped
 * bar on every page opened.
 *
 * Two moments are held here. The first paint: the answer is there when the
 * render returns, with the observer never having spoken. A resize: the
 * answer is in the document when the observer's own call returns, outside
 * `act`, which is where the browser paints from.
 */

import { act, render } from '@testing-library/react';
import useBarWords from 'renderer/dsp/useBarWords';

let mockSpeak: (() => void) | undefined;
class MockSizeObserver {
  constructor(callback: () => void) {
    mockSpeak = callback;
  }

  observe = jest.fn();

  unobserve = jest.fn();

  disconnect = jest.fn();
}

/**
 * The observer speaking as the browser has it speak: from no test's `act`,
 * between a frame's layout and its paint. React is told so for the length
 * of the call, or it takes the update for one a test forgot to wrap.
 */
const speak = () => {
  const before: unknown = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', false);
  try {
    mockSpeak?.();
  } finally {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', before);
  }
};

/** The line's width, and the width its words need to stand on one row. */
let lineWidth = 0;
const WORDS_NEED = 600;

const Bar = ({ words }: { words: string }) => {
  // The line breaks while its words are shown in less than they need.
  const wraps = (element: HTMLElement) =>
    element.dataset.words === 'shown' && lineWidth < WORDS_NEED;
  const bar = useBarWords(words, wraps);
  return (
    <div
      data-testid="line"
      data-words={bar.showWords ? 'shown' : 'hidden'}
      ref={bar.lineRef}
    />
  );
};

const stableWraps = (element: HTMLElement) =>
  element.dataset.words === 'shown' && lineWidth < WORDS_NEED;
const StableBar = ({ words }: { words: string }) => {
  const bar = useBarWords(words, stableWraps);
  return (
    <div
      data-testid="line"
      data-words={bar.showWords ? 'shown' : 'hidden'}
      ref={bar.lineRef}
    />
  );
};

/** What the bar needs with glyphs alone, and with its caption given up too. */
const GLYPHS_NEED = 300;
const stepWraps = (element: HTMLElement) => {
  const need = { words: WORDS_NEED, glyphs: GLYPHS_NEED, tight: 0 }[
    element.dataset.fit as 'words' | 'glyphs' | 'tight'
  ];
  return lineWidth < need;
};
const fitOf = (bar: { showWords: boolean; tight: boolean }) => {
  if (bar.showWords) {
    return 'words';
  }
  return bar.tight ? 'tight' : 'glyphs';
};
const TwoStepBar = () => {
  const bar = useBarWords('en', stepWraps, 2);
  return <div data-testid="line" data-fit={fitOf(bar)} ref={bar.lineRef} />;
};

const originalObserver = globalThis.ResizeObserver;
beforeEach(() => {
  mockSpeak = undefined;
  Object.assign(globalThis, { ResizeObserver: MockSizeObserver });
  jest
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockImplementation(() => lineWidth);
});
afterEach(() => {
  Object.assign(globalThis, { ResizeObserver: originalObserver });
  jest.restoreAllMocks();
});

describe('a bar’s words, decided before the bar is painted', () => {
  it('opens without its words where they do not fit, the observer unheard', () => {
    lineWidth = 400;
    const { getByTestId } = render(<StableBar words="en" />);
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });

  it('opens with its words where they fit', () => {
    lineWidth = 900;
    const { getByTestId } = render(<StableBar words="en" />);
    expect(getByTestId('line').dataset.words).toBe('shown');
  });

  it('takes the words off inside the observer’s own call when the bar narrows', () => {
    lineWidth = 900;
    const { getByTestId } = render(<StableBar words="en" />);
    lineWidth = 400;
    // What the document says when this returns is what the browser paints.
    speak();
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });

  it('gives them back in that same call once there is room again', () => {
    lineWidth = 400;
    const { getByTestId } = render(<StableBar words="en" />);
    lineWidth = 900;
    speak();
    expect(getByTestId('line').dataset.words).toBe('shown');
  });

  it('never leaves words on a wider line that still breaks', () => {
    lineWidth = 400;
    const { getByTestId } = render(<StableBar words="en" />);
    // Wider than where it broke, and still not enough for the words.
    lineWidth = 500;
    speak();
    expect(getByTestId('line').dataset.words).toBe('hidden');
    // And it has learnt that width: the same line again tries nothing.
    speak();
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });

  it('tries another language’s words afresh, settled before the paint', () => {
    lineWidth = 400;
    const { getByTestId, rerender } = render(<StableBar words="de" />);
    expect(getByTestId('line').dataset.words).toBe('hidden');
    lineWidth = 900;
    act(() => rerender(<StableBar words="en" />));
    expect(getByTestId('line').dataset.words).toBe('shown');
  });

  it('takes a report made while it is still being attached, inside the commit', () => {
    // A stand-in that reports the moment it is asked to watch
    // (`dspLiveDisplays.test.tsx` has one): React cannot flush there, and
    // said so twice a case before this was told apart.
    const eagerObserver = jest.fn((report: () => void) => ({
      observe: () => report(),
      unobserve: () => undefined,
      disconnect: () => undefined,
    }));
    Object.assign(globalThis, { ResizeObserver: eagerObserver });
    lineWidth = 400;
    const { getByTestId } = render(<StableBar words="en" />);
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });

  it('gives up a second thing where glyphs alone still break the line', () => {
    // The chain's bar on a small screen: 20px short with glyphs alone, its
    // switches on a row of their own (Ivan, 2026-12-20: "fix the dsp one
    // line dude").
    lineWidth = 250;
    const { getByTestId } = render(<TwoStepBar />);
    expect(getByTestId('line').dataset.fit).toBe('tight');
    // Room for the glyphs and the caption, not for the words: one step back,
    // in the observer's own call, and no further.
    lineWidth = 400;
    speak();
    expect(getByTestId('line').dataset.fit).toBe('glyphs');
    // Room for everything: both steps back in the one call.
    lineWidth = 900;
    speak();
    expect(getByTestId('line').dataset.fit).toBe('words');
    // And both taken again in one call when the room goes.
    lineWidth = 250;
    speak();
    expect(getByTestId('line').dataset.fit).toBe('tight');
  });

  it('settles where giving a step up makes the bar itself wider', () => {
    // The chain's bar at a 1600px window (Fluid Admin's Studio bench,
    // 2026-12-20): with its caption gone it stood wider than the width it
    // broke at with it, so it stepped back, broke, stepped again, and React
    // stopped the page at its maximum update depth.
    const widthOf = (fit: string | undefined) => (fit === 'tight' ? 1612 : 1600);
    jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function measured(this: HTMLElement) {
        return widthOf(this.dataset.fit);
      });
    const needs = { words: 2000, glyphs: 1605, tight: 0 };
    const shifting = (element: HTMLElement) =>
      element.clientWidth <
      needs[element.dataset.fit as 'words' | 'glyphs' | 'tight'];
    const ShiftingBar = () => {
      const bar = useBarWords('en', shifting, 2);
      return (
        <div data-testid="line" data-fit={fitOf(bar)} ref={bar.lineRef} />
      );
    };
    const { getByTestId } = render(<ShiftingBar />);
    expect(getByTestId('line').dataset.fit).toBe('tight');
    // The same window again moves nothing.
    speak();
    expect(getByTestId('line').dataset.fit).toBe('tight');
  });

  it('keeps a bar of one step at its glyphs however narrow it gets', () => {
    lineWidth = 100;
    const { getByTestId } = render(<StableBar words="en" />);
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });

  it('settles as well when the question itself is a new function each time', () => {
    lineWidth = 400;
    const { getByTestId } = render(<Bar words="en" />);
    expect(getByTestId('line').dataset.words).toBe('hidden');
  });
});
