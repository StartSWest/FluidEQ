/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The output is one: one tuning listens or has its draft on at a time, the
 * others wait their turn on its release and never on a clock, and the
 * member's Cancel takes a waiting tuning out of the queue (Ivan,
 * 2026-12-16: "in case it is tuning a live song it needs to tell and
 * acquire the lock somehow so user has to wait").
 */
import {
  createOutputLock,
  type TOutputTaken,
} from '../../../main/soundChat/outputLock';

const lockWithLog = () => {
  const told: { holder?: string; waiting: string[] }[] = [];
  const lock = createOutputLock({
    changed: ({ holder, waiting }) =>
      told.push({
        ...(holder ? { holder: holder.key } : {}),
        waiting: waiting.map(({ key }) => key),
      }),
  });
  return { lock, told };
};

/** Whether a promise has settled, read after everything queued has run. */
const settledNow = async <T>(promise: Promise<T>) => {
  let done = false;
  promise.then(
    () => {
      done = true;
    },
    () => {
      done = true;
    },
  );
  await Promise.resolve();
  await Promise.resolve();
  return done;
};

const open = () => new AbortController().signal;

describe('the output, one tuning at a time', () => {
  it('is taken at once when free (control: nobody waits for nothing)', async () => {
    const { lock } = lockWithLog();
    const taken = await lock.take('a', 'Album A', 'listening', open());
    expect(taken).toEqual({ ok: true });
    expect(lock.holder()?.key).toBe('a');
  });

  it('makes a second listen wait, then hands it on when the first is done', async () => {
    const { lock, told } = lockWithLog();
    await lock.take('a', 'Album A', 'listening', open());
    const second = lock.take('b', 'Album B', 'listening', open());
    expect(await settledNow(second)).toBe(false);
    expect(lock.waiting()).toEqual([
      {
        key: 'b',
        name: 'Album B',
        holder: { key: 'a', name: 'Album A', why: 'listening' },
      },
    ]);
    // The window was told who waits, and for whom.
    expect(told[told.length - 1]).toEqual({ holder: 'a', waiting: ['b'] });

    lock.doneListening('a');
    const taken: TOutputTaken = await second;
    expect(taken).toEqual({
      ok: true,
      waitedFor: { key: 'a', name: 'Album A', why: 'listening' },
    });
    expect(lock.holder()?.key).toBe('b');
    expect(told[told.length - 1]).toEqual({ holder: 'b', waiting: [] });
  });

  it('keeps a draft on the output past the end of a listen, until it is let go', async () => {
    const { lock } = lockWithLog();
    await lock.take('a', 'Album A', 'draft', open());
    // The same tuning listens to its own draft: no wait, and the draft
    // still holds the output when the listen ends.
    expect(await lock.take('a', 'Album A', 'listening', open())).toEqual({
      ok: true,
    });
    lock.doneListening('a');
    expect(lock.holder()?.why).toBe('draft');

    const other = lock.take('b', 'Album B', 'draft', open());
    expect(await settledNow(other)).toBe(false);
    lock.release('a');
    expect(await other).toMatchObject({ ok: true });
    expect(lock.holder()?.key).toBe('b');
  });

  it('lets go only for its holder', async () => {
    const { lock } = lockWithLog();
    await lock.take('a', 'Album A', 'draft', open());
    lock.release('b');
    lock.doneListening('a');
    expect(lock.holder()?.key).toBe('a');
  });

  it('takes a waiting tuning out of the queue when its Cancel is pressed', async () => {
    const { lock, told } = lockWithLog();
    await lock.take('a', 'Album A', 'listening', open());
    const cancel = new AbortController();
    const waiting = lock.take('b', 'Album B', 'listening', cancel.signal);
    const behind = lock.take('c', 'Album C', 'listening', open());
    cancel.abort();
    expect(await waiting).toEqual({ ok: false, reason: 'cancelled' });
    expect(told[told.length - 1]).toEqual({ holder: 'a', waiting: ['c'] });

    // The one behind it is next, and the cancelled one never gets it.
    lock.doneListening('a');
    expect(await behind).toMatchObject({ ok: true });
    expect(lock.holder()?.key).toBe('c');
  });

  it('refuses at once a take whose Cancel was already pressed', async () => {
    const { lock } = lockWithLog();
    const cancel = new AbortController();
    cancel.abort();
    expect(await lock.take('a', 'Album A', 'listening', cancel.signal)).toEqual(
      { ok: false, reason: 'cancelled' },
    );
    expect(lock.holder()).toBeUndefined();
  });

  it('serves the waiting tunings first come first served', async () => {
    const { lock } = lockWithLog();
    await lock.take('a', 'Album A', 'listening', open());
    const order: string[] = [];
    const b = lock
      .take('b', 'Album B', 'listening', open())
      .then(() => order.push('b'));
    const c = lock
      .take('c', 'Album C', 'listening', open())
      .then(() => order.push('c'));
    lock.doneListening('a');
    await b;
    expect(lock.holder()?.key).toBe('b');
    lock.doneListening('b');
    await c;
    expect(order).toEqual(['b', 'c']);
  });

  it("hands one tuning's two waiting calls the output together", async () => {
    const { lock } = lockWithLog();
    await lock.take('a', 'Album A', 'listening', open());
    // One reply asks to listen and to try a draft at once.
    const listen = lock.take('b', 'Album B', 'listening', open());
    const draft = lock.take('b', 'Album B', 'draft', open());
    lock.doneListening('a');
    expect(await listen).toMatchObject({ ok: true });
    expect(await draft).toMatchObject({ ok: true });
    // Its draft keeps the output once its listen is over.
    lock.doneListening('b');
    expect(lock.holder()).toEqual({ key: 'b', name: 'Album B', why: 'draft' });
  });
});
