/** @jest-environment node */
/**
 * Each second output open or closed, by its endpoint: a start against a
 * stop that overtakes it, and both against a change of output. And the
 * window's side: it asks and it sends, and nothing of its life is tied to
 * an output's, where every output used to close when its page went.
 */
import { EventEmitter } from 'events';
import type { BrowserWindow, IpcMainInvokeEvent } from 'electron';
import {
  SECOND_OUTPUTS_ADOPT,
  SECOND_OUTPUTS_GET,
  SECOND_OUTPUTS_TOGGLE,
  SECOND_OUTPUTS_VOLUME,
} from '../../../common/secondOutputs';
import {
  createSecondOutputRoutes,
  registerSecondOutputsIpc,
  tellSecondOutputs,
  withOutputMirrorsRetargeted,
  withOutputMirrorsStopped,
} from '../../../main/ipc/outputMirror';
import type { ISecondOutputKeeper } from '../../../main/secondOutputKeeper';
import type { ISecondOutputs } from '../../../main/secondOutputRoute';

type Handler = (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown;
const mockHandlers = new Map<string, Handler>();
const mockDiscover = jest.fn();
const mockStart = jest.fn();
const mockRetarget = jest.fn<
  ReturnType<ISecondOutputs['retargetMain']>,
  Parameters<ISecondOutputs['retargetMain']>
>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: Handler) => mockHandlers.set(name, handler),
  },
}));
jest.mock('../../../main/audioDevices', () => ({
  discoverAudioDevices: () => mockDiscover(),
}));

const guid = '{12345678-1234-1234-1234-123456789abc}';
const otherGuid = '{abcdefab-1234-1234-1234-123456789abc}';
const mainGuid = '{87654321-4321-4321-4321-cba987654321}';
const mainOutput = {
  id: 'main',
  name: 'Main',
  guid: mainGuid,
  isActive: true,
  isDefault: true,
};
const secondOutput = {
  id: 'second',
  name: 'Second',
  guid,
  isActive: true,
  isDefault: false,
};
const thirdOutput = {
  id: 'third',
  name: 'Third',
  guid: otherGuid,
  isActive: true,
  isDefault: false,
};
const deferred = <T>() => {
  let complete: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    complete = resolve;
  });
  return { promise, resolve: complete };
};
const mirror = () => ({
  close: jest.fn().mockResolvedValue(undefined),
  setVolume: jest.fn().mockResolvedValue(undefined),
});
let routes: ReturnType<typeof createSecondOutputRoutes>;
const onFailure = jest.fn();
const onDelay = jest.fn();
const start = (which = guid, volume: unknown = 1) =>
  routes.start(which, volume as number, onFailure, onDelay);

beforeEach(() => {
  mockHandlers.clear();
  onFailure.mockReset();
  onDelay.mockReset();
  mockDiscover
    .mockReset()
    .mockResolvedValue([mainOutput, secondOutput, thirdOutput]);
  mockStart.mockReset();
  mockRetarget.mockReset().mockImplementation(async (_main, change, after) => {
    await change();
    await after?.();
  });
  routes = createSecondOutputRoutes({
    start: (...args) => mockStart(...args),
    reroute: () => Promise.resolve(),
    republish: () => Promise.resolve(),
    retargetMain: mockRetarget,
    onHealth: () => undefined,
  });
});
afterEach(async () => routes.reset());

it('waits for a pending mirror to stop before switching the main output', async () => {
  const opening = deferred<ReturnType<typeof mirror>>();
  mockStart.mockReturnValue(opening.promise);
  const starting = start();
  await Promise.resolve();
  await Promise.resolve();
  expect(mockStart).toHaveBeenCalledTimes(1);
  const changeOutput = jest.fn().mockResolvedValue(undefined);
  const switching = withOutputMirrorsStopped(changeOutput);
  const output = mirror();
  const closing = deferred<void>();
  output.close.mockReturnValue(closing.promise);
  opening.resolve(output);
  await Promise.resolve();
  await Promise.resolve();
  expect(output.close).toHaveBeenCalledTimes(1);
  expect(changeOutput).not.toHaveBeenCalled();
  const waiting = start();
  await routes.stop(guid);
  expect(mockStart).toHaveBeenCalledTimes(1);
  closing.resolve();
  await expect(starting).resolves.toBe(false);
  await switching;
  await expect(waiting).resolves.toBe(false);
  expect(changeOutput).toHaveBeenCalledTimes(1);
});

