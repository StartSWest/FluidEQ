/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { WebContents } from 'electron';
import { askApp, isAppAsleep } from '../windowPage';

/**
 * Work only a page can do, asked of FluidEQ's window for a chat's tool: the
 * artwork encoded as WebP (pack_artwork), a video's frames drawn
 * (video_frames). Each ask goes out on `channel` with an id and comes back
 * through `answer`, read by `read` so nothing but what was asked is taken.
 *
 * The member's Stop, or the page going away, answers 'no-window' at once:
 * an ask waits on the page and on nothing else.
 *
 * A PAGE THAT SLEEPS IS WOKEN FOR IT, and kept until it has answered
 * (`keep`, `windowPage.ts`): the ask goes out once the app is up. Its going
 * to sleep is not its going away, and a page on its way there when the ask
 * comes is not taken for one that left.
 */
const createWindowAsks = <TAsk extends { id: number }, TAnswer>({
  channel,
  pageOf,
  signalOf,
  read,
  keep,
}: {
  channel: string;
  pageOf(): WebContents | undefined;
  signalOf(projectId: string): AbortSignal;
  /** The page's answer, as nothing unless it is what was asked. */
  read(raw: unknown, ask: TAsk): TAnswer;
  /**
   * Keeps the window's page from being let go while an ask is out; what it
   * returns lets it go again (`keepWindowPage`).
   */
  keep?(): () => void;
}) => {
  let next = 0;
  const pending = new Map<
    number,
    { ask: TAsk; resolve: (answer: TAnswer | 'no-window') => void }
  >();

  return {
    ask: (
      projectId: string,
      what: Omit<TAsk, 'id'>,
    ): Promise<TAnswer | 'no-window'> => {
      const page = pageOf();
      if (!page) {
        return Promise.resolve('no-window');
      }
      next += 1;
      const ask = { ...what, id: next } as TAsk;
      const signal = signalOf(projectId);
      const release = keep?.();
      // Its going to sleep is not its going away (`windowPage.ts`).
      const sleeps = () => isAppAsleep(page);
      return new Promise((resolve) => {
        const settle = (answer: TAnswer | 'no-window') => {
          release?.();
          signal.removeEventListener('abort', gone);
          page.removeListener('destroyed', gone);
          page.removeListener('render-process-gone', gone);
          page.removeListener('did-start-navigation', navigating);
          pending.delete(ask.id);
          resolve(answer);
        };
        // Stopped, or the page that was asked going away, answers nothing.
        function gone() {
          settle('no-window');
        }
        // A page that crashed or was loaded again is the same page to
        // Electron, and knows nothing of what the one before was asked.
        function navigating(
          _event: unknown,
          _url: string,
          inPlace: boolean,
          mainFrame: boolean,
        ) {
          if (mainFrame && !inPlace && !sleeps()) {
            gone();
          }
        }
        signal.addEventListener('abort', gone, { once: true });
        page.once('destroyed', gone);
        page.once('render-process-gone', gone);
        page.on('did-start-navigation', navigating);
        pending.set(ask.id, { ask, resolve: settle });
        askApp(page, channel, ask);
      });
    },
    /** The page's answer to the ask `id`; anything else is ignored. */
    answer: (id: unknown, raw: unknown) => {
      const waiting = typeof id === 'number' ? pending.get(id) : undefined;
      if (!waiting) {
        return;
      }
      waiting.resolve(read(raw, waiting.ask));
    },
    dispose: () => {
      [...pending.values()].forEach(({ resolve }) => resolve('no-window'));
      pending.clear();
    },
  };
};

export default createWindowAsks;
