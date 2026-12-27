/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A theme's device while the window is put away (`device/deviceClient.ts`):
 * once its picture stands, its design's thread is ended and its player is
 * told to let go of what it draws with; back, another design is begun and
 * asked what the last one was. The player's thread holds the canvas, and is
 * never ended for it.
 */

import { startDevice } from 'renderer/device/deviceClient';
import type { IDeviceState } from 'renderer/device/devicePiece';

let mockAway = false;
const mockWatchers = new Set<() => void>();
jest.mock('renderer/shell/windowAway', () => ({
  isWindowPutAway: () => mockAway,
  watchWindowPutAway: (listener: () => void) => {
    mockWatchers.add(listener);
    return () => mockWatchers.delete(listener);
  },
}));
/** Main says so, and whoever watches is told. */
const putAway = (isAway: boolean) => {
  mockAway = isAway;
  [...mockWatchers].forEach((listener) => listener());
};

interface IPosted {
  kind: string;
  id?: number;
  state?: IDeviceState;
  design?: unknown;
}
const made: FakeWorker[] = [];
class FakeWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null;

  posted: IPosted[] = [];

  postMessage = jest.fn((message: IPosted) => {
    this.posted.push(message);
  });

  terminate = jest.fn();

  constructor() {
    made.push(this);
  }

  says(data: unknown) {
    this.onmessage?.({ data });
  }
}
let channels = 0;
function FakeChannel() {
  channels += 1;
  return { port1: { end: `design ${channels}` }, port2: { end: channels } };
}

const stateWith = (dial: number) =>
  ({
    win: 'a',
    lang: 'en',
    on: true,
    v: { dial },
    x: {},
    w: {},
    was: {},
    size: {},
  }) as IDeviceState;
const kinds = (worker: FakeWorker) => worker.posted.map(({ kind }) => kind);

/** A device begun: its player is made first, its design after it. */
const begin = () => {
  const onShown = jest.fn();
  const client = startDevice(
    document.createElement('div'),
    { code: '', pictures: {} },
    { onShown, onFailed: jest.fn() },
  );
  const [player, design] = made;
  return { client, player, design, onShown };
};

beforeEach(() => {
  made.length = 0;
  channels = 0;
  mockAway = false;
  mockWatchers.clear();
  Object.assign(globalThis, {
    Worker: FakeWorker,
    MessageChannel: FakeChannel,
  });
  Object.assign(URL, {
    createObjectURL: () => 'blob:',
    revokeObjectURL: jest.fn(),
  });
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => ({}),
  });
});

it('rests when the window is put away: its design ended, its player told, its player kept', () => {
  const { player, design } = begin();
  player.says({ kind: 'shown' });
  // Control: up, with its picture standing, nothing is let go.
  expect(design.terminate).not.toHaveBeenCalled();

  putAway(true);
  expect(design.terminate).toHaveBeenCalledTimes(1);
  expect(kinds(player)).toEqual(['open', 'rest']);
  // The canvas is the player's: ended, the window came back with a hole.
  expect(player.terminate).not.toHaveBeenCalled();
});

it('does not rest before its picture stands, and does as soon as it does', () => {
  const { player, design, onShown } = begin();
  putAway(true);
  expect(design.terminate).not.toHaveBeenCalled();
  expect(kinds(player)).toEqual(['open']);

  player.says({ kind: 'shown' });
  expect(onShown).toHaveBeenCalledTimes(1);
  expect(design.terminate).toHaveBeenCalledTimes(1);
  expect(kinds(player)).toEqual(['open', 'rest']);
});

it('rests once, however often it is told the window is away', () => {
  const { player, design } = begin();
  player.says({ kind: 'shown' });
  putAway(true);
  putAway(true);
  expect(design.terminate).toHaveBeenCalledTimes(1);
  expect(kinds(player)).toEqual(['open', 'rest']);
});

it('begins another design as the window comes back, with its player’s line and its places', async () => {
  const { client, player, design } = begin();
  player.says({ kind: 'shown' });
  const plan = { width: 400, height: 200, places: {} };
  const first = client.plan(stateWith(1));
  design.says({ kind: 'answer', id: 1, value: plan });
  await expect(first).resolves.toBe(plan);

  putAway(true);
  putAway(false);
  expect(made).toHaveLength(3);
  const next = made[2];
  // Its places before anything: a drag is read against the last ones asked for.
  expect(next.posted).toEqual([
    { kind: 'player', port: { end: 'design 2' } },
    { kind: 'plan', id: 0, state: stateWith(1) },
  ]);
  expect(player.posted[player.posted.length - 1]).toEqual({
    kind: 'wake',
    design: { end: 2 },
  });
  // Control: up already, nothing more is begun.
  putAway(false);
  expect(made).toHaveLength(3);
});

it('asks the next design what the page asked while it rested', async () => {
  const { client, player } = begin();
  player.says({ kind: 'shown' });
  putAway(true);

  const plan = { width: 400, height: 200, places: {} };
  let answered: unknown = 'nothing yet';
  const waiting = client.plan(stateWith(7)).then((value) => {
    answered = value;
    return value;
  });
  await Promise.resolve();
  expect(answered).toBe('nothing yet');

  putAway(false);
  const next = made[2];
  expect(next.posted.slice(1)).toEqual([
    { kind: 'plan', id: 0, state: stateWith(7) },
    { kind: 'plan', id: 1, state: stateWith(7) },
  ]);
  next.says({ kind: 'answer', id: 1, value: plan });
  await expect(waiting).resolves.toBe(plan);
});

it('keeps what the first design said it needs', async () => {
  const { client, player, design } = begin();
  const needs = { words: {}, readings: ['level'] };
  design.says({ kind: 'needs', needs });
  player.says({ kind: 'shown' });
  putAway(true);
  putAway(false);
  made[2].says({ kind: 'needs', needs: { words: {}, readings: [] } });
  await expect(client.needs).resolves.toBe(needs);
});

it('lets nothing go twice for a picture that stands after the device is let go', () => {
  const { client, player, design } = begin();
  client.dispose();
  putAway(true);
  // Said by its player as it was ended.
  player.says({ kind: 'shown' });
  expect(design.terminate).toHaveBeenCalledTimes(1);
  expect(kinds(player)).toEqual(['open']);
});

it('wakes no more once it is let go, and ends its player then', () => {
  const { client, player, design } = begin();
  player.says({ kind: 'shown' });
  putAway(true);
  client.dispose();
  expect(player.terminate).toHaveBeenCalledTimes(1);
  expect(design.terminate).toHaveBeenCalledTimes(1);

  putAway(false);
  expect(made).toHaveLength(2);
  expect(mockWatchers.size).toBe(0);
});
