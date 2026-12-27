/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * When the window is whole (`shell/appSettled.ts`): the app in place, its
 * letters loaded, nothing saying it is on its way, and two frames drawn
 * after that with still nothing on its way. Made of the things themselves:
 * no clock is run here, only frames and promises settled by hand.
 */

import { act, render } from '@testing-library/react';
import type { TPageArrivals } from 'common/windowMode';
import watchAppSettled, {
  settling,
  settlingUntil,
  StillComing,
  stillOnTheirWay,
  useSettling,
} from 'renderer/shell/appSettled';

let frames: FrameRequestCallback[] = [];
/** One frame drawn: whatever waited for it runs. */
const frame = () => {
  const due = frames;
  frames = [];
  due.forEach((each) => each(0));
};
const turns = async () => {
  for (let turn = 0; turn < 6; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn after another is the point
    await Promise.resolve();
  }
};
/** A promise settled by hand. */
const pending = () => {
  let settle: () => void = () => {};
  let fail: () => void = () => {};
  const promise = new Promise<void>((resolve, reject) => {
    settle = resolve;
    fail = () => reject(new Error('no letters'));
  });
  return { promise, settle, fail };
};
/** The window watched, with what it said when it said it was whole. */
const watched = (letters: Promise<unknown> = Promise.resolve()) => {
  const whole = watchAppSettled(letters);
  const said: { parts?: TPageArrivals } = {};
  whole.settled
    .then((parts) => {
      said.parts = parts;
      return undefined;
    })
    .catch(() => undefined);
  return { whole, said };
};
/** Whatever was said to be on its way, ended by the test that said it. */
const ends: (() => void)[] = [];
const onItsWay = (name: string) => {
  const here = settling(name);
  ends.push(here);
  return here;
};
/** Two frames drawn, and what follows from them. */
const twoFrames = async () => {
  await turns();
  frame();
  frame();
  await turns();
};

let clock = 0;

beforeEach(() => {
  frames = [];
  clock = 0;
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
  jest.spyOn(performance, 'now').mockImplementation(() => clock);
  document.body.replaceChildren();
});

afterEach(() => {
  ends.splice(0).forEach((end) => end());
  // A picture left waited for by a case that failed would be on its way in
  // every case after it.
  [...document.images].forEach((left) =>
    left.dispatchEvent(new Event('error')),
  );
  jest.restoreAllMocks();
});

it('is whole two frames after the app is in place with nothing on its way', async () => {
  const { whole, said } = watched();
  // Not before the app is in place, whatever is drawn.
  await twoFrames();
  expect(said.parts).toBeUndefined();

  whole.inPlace();
  await turns();
  frame();
  await turns();
  // One frame is drawn before the browser paints what was put in place.
  expect(said.parts).toBeUndefined();
  frame();
  await turns();
  expect(said.parts).toBeDefined();
});

it('waits for every part that says it is on its way, and looks again when the last is here', async () => {
  const { whole, said } = watched();
  const state = onItsWay('state');
  const scene = onItsWay('scene');
  whole.inPlace();
  await twoFrames();
  expect(said.parts).toBeUndefined();
  expect(stillOnTheirWay()).toEqual(['state', 'scene']);

  state();
  await twoFrames();
  expect(said.parts).toBeUndefined();

  scene();
  await twoFrames();
  expect(said.parts).toBeDefined();
});

it('is not whole if something sets out between the two frames', async () => {
  const { whole, said } = watched();
  whole.inPlace();
  await turns();
  frame();
  // The page that was just put in place asks for its own late part.
  const late = onItsWay('page');
  frame();
  await turns();
  expect(said.parts).toBeUndefined();
  late();
  await twoFrames();
  expect(said.parts).toBeDefined();
});

it('waits for its letters, and counts letters that cannot be loaded as there', async () => {
  const letters = pending();
  const { whole, said } = watched(letters.promise);
  whole.inPlace();
  await twoFrames();
  expect(said.parts).toBeUndefined();
  expect(stillOnTheirWay()).toEqual(['letters']);
  // Drawn in the next of the stack: a window that never showed would be worse.
  letters.fail();
  await twoFrames();
  expect(said.parts).toBeDefined();
});

