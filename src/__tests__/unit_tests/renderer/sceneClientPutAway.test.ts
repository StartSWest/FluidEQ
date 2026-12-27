/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every scene's thread is told when the window is put away and when it is
 * back, one begun meanwhile included, and none after it has ended.
 */

import { createSceneWorkerClient } from '../../../renderer/graph/sceneWorkerClient';

let mockIsAway = false;
const mockListeners = new Set<(isAway: boolean) => void>();
jest.mock('../../../renderer/shell/windowAway', () => ({
  isWindowPutAway: () => mockIsAway,
  watchWindowPutAway: (listener: (isAway: boolean) => void) => {
    mockListeners.add(listener);
    return () => mockListeners.delete(listener);
  },
}));

class FakeWorker {
  static made: FakeWorker[] = [];

  posted: { kind: string }[] = [];

  onmessage?: (event: { data: unknown }) => void;

  constructor() {
    FakeWorker.made.push(this);
  }

  postMessage(message: { kind: string }) {
    this.posted.push(message);
  }

  terminate() {
    this.posted.push({ kind: 'terminated' });
  }
}

const put = (isAway: boolean) => {
  mockIsAway = isAway;
  [...mockListeners].forEach((listener) => listener(isAway));
};
const begin = () => {
  const client = createSceneWorkerClient(
    document.createElement('div'),
    jest.fn(),
    jest.fn(),
  );
  if (!client) {
    throw new Error('no client');
  }
  const worker = FakeWorker.made[FakeWorker.made.length - 1];
  return { client, worker, kinds: () => worker.posted.map(({ kind }) => kind) };
};

beforeEach(() => {
  mockIsAway = false;
  mockListeners.clear();
  FakeWorker.made.length = 0;
  Object.assign(globalThis, {
    Worker: FakeWorker,
    ResizeObserver: jest.fn(() => ({
      observe: jest.fn(),
      disconnect: jest.fn(),
    })),
  });
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => ({}),
  });
});

it('tells the thread both ways, and stops when it ends', () => {
  const { client, kinds } = begin();
  put(true);
  put(false);
  expect(kinds()).toEqual(['attach', 'put-away', 'come-back']);
  client.dispose();
  put(true);
  expect(kinds().filter((kind) => kind === 'put-away')).toHaveLength(1);
  expect(mockListeners.size).toBe(0);
});

it('tells a thread begun while the window is away before anything is built in it', () => {
  put(true);
  const { kinds } = begin();
  expect(kinds()).toEqual(['attach', 'put-away']);
});

it('says nothing to a thread whose context is lost', () => {
  const { worker, kinds } = begin();
  worker.onmessage?.({ data: { kind: 'lost', fatal: false, blamed: false } });
  put(true);
  expect(kinds()).toEqual(['attach']);
});
