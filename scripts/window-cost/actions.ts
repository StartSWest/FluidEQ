/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IBrowser } from './browser';
import inTurn from './inTurn';
import { countersOf } from './readings';
import { middleOf, press, pressNamed, tab } from './states';

/** What somebody does, and how long the window makes them wait for it. */

export interface IFelt {
  /** The slowest answer to a press or a key, to the paint that shows it. */
  answerMs: number;
  /** The longest the window drew nothing. */
  longestGapMs: number;
  /** The longest single frame's work. */
  longestFrameMs: number;
  /** All the main thread spent on it. */
  workMs: number;
}

export interface IAction {
  name: string;
  /** Where it is done from; the EQ page when absent. */
  on?: string;
  /** What has to be so first, and is not timed. */
  ready?: (window: IBrowser) => Promise<void>;
  run: (window: IBrowser) => Promise<void>;
}

const key = async (window: IBrowser, name: string, text?: string) => {
  const windowsVirtualKeyCode =
    { F1: 112, Escape: 27 }[name] ?? name.toUpperCase().charCodeAt(0);
  const each = { key: name, windowsVirtualKeyCode };
  await window.page('Input.dispatchKeyEvent', {
    type: text === undefined ? 'rawKeyDown' : 'keyDown',
    ...each,
    text,
  });
  await window.page('Input.dispatchKeyEvent', { type: 'keyUp', ...each });
};

/** A drag of sixty steps, each sent once the page has taken the last. */
const drag = async (window: IBrowser, selector: string, byY: number) => {
  const { x, y } = await middleOf(window, selector);
  const mouse = (type: string, atY: number, more: object = {}) =>
    window.page('Input.dispatchMouseEvent', {
      type,
      x,
      y: atY,
      button: 'left',
      buttons: 1,
      ...more,
    });
  await mouse('mousePressed', y, { clickCount: 1 });
  for (let step = 1; step <= 60; step += 1) {
    const turn = Math.sin((step / 60) * Math.PI * 2);
    await mouse('mouseMoved', y + turn * byY);
  }
  await mouse('mouseReleased', y, { buttons: 0, clickCount: 1 });
};

const wheel = async (window: IBrowser, selector: string) => {
  const at = await middleOf(window, selector);
  for (let turn = 0; turn < 40; turn += 1) {
    await window.page('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      ...at,
      deltaX: 0,
      deltaY: turn < 30 ? 600 : -600,
    });
  }
};

export const ACTIONS: readonly IAction[] = [
  ...[
    'dsp',
    'library',
    'karaoke',
    'mic',
    'games',
    'share',
    'community',
    'eq',
  ].map((place): IAction => ({
    name: `page: ${place}`,
    on: place === 'eq' ? 'dsp' : 'eq',
    run: (window) => press(window, tab(place)),
  })),
  { name: 'dialog: Help', run: (window) => key(window, 'F1') },
  {
    name: 'slider: a band',
    run: (window) => drag(window, '.band input[type="range"]', 60),
  },
  {
    name: 'knob: the DSP page',
    on: 'dsp',
    // A filter that is off holds its knobs still.
    ready: (window) =>
      pressNamed(window, '.dsp-studio button', 'Live leveling'),
    run: (window) => drag(window, '.dsp-studio .knob:not(.knob--disabled)', 60),
  },
  {
    name: 'preset: another one',
    run: async (window) => press(window, '.preset-list-item:nth-child(2)'),
  },
  {
    name: 'Library: scrolling',
    on: 'library',
    run: (window) => wheel(window, '.library-main'),
  },
  {
    name: 'Library: typing in its search',
    on: 'library',
    run: async (window) => {
      await press(window, '.library-search__input');
      await inTurn([...'river signal'], (letter) =>
        key(window, letter, letter),
      );
    },
  },
];

const goTo = async (window: IBrowser, place: string) => {
  await window.evaluate('windowCost.startFrames()');
  await key(window, 'Escape');
  await press(window, tab(place));
  await window.evaluate('windowCost.stopFrames()');
};

export const feel = async (
  window: IBrowser,
  { on = 'eq', ready, run }: IAction,
): Promise<IFelt> => {
  await goTo(window, on);
  await ready?.(window);
  await window.evaluate('windowCost.arm(), windowCost.startFrames()');
  const before = await countersOf(window);
  await run(window);
  const { longestGapMs } = await window.evaluate<{ longestGapMs: number }>(
    'windowCost.stopFrames(20)',
  );
  const after = await countersOf(window);
  const { answerMs, longestFrameMs } = await window.evaluate<
    Pick<IFelt, 'answerMs' | 'longestFrameMs'>
  >(`({
    answerMs: Math.max(0, ...windowCost.events.map(({ duration }) => duration)),
    longestFrameMs: Math.max(0, ...windowCost.longFrames.map(({ duration }) => duration)),
  })`);
  return {
    answerMs,
    longestFrameMs,
    longestGapMs,
    workMs: (after.TaskDuration - before.TaskDuration) * 1000,
  };
};