describe('the pictures in the page', () => {
  const picture = ({ isComplete = false, isLazy = false } = {}) => {
    const made = document.createElement('img');
    Object.defineProperty(made, 'complete', { value: isComplete });
    if (isLazy) {
      made.loading = 'lazy';
    }
    return made;
  };

  it('are waited for, each until it has loaded or cannot', async () => {
    const loads = picture();
    const breaks = picture();
    document.body.append(loads, breaks, picture({ isComplete: true }));
    const { whole, said } = watched();
    whole.inPlace();
    await turns();
    expect(stillOnTheirWay()).toEqual(['picture', 'picture']);
    loads.dispatchEvent(new Event('load'));
    await twoFrames();
    expect(said.parts).toBeUndefined();
    breaks.dispatchEvent(new Event('error'));
    await twoFrames();
    expect(said.parts).toBeDefined();
  });

  it('are not waited for where they come from the network: a server may never answer', async () => {
    const { whole, said } = watched();
    await turns();
    const far = document.createElement('img');
    far.src = 'https://pictures.example/somebody.png';
    Object.defineProperty(far, 'complete', { value: false });
    document.body.append(far);
    whole.inPlace();
    frame();
    frame();
    await turns();
    expect(said.parts).toBeDefined();
    far.remove();
  });

  it('are not waited for where they wait to be scrolled to', async () => {
    // Loaded only once somebody can see it, which nobody can: for good.
    document.body.append(picture({ isLazy: true }));
    const { whole, said } = watched();
    whole.inPlace();
    await twoFrames();
    expect(said.parts).toBeDefined();
  });

  it('are waited for too when a late part of the window brings them', async () => {
    const { whole, said } = watched();
    const page = onItsWay('page');
    whole.inPlace();
    await turns();
    // The open page arrives, with a picture of its own.
    const late = picture();
    document.body.append(late);
    page();
    await twoFrames();
    expect(said.parts).toBeUndefined();
    expect(stillOnTheirWay()).toEqual(['picture']);
    late.dispatchEvent(new Event('load'));
    await twoFrames();
    expect(said.parts).toBeDefined();
  });

  it('are each waited for once, however often the window is looked at', async () => {
    document.body.append(picture());
    const { whole } = watched();
    const other = onItsWay('state');
    whole.inPlace();
    await turns();
    other();
    await twoFrames();
    expect(stillOnTheirWay()).toEqual(['picture']);
  });
});

it('says it once', async () => {
  const { whole, said } = watched();
  whole.inPlace();
  whole.inPlace();
  await twoFrames();
  expect(said.parts).toBeDefined();
  // What sets out afterwards is the window at work, not the window arriving.
  const later = onItsWay('state');
  later();
  await turns();
  expect(frames).toHaveLength(0);
});

it('says what its arriving was made of: when each part was there, earliest first', async () => {
  // Before anything of the app is drawn: its language, read as the page starts.
  clock = 310;
  const language = pending();
  const read = settlingUntil('language', language.promise);
  const { whole, said } = watched();
  await turns();
  clock = 402.4;
  language.settle();
  await read;
  await turns();
  const state = onItsWay('state');
  clock = 650;
  whole.inPlace();
  clock = 780.6;
  state();
  await turns();
  clock = 795;
  frame();
  frame();
  await turns();
  expect(said.parts).toEqual([
    ['letters', 310],
    ['language', 402],
    ['in place', 650],
    ['state', 781],
    ['whole', 795],
  ]);
});

it('carries on with work that fails as with work that is done', async () => {
  const work = pending();
  const read = settlingUntil('looks', work.promise);
  expect(stillOnTheirWay()).toEqual(['looks']);
  work.fail();
  // The failure is still the caller's to hear.
  await expect(read).rejects.toThrow('no letters');
  expect(stillOnTheirWay()).toEqual([]);
});

describe('a part of the window, as a component says it', () => {
  const Part = ({ isOnItsWay }: { isOnItsWay: boolean }) => {
    useSettling('scene', isOnItsWay);
    return null;
  };

  it('is on its way for as long as it says so', () => {
    const { rerender } = render(<Part isOnItsWay />);
    expect(stillOnTheirWay()).toEqual(['scene']);
    act(() => rerender(<Part isOnItsWay={false} />));
    expect(stillOnTheirWay()).toEqual([]);
  });

  it('is on its way no longer once it is taken off the page, whatever it said last', () => {
    const { unmount } = render(<Part isOnItsWay />);
    expect(stillOnTheirWay()).toEqual(['scene']);
    // A scene that cannot be drawn is taken off the graph: its word goes with it.
    unmount();
    expect(stillOnTheirWay()).toEqual([]);
  });

  it('is the page whose code is still coming, for as long as its place holds nothing else', () => {
    const { unmount } = render(<StillComing />);
    expect(stillOnTheirWay()).toEqual(['page']);
    unmount();
    expect(stillOnTheirWay()).toEqual([]);
  });
});