it('says at once that everything was closed, with nothing of the old ones left in the way', async () => {
  const output = mirror();
  mockStart.mockResolvedValue(output);
  await expect(start()).resolves.toBe(true);
  // Whoever keeps the outputs asks for the same one again from inside the
  // word that they were closed: it must find the endpoint free.
  const again: Promise<boolean>[] = [];
  routes.onReset(() => again.push(start()));
  const replacement = mirror();
  mockStart.mockResolvedValue(replacement);

  await withOutputMirrorsStopped(async () => undefined);

  expect(output.close).toHaveBeenCalledTimes(1);
  expect(again).toHaveLength(1);
  // It waited for the change to end, and then opened.
  await expect(again[0]).resolves.toBe(true);
  expect(replacement.close).not.toHaveBeenCalled();
  await routes.setVolume(guid, 0.5);
  expect(replacement.setVolume).toHaveBeenCalledWith(0.5);
  // Nobody asks again when the test's own tidying closes them.
  routes.onReset(() => undefined);
});

it('closes a late start after it is stopped and never attaches it again', async () => {
  const opening = deferred<ReturnType<typeof mirror>>();
  mockStart.mockReturnValue(opening.promise);
  const starting = start();
  await Promise.resolve();
  await routes.stop(guid);
  const output = mirror();
  opening.resolve(output);
  await expect(starting).resolves.toBe(false);
  expect(output.close).toHaveBeenCalledTimes(1);
  await routes.setVolume(guid, 0.5);
  expect(output.setVolume).not.toHaveBeenCalled();
});

it('rejects the current main output', async () => {
  mockDiscover.mockResolvedValue([{ guid, isActive: true, isDefault: true }]);
  await expect(start()).rejects.toThrow('main output');
  expect(mockStart).not.toHaveBeenCalled();
});

it('refuses what is not an endpoint or not a level, and one endpoint asked for twice', async () => {
  await expect(start('speakers')).rejects.toThrow(
    'Invalid second output request.',
  );
  await expect(start(guid, 'music')).rejects.toThrow(
    'Invalid second output request.',
  );
  await expect(start(guid, 1.5)).rejects.toThrow(
    'Invalid second output request.',
  );
  expect(mockStart).not.toHaveBeenCalled();
  // THE CONTROL: the same endpoint at a level is opened, once.
  mockStart.mockResolvedValue(mirror());
  await expect(start(guid, 0.5)).resolves.toBe(true);
  await expect(start(guid.toUpperCase(), 0.5)).rejects.toThrow(
    'Invalid second output request.',
  );
  expect(mockStart).toHaveBeenCalledTimes(1);
});

it('says how far behind an output plays, and when it stops playing', async () => {
  const output = mirror();
  mockStart.mockResolvedValue(output);
  await expect(start(guid, 0.5)).resolves.toBe(true);
  const [main, second, volume, failed, delayed] = mockStart.mock.calls[0];
  expect([main.guid, second.guid, volume]).toEqual([mainGuid, guid, 0.5]);
  delayed(41.6, 'engine');
  expect(onDelay).toHaveBeenCalledWith(41.6, 'engine');
  failed();
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(output.close).toHaveBeenCalledTimes(1);
});

it('retargets the selected main output while preserving owned receiver handles', async () => {
  const output = mirror();
  mockStart.mockResolvedValue(output);
  await expect(start(guid, 0.5)).resolves.toBe(true);
  const change = jest.fn().mockResolvedValue(undefined);
  const after = jest.fn().mockResolvedValue(undefined);

  await withOutputMirrorsRetargeted(secondOutput.id, change, after);

  expect(mockRetarget).toHaveBeenCalledWith(secondOutput, change, after);
  expect(change).toHaveBeenCalledTimes(1);
  expect(after).toHaveBeenCalledTimes(1);
  expect(output.close).not.toHaveBeenCalled();
  await routes.setVolume(guid, 0.25);
  expect(output.setVolume).toHaveBeenCalledWith(0.25);
});

it('waits for an opening receiver before retargeting and holds new starts until it settles', async () => {
  const opening = deferred<ReturnType<typeof mirror>>();
  const started = deferred<void>();
  mockStart.mockImplementationOnce(() => {
    started.resolve();
    return opening.promise;
  });
  const starting = start(guid, 0.5);
  await started.promise;
  const switching = deferred<void>();
  const changing = deferred<void>();
  const change = jest.fn(async () => {
    changing.resolve();
    await switching.promise;
  });
  const moved = withOutputMirrorsRetargeted(secondOutput.id, change);
  const waiting = start(otherGuid, 0.75);
  expect(mockRetarget).not.toHaveBeenCalled();

  const output = mirror();
  opening.resolve(output);
  await expect(starting).resolves.toBe(true);
  await changing.promise;
  expect(mockStart).toHaveBeenCalledTimes(1);
  expect(output.close).not.toHaveBeenCalled();
  mockStart.mockResolvedValue(mirror());
  switching.resolve();
  await moved;
  await expect(waiting).resolves.toBe(true);
  expect(mockStart).toHaveBeenCalledTimes(2);
});

