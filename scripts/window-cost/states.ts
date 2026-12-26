/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IBrowser } from './browser';
import type { IWindowStart } from './server';

/** The states a window is measured in, and how somebody gets it there. */

interface IBox {
  x: number;
  y: number;
}

/** Where to press the first element a selector finds that is on screen. */
export const middleOf = async (
  window: IBrowser,
  selector: string,
): Promise<IBox> => {
  const box = await window.evaluate<(IBox & { over: string }) | null>(`(() => {
    const seen = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((each) => each.checkVisibility() && each.getBoundingClientRect().width > 0);
    if (!seen) return null;
    seen.scrollIntoView({ block: 'nearest' });
    const { left, top, width, height } = seen.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const front = document.elementFromPoint(x, y);
    const over = !front || seen.contains(front) || front.contains(seen)
      ? ''
      : (front.closest('[role="dialog"], dialog')?.innerText ?? front.getAttribute('class') ?? 'something').slice(0, 80);
    return { x, y, over };
  })()`);
  if (!box) {
    throw new Error(`Nothing on screen answers to ${selector}`);
  }
  // A press that lands on what covers it does nothing, and the state read
  // after it is the one before: a week's note over the window once had the
  // gallery measured as the page under it.
  if (box.over) {
    throw new Error(`${selector} is covered by: ${box.over}`);
  }
  return box;
};

export const press = async (window: IBrowser, selector: string) => {
  const at = await middleOf(window, selector);
  const mouse = (type: string, more: object = {}) =>
    window.page('Input.dispatchMouseEvent', { type, ...at, ...more });
  await mouse('mouseMoved');
  await mouse('mousePressed', { button: 'left', buttons: 1, clickCount: 1 });
  await mouse('mouseReleased', { button: 'left', clickCount: 1 });
};

/** The one of `selector`'s elements with exactly these words in it. */
export const pressNamed = async (
  window: IBrowser,
  selector: string,
  words: string,
) => {
  await window.evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})]
    .forEach((each) => each.toggleAttribute('data-window-cost',
      each.innerText.trim() === ${JSON.stringify(words)}))`);
  await press(window, '[data-window-cost]');
};

export const tab = (place: string) =>
  place === 'eq'
    ? '[role="tab"][aria-label="EQ"], [role="tab"][aria-label="Equalizer"]'
    : `[role="tab"][data-place="${place}"]`;

export interface IState {
  name: string;
  start: IWindowStart;
  /** What is done after the window has opened, before it is read. */
  reach?: (window: IBrowser) => Promise<void>;
  /**
   * Seconds it is left alone first. A graph slows down after ten of silence
   * (`sceneRest.ts`), the pet falls asleep after thirty, and a graph that
   * stands still waits for the music's wheel, close to forty: a window read
   * as it opened is not one at rest.
   */
  aloneFor?: number;
}

/** The visualizer lent to whoever has Plus (`harness/scene.ts`). */
export const FIRST_SCENE = 'premium:window-cost-lights';

/** Out of sight, as a window minimised is: the page is told it is hidden. */
const minimise = async (window: IBrowser) => {
  const { windowId } = await window.page<{ windowId: number }>(
    'Browser.getWindowForTarget',
  );
  await window.browser('Browser.setWindowBounds', {
    windowId,
    bounds: { windowState: 'minimized' },
  });
  // Not every headless browser hides a minimised page; another tab over it
  // does, and is the same to the page.
  if (!(await window.evaluate<boolean>('document.hidden'))) {
    await window.browser('Target.createTarget', { url: 'about:blank' });
  }
  if (!(await window.evaluate<boolean>('document.hidden'))) {
    throw new Error('The page still says it can be seen.');
  }
};

/** The Plus tab, and in it the scenes everybody shares. */
const openGallery = async (window: IBrowser) => {
  await press(window, tab('community'));
  // Until it is there, and not for so many frames: they are four times
  // shorter on one display than on another.
  await window.evaluate(`(async () => {
    const isThere = () => [...document.querySelectorAll('.community__channel-name')]
      .some((each) => each.innerText.trim() === 'Scenes' && each.checkVisibility());
    for (let turn = 0; !isThere(); turn += 1) {
      if (turn === 200) throw new Error('The Plus tab never named its scenes');
      windowCost.startFrames();
      await windowCost.stopFrames(5);
    }
  })()`);
  await pressNamed(window, '.community__channel-name', 'Scenes');
};

/** Down the gallery to its last scene, asking for more at each foot of it. */
const lookThroughGallery = async (window: IBrowser) => {
  await openGallery(window);
  await window.evaluate(`(async () => {
    windowCost.startFrames();
    await windowCost.stopFrames(20);
    let seen = -1;
    for (let still = 0; still < 6; ) {
      const cards = document.querySelectorAll('.gallery-card');
      still = cards.length === seen ? still + 1 : 0;
      seen = cards.length;
      cards[cards.length - 1]?.scrollIntoView({ block: 'end' });
      document.querySelector('.gallery-more button')?.click();
      windowCost.startFrames();
      await windowCost.stopFrames(10);
    }
    if (seen < 100) throw new Error('Only ' + seen + ' scenes in the gallery');
  })()`);
};

export const STATES: readonly IState[] = [
  { name: 'just opened, quiet', start: {} },
  { name: 'left alone, quiet', start: {}, aloneFor: 50 },
  { name: 'EQ, music', start: { music: true } },
  {
    name: 'EQ, a scene on the graph',
    start: { music: true, plus: true, look: FIRST_SCENE },
  },
  {
    name: 'Library, 14,000 songs',
    start: { music: true },
    reach: (window) => press(window, tab('library')),
  },
  {
    name: 'DSP',
    start: { music: true },
    reach: (window) => press(window, tab('dsp')),
  },
  {
    name: 'Plus and its gallery',
    start: { music: true, plus: true },
    reach: openGallery,
  },
  {
    name: 'the whole gallery looked through',
    start: { plus: true },
    reach: lookThroughGallery,
  },
  {
    name: 'the whole gallery, pictures by address',
    start: { plus: true, picturesByAddress: true },
    reach: lookThroughGallery,
  },
  { name: 'compact player', start: { music: true, player: true } },
  { name: 'minimised, music', start: { music: true }, reach: minimise },
  { name: 'minimised, quiet', start: {}, reach: minimise },
];

/** The pages somebody goes round in an hour, in the order of the tabs. */
export const ROUND = [
  'community',
  'share',
  'mic',
  'games',
  'dsp',
  'library',
  'karaoke',
  'eq',
] as const;
