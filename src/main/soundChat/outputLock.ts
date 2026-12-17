/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  ISoundOutputHolder,
  ISoundOutputTurn,
  ISoundOutputWaiter,
} from '../../common/soundChat/soundChatKeys';

/**
 * THE OUTPUT IS ONE, SO ONE TUNING HAS IT AT A TIME (Ivan, 2026-12-16: "in
 * case it is tuning a live song it needs to tell and acquire the lock
 * somehow so user has to wait").
 *
 * Tunings of different records run side by side (`soundChatKeys.ts`): what
 * reads files - measuring a song or an album, the notes, the presets -
 * needs nothing shared. What the member hears does: listen_live measures
 * what the output plays, and a draft put on the output is the one sound the
 * member hears. Two at once would measure each other's draft, or put one
 * draft over another. So those go through this lock:
 *
 * - listen_live holds it while it listens, and gives it back when done;
 * - try_draft takes it and KEEPS it while its draft is on the output, so a
 *   second tuning cannot put a draft over the one being judged; the member's
 *   Keep or Bring back, or the tuning letting go of its conversation, gives
 *   it back. The same tuning may take it again as often as it likes: its
 *   next draft replaces its own.
 *
 * A tuning that has to wait waits on the release itself, first come first
 * served, never on a clock: when the holder lets go, the next waiter is
 * handed the output in the same turn. Its own signal (the member's Cancel,
 * the reply's Stop) takes it out of the queue at once.
 */

export type IOutputHolder = ISoundOutputHolder;
export type IOutputWaiter = ISoundOutputWaiter;

export type TOutputTaken =
  | {
      ok: true;
      /** Whether it had to wait, and for whom: its AI is told. */
      waitedFor?: IOutputHolder;
    }
  | { ok: false; reason: 'cancelled' };

interface IQueued {
  key: string;
  name: string;
  why: IOutputHolder['why'];
  give(): void;
}

export interface IOutputLockEvents {
  /** The holder or the queue changed: the window shows who has the output. */
  changed(state: ISoundOutputTurn): void;
}

export const createOutputLock = ({ changed }: IOutputLockEvents) => {
  let holder: IOutputHolder | undefined;
  const queue: IQueued[] = [];

  /** Who waits, and for whom: nobody while the output is free. */
  const waitingNow = (): IOutputWaiter[] => {
    const now = holder;
    return now
      ? queue.map(({ key, name }) => ({ key, name, holder: now }))
      : [];
  };

  const tell = () =>
    changed({
      ...(holder ? { holder } : {}),
      waiting: waitingNow(),
    });

  /**
   * The next in line gets the output, if it is free, and with it every
   * other call of the same tuning still waiting: one reply can ask to listen
   * and to try a draft at once, and its second call must not wait on its
   * own first one.
   */
  const handOn = () => {
    const next = holder ? undefined : queue[0];
    if (!next) {
      return;
    }
    const same = queue.filter((queued) => queued.key === next.key);
    queue.splice(0, queue.length, ...queue.filter((q) => q.key !== next.key));
    holder = {
      key: next.key,
      name: next.name,
      why: same.some((queued) => queued.why === 'draft')
        ? 'draft'
        : 'listening',
    };
    same.forEach((queued) => queued.give());
  };

  /**
   * The output for `key`: at once when it is free or already this key's,
   * otherwise once every tuning before it has let go, unless `signal`
   * aborts first.
   */
  const take = (
    key: string,
    name: string,
    why: IOutputHolder['why'],
    signal: AbortSignal,
  ): Promise<TOutputTaken> => {
    if (signal.aborted) {
      return Promise.resolve({ ok: false, reason: 'cancelled' });
    }
    if (!holder || holder.key === key) {
      // Its own again: the stronger hold stands (a draft on the output is
      // still on it after a listen).
      holder = {
        key,
        name,
        why: holder?.key === key && holder.why === 'draft' ? 'draft' : why,
      };
      tell();
      return Promise.resolve({ ok: true });
    }
    const waitedFor = holder;
    return new Promise<TOutputTaken>((resolve) => {
      const queued: IQueued = {
        key,
        name,
        why,
        give: () => {
          signal.removeEventListener('abort', cancel);
          tell();
          resolve({ ok: true, waitedFor });
        },
      };
      function cancel() {
        const at = queue.indexOf(queued);
        if (at >= 0) {
          queue.splice(at, 1);
          tell();
          resolve({ ok: false, reason: 'cancelled' });
        }
      }
      signal.addEventListener('abort', cancel, { once: true });
      queue.push(queued);
      tell();
    });
  };

  /** `key` lets go of the output, if it has it; the next waiter gets it. */
  const release = (key: string) => {
    if (holder?.key !== key) {
      return;
    }
    holder = undefined;
    handOn();
    tell();
  };

  /**
   * A listen is over: the output goes back unless the same tuning's draft
   * is on it, which it keeps holding.
   */
  const doneListening = (key: string) => {
    if (holder?.key === key && holder.why === 'listening') {
      release(key);
    }
  };

  return {
    take,
    release,
    doneListening,
    holder: (): IOutputHolder | undefined => holder,
    waiting: (): readonly IOutputWaiter[] => waitingNow(),
  };
};

export type TOutputLock = ReturnType<typeof createOutputLock>;