it('rejects a disappeared target without moving Windows or closing receivers', async () => {
  const output = mirror();
  mockStart.mockResolvedValue(output);
  await start();
  mockDiscover.mockResolvedValue([mainOutput]);
  const change = jest.fn().mockResolvedValue(undefined);

  await expect(
    withOutputMirrorsRetargeted(secondOutput.id, change),
  ).rejects.toThrow('no longer available');

  expect(mockRetarget).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  expect(output.close).not.toHaveBeenCalled();
  await routes.setVolume(guid, 0.25);
  expect(output.setVolume).toHaveBeenCalledWith(0.25);
});

it('closes an output whose level could not be set, and says so to who asked', async () => {
  const output = mirror();
  output.setVolume.mockRejectedValue(new Error('the helper has gone'));
  mockStart.mockResolvedValue(output);
  await start();

  await expect(routes.setVolume(guid, 0.25)).rejects.toThrow(
    'the helper has gone',
  );

  expect(output.close).toHaveBeenCalledTimes(1);
});

describe('the window’s side', () => {
  const keeper = (): jest.Mocked<ISecondOutputKeeper> => ({
    state: jest.fn(() => ({
      isKept: true,
      guids: [guid],
      volumes: {},
      running: [guid],
      failed: [],
      delays: {},
    })),
    outputsRead: jest.fn(),
    toggle: jest.fn(),
    setVolume: jest.fn(),
    adopt: jest.fn(),
    close: jest.fn(),
  });
  const page = () => {
    const contents = Object.assign(new EventEmitter(), {
      mainFrame: {},
      isDestroyed: () => false,
      send: jest.fn(),
    });
    const window = {
      isDestroyed: () => false,
      webContents: contents,
    } as unknown as BrowserWindow;
    const event = {
      sender: contents,
      senderFrame: contents.mainFrame,
    } as unknown as IpcMainInvokeEvent;
    return { contents, window, event };
  };
  const ask = (name: string, event: IpcMainInvokeEvent, ...args: unknown[]) =>
    mockHandlers.get(name)?.(event, ...args);

  it('answers the app’s own page, and sends on what a hand changed', () => {
    const kept = keeper();
    const { window, event } = page();
    registerSecondOutputsIpc(() => window, kept);

    expect(ask(SECOND_OUTPUTS_GET, event)).toEqual(
      expect.objectContaining({ guids: [guid], running: [guid] }),
    );
    ask(SECOND_OUTPUTS_TOGGLE, event, guid);
    ask(SECOND_OUTPUTS_VOLUME, event, guid, 0.3);
    ask(SECOND_OUTPUTS_ADOPT, event, { guids: [guid], volumes: {} });

    expect(kept.toggle).toHaveBeenCalledWith(guid);
    expect(kept.setVolume).toHaveBeenCalledWith(guid, 0.3);
    expect(kept.adopt).toHaveBeenCalledWith({ guids: [guid], volumes: {} });
  });

  it('answers nobody else, and takes nothing that is not an endpoint or a level', () => {
    const kept = keeper();
    const { window, event } = page();
    registerSecondOutputsIpc(() => window, kept);
    const stranger = { ...event, senderFrame: {} } as IpcMainInvokeEvent;

    expect(ask(SECOND_OUTPUTS_GET, stranger)).toBeUndefined();
    ask(SECOND_OUTPUTS_TOGGLE, stranger, guid);
    ask(SECOND_OUTPUTS_VOLUME, stranger, guid, 0.3);
    ask(SECOND_OUTPUTS_ADOPT, stranger, { guids: [guid], volumes: {} });
    ask(SECOND_OUTPUTS_TOGGLE, event, 'speakers');
    ask(SECOND_OUTPUTS_VOLUME, event, guid, 'loud');
    ask(SECOND_OUTPUTS_VOLUME, event, 'speakers', 0.3);

    expect(kept.toggle).not.toHaveBeenCalled();
    expect(kept.setVolume).not.toHaveBeenCalled();
    expect(kept.adopt).not.toHaveBeenCalled();
  });

  it('hands the keeper every reading of Windows’ outputs that main followed', () => {
    const kept = keeper();
    const { window } = page();
    registerSecondOutputsIpc(() => window, kept);

    tellSecondOutputs([mainOutput, secondOutput]);

    expect(kept.outputsRead).toHaveBeenCalledWith([mainOutput, secondOutput]);
  });

  it('keeps a running output when the page navigates away, crashes or goes', async () => {
    const output = mirror();
    mockStart.mockResolvedValue(output);
    const { contents, window } = page();
    registerSecondOutputsIpc(() => window, keeper());
    await expect(start()).resolves.toBe(true);

    contents.emit('did-start-navigation', {}, 'about:blank', false, true);
    contents.emit('render-process-gone', {}, { reason: 'crashed' });
    contents.emit('destroyed');

    // Every one of these used to close it.
    expect(output.close).not.toHaveBeenCalled();
    await routes.setVolume(guid, 0.25);
    expect(output.setVolume).toHaveBeenCalledWith(0.25);
  });
});
