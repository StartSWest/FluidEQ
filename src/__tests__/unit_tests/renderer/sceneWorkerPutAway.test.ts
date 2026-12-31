/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A scene whose window is put away gives back what it is drawn with, and is
 * built again as the window comes back, on the same canvas and the same
 * context: the picture on it is what the window comes back on.
 */

import type { TSceneWorkerReply } from '../../../renderer/graph/sceneWorkerMessages';

const mockCompile = jest.fn();
const mockContext = { isContextLost: jest.fn(() => false), flush: jest.fn() };
const mockCreateContext = jest.fn(() => mockContext);
jest.mock('../../../renderer/graph/sceneGl', () => ({
  compileScene: (...args: unknown[]) => mockCompile(...args),
  createSceneContext: () => mockCreateContext(),
}));
jest.mock('../../../renderer/graph/sceneArtwork', () => ({
  decodeSceneArtwork: async () => undefined,
}));

type TReply = {
  kind: string;
  result?: { kind: string };
  skipped?: boolean;
  unbuilt?: boolean;
};
type TScope = {
  onmessage: (event: { data: unknown }) => void;
  postMessage: jest.Mock;
  addEventListener: jest.Mock;
  requestAnimationFrame: jest.Mock;
  cancelAnimationFrame: jest.Mock;
};

const settle = async () => {
  for (let step = 0; step < 30; step += 1) {
    // eslint-disable-next-line no-await-in-loop -- one microtask per step is the point
    await Promise.resolve();
  }
};

let scope: TScope;
const say = async (data: unknown) => {
  scope.onmessage({ data });
  await settle();
};
const replies = (kind: TSceneWorkerReply['kind']): TReply[] =>
  scope.postMessage.mock.calls
    .map(([reply]) => reply as TReply)
    .filter((reply) => reply.kind === kind);
const load = (id: number, source = 'a') =>
  say({
    kind: 'load',
    id,
    pack: { id: source, source, params: [], artwork: {} },
    unwatched: false,
  });
const made: { dispose: jest.Mock }[] = [];

beforeEach(async () => {
  made.length = 0;
  jest.clearAllMocks();
  mockContext.isContextLost.mockReturnValue(false);
  mockCompile.mockImplementation(async () => {
    const program = { dispose: jest.fn(), draw: jest.fn(), rest: jest.fn() };
    made.push(program);
    return { ok: true, program };
  });
  scope = globalThis as unknown as TScope;
  scope.postMessage = jest.fn();
  scope.addEventListener = jest.fn();
  scope.requestAnimationFrame = jest.fn(() => 1);
  scope.cancelAnimationFrame = jest.fn();
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require -- the worker installs itself on load
    require('../../../renderer/graph/sceneRenderer.worker');
  });
  await say({ kind: 'attach', canvas: { addEventListener: jest.fn() } });
});

it('gives the scene back when the window is put away, and builds it again when it is back', async () => {
  await load(1);
  // Only covered: the program stays for the click that brings it back.
  await say({ kind: 'idle' });
  expect(made[0].dispose).not.toHaveBeenCalled();

  await say({ kind: 'put-away' });
  expect(made[0].dispose).toHaveBeenCalledTimes(1);
  expect(mockContext.flush).toHaveBeenCalled();
  expect(mockCompile).toHaveBeenCalledTimes(1);

  await say({ kind: 'come-back' });
  expect(mockCompile).toHaveBeenCalledTimes(2);
  expect(made[1].dispose).not.toHaveBeenCalled();
  // The context is the one the picture is in.
  expect(mockCreateContext).toHaveBeenCalledTimes(1);
  // Nothing of it is the page's to know: it asked for no load.
  expect(replies('loaded')).toHaveLength(1);
  expect(replies('error')).toHaveLength(0);
});

it('is not brought back by a last frame of a page on its way out of sight', async () => {
  await load(1);
  await say({ kind: 'put-away' });
  scope.postMessage.mockClear();
  await say({
    kind: 'draw',
    frame: {},
    width: 1,
    height: 1,
    turn: 0,
    paceMs: 0,
  });
  expect(mockCompile).toHaveBeenCalledTimes(1);
  // Answered, so the page is not left waiting, and as no frame at all.
  expect(replies('drawn')).toEqual([
    expect.objectContaining({ skipped: true, unbuilt: true }),
  ]);
});

it('lets a build under way end, and then lets it go', async () => {
  let built: (result: unknown) => void = () => undefined;
  const program = { dispose: jest.fn(), draw: jest.fn() };
  mockCompile.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        built = resolve;
      }),
  );
  await load(1);
  await say({ kind: 'put-away' });
  expect(program.dispose).not.toHaveBeenCalled();
  built({ ok: true, program });
  await settle();
  // The page hears that its scene can be drawn, as it asked.
  expect(replies('loaded')[0].result?.kind).toBe('ready');
  expect(program.dispose).toHaveBeenCalledTimes(1);
});

it('keeps nothing of a scene chosen while the window is away, and shows that one after', async () => {
  await load(1, 'a');
  await say({ kind: 'put-away' });
  await load(2, 'b');
  expect(replies('loaded')).toHaveLength(2);
  expect(made[1].dispose).toHaveBeenCalledTimes(1);
  await say({ kind: 'come-back' });
  expect(mockCompile.mock.calls[2][1]).toMatchObject({ source: 'b' });
});

it('builds nothing for a window back before anything was given back, nor on a context that is gone', async () => {
  await load(1);
  await say({ kind: 'come-back' });
  scope.onmessage({ data: { kind: 'put-away' } });
  await say({ kind: 'come-back' });
  expect(mockCompile).toHaveBeenCalledTimes(1);
  expect(made[0].dispose).not.toHaveBeenCalled();

  await say({ kind: 'put-away' });
  mockContext.isContextLost.mockReturnValue(true);
  await say({ kind: 'come-back' });
  expect(mockCompile).toHaveBeenCalledTimes(1);
});

it('says so when the scene cannot be built again', async () => {
  await load(1);
  await say({ kind: 'put-away' });
  mockCompile.mockResolvedValue({ ok: false, log: 'ERROR: 0:1: bad' });
  await say({ kind: 'come-back' });
  expect(replies('error')).toHaveLength(1);
});
