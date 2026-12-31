/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Work asked of the window's page for a tool (`studioChat/windowAsks.ts`),
 * with a page that may sleep: it is woken for the ask and kept until it has
 * answered, and its going to sleep is never taken for its going away.
 */

import { EventEmitter } from 'events';
import type { WebContents } from 'electron';
import createWindowAsks from '../../../main/studioChat/windowAsks';
import { sleeperPageUrl } from '../../../main/sleeperPage';
import {
  createWindowPage,
  registerWindowPage,
  type IWindowPage,
} from '../../../main/windowPage';
import { WINDOW_REST_KEEP_CHANNEL } from '../../../common/windowMode';

const APP = 'file:///app/index.html';
const SLEEPER = sleeperPageUrl('#000000');

interface IAsk {
  id: number;
  what: string;
}

const turns = async () => {
  for (let turn = 0; turn < 8; turn += 1) {
    await Promise.resolve();
  }
};

/** A window's page as main holds it, and the asks made of it. */
const setup = () => {
  const emitter = new EventEmitter();
  const send = jest.fn();
  const state = { isDestroyed: false };
  const contents = Object.assign(emitter, {
    send,
    isDestroyed: () => state.isDestroyed,
  });
  const stop = new AbortController();
  const held = { now: 0, taken: 0 };
  const asks = createWindowAsks<IAsk, string>({
    channel: 'an-ask',
    pageOf: () => contents as unknown as WebContents,
    signalOf: () => stop.signal,
    read: (raw) => String(raw),
    keep: () => {
      held.now += 1;
      held.taken += 1;
      return () => {
        held.now -= 1;
      };
    },
  });
  /** Where the window was taken, in order. */
  const loads: string[] = [];
  /**
   * The page kept by main for this window, as the window makes it: a load
   * says it is on its way and in, and the page answers that it has the
   * picture it was given to keep.
   */
  const kept = () => {
    const page: IWindowPage = createWindowPage({
      contents: {
        capturePage: () =>
          Promise.resolve({
            isEmpty: () => false,
            toJPEG: () => Buffer.from('a picture'),
          }),
        loadURL: (url) => {
          loads.push(url);
          page.navigating(url);
          page.navigated(url);
          return Promise.resolve();
        },
        setBackgroundThrottling: () => undefined,
        send: (channel, ...args) => {
          send(channel, ...args);
          if (channel === WINDOW_REST_KEEP_CHANNEL) {
            page.pictureKept(true);
          }
        },
        isDestroyed: () => state.isDestroyed,
      },
      appUrl: () => APP,
      sleeperUrl: () => SLEEPER,
      endPageWork: () => Promise.resolve(),
      isAway: () => true,
      isMinimized: () => true,
      isQuitting: () => false,
      log: jest.fn(),
    });
    registerWindowPage(contents, page);
    return page;
  };
  /** A main frame going somewhere else, as Electron says it. */
  const navigates = () =>
    emitter.emit('did-start-navigation', {}, 'file:///x', false, true);
  return { asks, contents, send, loads, state, stop, held, kept, navigates };
};

/** What an ask came to, once it has. */
const outcomeOf = (asked: Promise<string>) => {
  const outcome: { answer?: string } = {};
  asked
    .then((answer) => {
      outcome.answer = answer;
      return answer;
    })
    .catch(() => undefined);
  return outcome;
};

describe('a page that is up', () => {
  it('is asked at once, kept while it answers and let go when it has', async () => {
    const { asks, send, held } = setup();
    const outcome = outcomeOf(asks.ask('a chat', { what: 'read' }));
    expect(send.mock.calls).toEqual([['an-ask', { what: 'read', id: 1 }]]);
    expect(held.now).toBe(1);
    asks.answer(1, 'the sound');
    await turns();
    expect(outcome.answer).toBe('the sound');
    expect(held).toEqual({ now: 0, taken: 1 });
  });

  it('is let go when the member stops the reply, and when it goes away', async () => {
    const stopped = setup();
    const first = outcomeOf(stopped.asks.ask('a chat', { what: 'read' }));
    stopped.stop.abort();
    await turns();
    expect(first.answer).toBe('no-window');
    expect(stopped.held.now).toBe(0);

    const left = setup();
    const second = outcomeOf(left.asks.ask('a chat', { what: 'read' }));
    left.navigates();
    await turns();
    expect(second.answer).toBe('no-window');
    expect(left.held.now).toBe(0);
  });

  it('is kept for as long as any one ask is out', async () => {
    const { asks, held } = setup();
    outcomeOf(asks.ask('a chat', { what: 'read' }));
    outcomeOf(asks.ask('a chat', { what: 'presets' }));
    expect(held.now).toBe(2);
    asks.answer(1, 'one');
    await turns();
    expect(held.now).toBe(1);
    asks.answer(2, 'two');
    await turns();
    expect(held.now).toBe(0);
  });
});

describe('a page that sleeps', () => {
  it('is woken for the ask, which goes out once its app is up', async () => {
    const { asks, send, loads, held, kept } = setup();
    const page = kept();
    await page.letGo();
    send.mockClear();

    const outcome = outcomeOf(asks.ask('a chat', { what: 'read' }));
    // Its app loaded, and not asked yet: there is no app there to hear it.
    expect(loads).toEqual([SLEEPER, APP]);
    expect(send).not.toHaveBeenCalled();
    expect(held.now).toBe(1);
    // In place is not enough: it has read nothing to answer with.
    page.appDrawn();
    expect(send).not.toHaveBeenCalled();
    page.arrived();
    expect(send).toHaveBeenLastCalledWith('an-ask', { what: 'read', id: 1 });
    asks.answer(1, 'the sound');
    await turns();
    expect(outcome.answer).toBe('the sound');
    expect(held.now).toBe(0);
  });

  it('is not taken for a page that left when it goes to sleep with an ask on its way', async () => {
    const { asks, held, kept, navigates } = setup();
    const page = kept();
    await page.letGo();
    const outcome = outcomeOf(asks.ask('a chat', { what: 'read' }));
    // Its own address, loading for the ask: the page coming, not going.
    navigates();
    await turns();
    expect(outcome.answer).toBeUndefined();
    expect(held.now).toBe(1);

    // Control: up again, the same thing is the page going, and ends the ask.
    page.appDrawn();
    page.arrived();
    navigates();
    await turns();
    expect(outcome.answer).toBe('no-window');
  });
});

it('answers that there is no window where there is none, keeping nothing', async () => {
  const held = { taken: 0 };
  const asks = createWindowAsks<IAsk, string>({
    channel: 'an-ask',
    pageOf: () => undefined,
    signalOf: () => new AbortController().signal,
    read: (raw) => String(raw),
    keep: () => {
      held.taken += 1;
      return () => undefined;
    },
  });
  await expect(asks.ask('a chat', { what: 'read' })).resolves.toBe('no-window');
  expect(held.taken).toBe(0);
});
