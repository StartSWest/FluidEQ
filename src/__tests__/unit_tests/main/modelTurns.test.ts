/** @jest-environment node */
import { EventEmitter } from 'events';
import type { IpcMainInvokeEvent } from 'electron';
import createModelTurns from '../../../main/modelTurns';

/** One run of a local model at a time, and a Cancel that reaches it. */

const windowEvent = (): IpcMainInvokeEvent => {
  const frame = { isDestroyed: () => false };
  return {
    senderFrame: frame,
    sender: Object.assign(new EventEmitter(), {
      mainFrame: frame,
      isDestroyed: () => false,
    }),
  } as unknown as IpcMainInvokeEvent;
};

const untilAborted = (signal: AbortSignal) =>
  new Promise<string>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('stopped')));
  });

it('ends the work itself, wherever it is', async () => {
  const turns = createModelTurns('busy');
  const run = turns.run(windowEvent(), (_current, signal) =>
    untilAborted(signal),
  );
  expect(turns.isRunning()).toBe(true);
  turns.cancel();
  await expect(run).rejects.toThrow('stopped');
  expect(turns.isRunning()).toBe(false);
});

it('refuses a second run while the first goes on', async () => {
  const turns = createModelTurns('busy');
  const first = turns.run(windowEvent(), (_current, signal) =>
    untilAborted(signal),
  );
  await expect(
    turns.run(windowEvent(), () => Promise.resolve('second')),
  ).rejects.toThrow('busy');
  turns.cancel();
  await expect(first).rejects.toThrow('stopped');
});

it('runs one asked for after a Cancel once the cancelled one has let go', async () => {
  const turns = createModelTurns('busy');
  let letGo: () => void = () => undefined;
  const order: string[] = [];
  const first = turns.run(windowEvent(), async () => {
    await new Promise<void>((resolve) => {
      letGo = resolve;
    });
    order.push('first over');
  });
  turns.cancel();
  const second = turns.run(windowEvent(), () => {
    order.push('second');
    return Promise.resolve();
  });
  letGo();
  await Promise.all([first, second]);
  expect(order).toEqual(['first over', 'second']);
});

it('cancels one that is still waiting its turn', async () => {
  const turns = createModelTurns('busy');
  let letGo: () => void = () => undefined;
  const first = turns.run(
    windowEvent(),
    () =>
      new Promise<void>((resolve) => {
        letGo = resolve;
      }),
  );
  turns.cancel();
  const work = jest.fn(() => Promise.resolve());
  const second = turns.run(windowEvent(), work);
  turns.cancel();
  letGo();
  await first;
  await expect(second).rejects.toMatchObject({ name: 'AbortError' });
  expect(work).not.toHaveBeenCalled();
});
