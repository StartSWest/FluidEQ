/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  flush,
  mockElectron,
  mockHandlers,
  mockMessages,
  mockNativeHost,
  mockScreenListeners,
  mockSurfaceModule,
  mockSurfaces,
  request,
  setup,
  setUpWindowsDesk,
  type IFakeSurface,
} from '../../utils/wallpaperManagerHarness';

jest.mock('electron', () => mockElectron());
jest.mock('../../../main/wallpaper/nativeHost', () => mockNativeHost());
jest.mock('../../../main/wallpaper/surface', () => mockSurfaceModule());
const mockLog = jest.fn();
jest.mock('../../../main/sceneFailures', () => ({
  logSceneFailure: (entry: unknown) => mockLog(entry),
}));

/* eslint-disable import/first -- install the mocks first */
import type { IWallpaperState } from '../../../common/wallpaper';
import { createWallpaperManager } from '../../../main/wallpaper/manager';
import registerWallpaperIpc from '../../../main/wallpaper/register';
/* eslint-enable import/first */

setUpWindowsDesk();

/** FluidEQ's window setting a background, as the dialog does. */
const setThrough = (
  owner: { mainFrame: object },
  over: Parameters<typeof request>[0] = {},
) =>
  mockHandlers.get('wallpaper-start')?.(
    { sender: owner, senderFrame: owner.mainFrame },
    request(over),
  );

/** What FluidEQ's window is told every monitor shows. */
const screensThrough = (owner: { mainFrame: object }) =>
  (
    mockHandlers.get('wallpaper-state')?.({
      sender: owner,
      senderFrame: owner.mainFrame,
    }) as IWallpaperState
  ).screens;

/** A desktop page reporting that it cannot draw. */
const pageFails = (surface: IFakeSurface, reason?: unknown) =>
  mockMessages.get('wallpaper-failed')?.(
    { sender: surface.contents, senderFrame: surface.contents.mainFrame },
    reason,
  );

/** Windows telling FluidEQ a monitor changed resolution. */
const monitorResized = (displayId: number) =>
  mockScreenListeners.get('display-metrics-changed')?.({}, { id: displayId }, [
    'bounds',
  ]);

describe('a scene failing on the desktop', () => {
  // The graph writes a scene's failure down so nothing runs its code again.
  // The desktop did not: it stopped that one monitor and started the same code
  // again when a monitor changed or at the next launch, and a scene that
  // resets the graphics driver a few times a minute takes Windows down.
  it('is written down with the graph’s, and the monitor says it was refused', () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    const [onTwo] = mockSurfaces;

    pageFails(onTwo, 'gpu-reset');
    expect(onTwo.fail).toHaveBeenCalledWith('refused');
    // The page's scene loop wrote the reset down itself, in the driver's
    // words (`WALLPAPER.sceneFailure`); main adds no second line for it.
    expect(scenes.reportSceneFailure).not.toHaveBeenCalled();
    expect(screensThrough(owner)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ displayId: 2, error: 'refused' }),
      ]),
    );
  });

  // The disk record that used to make a look "refused" everywhere the moment
  // any one monitor's copy failed is gone: when the store can no longer hand
  // a scene back, another monitor showing it sees the ordinary
  // missing-scene outcome, exactly as if it had been removed or lost
  // entitlement — never a stale refusal from somewhere else.
  it('shows a missing scene, not a refusal, on another monitor when the store cannot load it any more', () => {
    const { deps, owner, scenes, announceScenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    const [onTwo, onThree] = mockSurfaces;

    pageFails(onTwo, 'context-lost');
    scenes.loadScene.mockReturnValue(undefined);
    announceScenes();
    expect(onThree.release).toHaveBeenCalled();
    expect(screensThrough(owner)).toEqual([
      expect.objectContaining({ displayId: 2, error: 'refused' }),
      expect.objectContaining({ displayId: 3, error: 'missing-scene' }),
    ]);
  });

  it('is not started again when its monitor changes or the looks change', async () => {
    const { deps, owner, announceScenes } = setup();
    registerWallpaperIpc(deps);
    await flush();
    setThrough(owner);
    pageFails(mockSurfaces[0], 'compile');

    // Even with a store that would still hand the scene over.
    monitorResized(2);
    announceScenes();
    expect(mockSurfaces).toHaveLength(1);
  });

  // The control for the case above: a page failing for a reason of its own is
  // tried again when the monitor changes, so the monitor event does arrive.
  it('leaves a page that failed on its own as a renderer failure, tried again, with nothing written', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    await flush();
    setThrough(owner);

    pageFails(mockSurfaces[0]);
    expect(screensThrough(owner)).toEqual([
      expect.objectContaining({ displayId: 2, error: 'renderer' }),
    ]);
    monitorResized(2);
    expect(mockSurfaces).toHaveLength(2);

    pageFails(mockSurfaces[1], 'everything');
    expect(mockSurfaces[1].fail).toHaveBeenCalledWith('renderer');
    expect(scenes.reportSceneFailure).not.toHaveBeenCalled();
  });
});

describe('a look that cannot be loaded at start time', () => {
  // The old cross-launch refusal record used to make a look that had failed
  // before appear "refused" the moment somebody set it again, rather than
  // "missing" like any other pack the store cannot hand over. That record is
  // gone entirely: a look the store cannot load is always missing-scene at
  // start. 'refused' is reserved for a live attempt failing right now
  // (`surfaceFailed`), never a stale memory of an earlier one.
  it('is shown as missing, never refused, whatever failed on it before', () => {
    const { deps, scenes } = setup();
    const manager = createWallpaperManager(deps);
    scenes.loadScene.mockReturnValue(undefined);
    manager.start(request({ displayIds: [2] }));
    manager.start(request({ lookId: 'premium:gone', displayIds: [3] }));
    expect(manager.state().screens).toEqual([
      expect.objectContaining({ displayId: 2, error: 'missing-scene' }),
      expect.objectContaining({ displayId: 3, error: 'missing-scene' }),
    ]);
  });

  it('is shown the same way at launch, before anything is even tried', async () => {
    const { deps, scenes } = setup({
      pauseOnBattery: true,
      performance: {
        frameRate: 'display',
        quality: 'auto',
      },
      frameRate: 'thirty',
      cameraControl: {
        key: 'ctrl' as const,
        move: 'drag' as const,
        follow: false,
        orbit: 'off' as const,
      },
      tuning: {},
      cleared: [],
      screens: [
        {
          displayId: 2,
          choice: {
            lookId: 'premium:alpine',
            wave: { height: 1, position: 0 },
            motion: 'music',
          },
          claimedAt: 0,
          chosenIn: 'fluideq',
          monitor: { label: 'Y27qf-30', x: 0, y: 0, width: 2560, height: 1440 },
        },
      ],
    });
    scenes.loadScene.mockReturnValue(undefined);
    const manager = createWallpaperManager(deps);
    await flush();
    manager.restoreSaved();
    expect(mockSurfaces).toHaveLength(0);
    expect(manager.state().screens).toEqual([
      expect.objectContaining({ displayId: 2, error: 'missing-scene' }),
    ]);
  });
});

/** A desktop page's scene loop writing down a way its scene did not play. */
const pageLogs = (surface: IFakeSurface | undefined, entry: unknown) =>
  mockMessages.get('wallpaper-scene-failure')?.(
    surface
      ? { sender: surface.contents, senderFrame: surface.contents.mainFrame }
      : { sender: {}, senderFrame: {} },
    entry,
  );

describe('what a desktop page writes in the log', () => {
  beforeEach(() => mockLog.mockClear());

  // The page knows only its pack; the look and the surface are main's word,
  // so a page cannot write a line about a scene some other monitor shows.
  it('is named by the look main says the monitor shows, as the desktop', () => {
    const { deps, owner } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);

    pageLogs(mockSurfaces[0], {
      lookId: 'premium:somebody-else',
      version: '1',
      surface: 'graph',
      reason: 'context-lost',
      detail: 'CONTEXT_LOST_WEBGL',
    });
    expect(mockLog.mock.calls).toEqual([
      [
        {
          lookId: 'premium:alpine',
          version: '1',
          surface: 'desktop',
          reason: 'context-lost',
          detail: 'CONTEXT_LOST_WEBGL',
        },
      ],
    ]);
  });

  it('is dropped from a page that is not a desktop, or that is not a line', () => {
    const { deps, owner } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);

    pageLogs(undefined, { lookId: 'x', surface: 'desktop', reason: 'compile' });
    pageLogs(mockSurfaces[0], {
      lookId: 'x',
      surface: 'desktop',
      reason: 'nope',
    });
    expect(mockLog).not.toHaveBeenCalled();
  });
});

/** A desktop page saying it drew the scene of a generation. */
const pageDraws = (surface: IFakeSurface) =>
  mockMessages.get('wallpaper-drawn')?.(
    { sender: surface.contents, senderFrame: surface.contents.mainFrame },
    1,
  );

describe('a version of the desktop’s scene that will not compile', () => {
  // Ivan, 2026-11-09: "I dont want fallbacks like that". A version that will
  // not compile is not the scene: the last version of it that drew here plays
  // on, as it does in the graph (`sceneBuilds.ts`).
  it('gives way to the last build of the scene, and its monitor is not refused', () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    const [onTwo, onThree] = mockSurfaces;

    // The control: nothing earlier kept, and the monitor is refused.
    pageFails(onTwo, 'compile');
    expect(onTwo.fail).toHaveBeenCalledWith('refused');

    const earlier = {
      pack: { id: 'premium:alpine', version: 1, source: 'earlier' },
      madeBy: 'fluideq',
    };
    const { pack } = (onThree as unknown as { scene: { pack: unknown } }).scene;
    scenes.sceneWouldNotBuild.mockReturnValue(true);
    scenes.loadScene.mockReturnValue(earlier as never);
    pageFails(onThree, 'compile');
    expect(scenes.sceneWouldNotBuild).toHaveBeenLastCalledWith(
      'premium:alpine',
      pack,
    );
    expect(onThree.fail).not.toHaveBeenCalled();
    // What main decided is the log's line: the earlier build stood in, on
    // that monitor alone — the refused one (the control) wrote none.
    expect(scenes.reportSceneFailure.mock.calls).toEqual([
      [{ lookId: 'premium:alpine', version: '1', reason: 'stood-in' }],
    ]);
    expect(onThree.changeScene).toHaveBeenCalledWith(
      expect.objectContaining({ lookId: 'premium:alpine' }),
      earlier,
      undefined,
    );
    const screens = screensThrough(owner);
    expect(screens.find((screen) => screen.displayId === 2)).toMatchObject({
      error: 'refused',
    });
    expect(
      screens.find((screen) => screen.displayId === 3)?.error,
    ).toBeUndefined();
  });

  it('answers a reset of the driver with no earlier build: that is the scene’s frame', () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    scenes.sceneWouldNotBuild.mockReturnValue(true);

    pageFails(mockSurfaces[0], 'gpu-reset');
    expect(scenes.sceneWouldNotBuild).not.toHaveBeenCalled();
    expect(mockSurfaces[0].fail).toHaveBeenCalledWith('refused');
  });

  it('keeps what a page drew of the scene it shows now as the last build', () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    const [surface] = mockSurfaces;
    const drawn = jest.fn(() => false);
    Object.assign(surface, { drawn });

    // The control: a frame of a scene this monitor no longer shows.
    pageDraws(surface);
    expect(scenes.sceneDrawn).not.toHaveBeenCalled();

    drawn.mockReturnValue(true);
    pageDraws(surface);
    expect(scenes.sceneDrawn).toHaveBeenCalledWith(
      'premium:alpine',
      (surface as unknown as { scene: { pack: unknown } }).scene.pack,
    );
  });
});

/**
 * A request main cannot read is refused out loud. Answered with the state as
 * it was, the dialog took "nothing changed" for done and closed, and the
 * desktop stayed as it was with nothing said.
 */
describe('a set request main cannot read', () => {
  it('is refused, never answered as if it had been set', () => {
    const { deps, owner } = setup();
    registerWallpaperIpc(deps);
    const event = { sender: owner, senderFrame: owner.mainFrame };
    const start = mockHandlers.get('wallpaper-start');
    expect(() =>
      start?.(event, { ...request(), wave: { height: 2, position: 0 } }),
    ).toThrow();
    expect(() => mockHandlers.get('wallpaper-stop')?.(event, ['3'])).toThrow();
    expect(mockSurfaces).toHaveLength(0);
    // The control: the same request in the shape main reads sets it.
    expect(() => setThrough(owner)).not.toThrow();
    expect(mockSurfaces).not.toHaveLength(0);
  });
});

/**
 * A look whose code would not build on the desktop is put right from a better
 * copy, and plays again on every monitor refused for it (Ivan, 2026-11-11:
 * "if it fails it recovers"). The recovery itself is main's
 * (`sceneRecovery.test.ts`); here it is stood in for by its answer.
 */
describe('a desktop scene that would not build is recovered', () => {
  it('plays again on every monitor refused for it once a better copy is kept', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    const [onTwo, onThree] = mockSurfaces;
    scenes.recoverScene.mockResolvedValue(true);

    pageFails(onTwo, 'compile');
    pageFails(onThree, 'compile');
    expect(scenes.recoverScene).toHaveBeenCalledWith('premium:alpine');
    expect(onTwo.fail).toHaveBeenCalledWith('refused');
    await flush();
    // Each monitor has a new page with the kept copy, and none is refused.
    expect(
      mockSurfaces
        .slice(2)
        .map((surface) => surface.displayId)
        .sort(),
    ).toEqual([2, 3]);
    expect(
      screensThrough(owner).filter((screen) => screen.error !== undefined),
    ).toEqual([]);
  });

  // The control for the case above: with no better copy, the refusal stands.
  it('stays refused when no better copy was found', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    pageFails(mockSurfaces[0], 'compile');
    expect(scenes.recoverScene).toHaveBeenCalledWith('premium:alpine');
    await flush();
    expect(mockSurfaces).toHaveLength(1);
    expect(screensThrough(owner)).toEqual([
      expect.objectContaining({ displayId: 2, error: 'refused' }),
    ]);
  });

  it('plays again only the monitors refused for the look that was put right', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2] });
    setThrough(owner, { displayIds: [3], lookId: 'premium:aurora' });
    const [onTwo, onThree] = mockSurfaces;
    scenes.recoverScene.mockImplementation(
      async (lookId: string) => lookId === 'premium:alpine',
    );
    pageFails(onThree, 'compile');
    pageFails(onTwo, 'compile');
    await flush();
    expect(mockSurfaces.slice(2).map((surface) => surface.displayId)).toEqual([
      2,
    ]);
    expect(screensThrough(owner)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ displayId: 3, error: 'refused' }),
      ]),
    );
  });

  it('leaves a monitor of the same look that failed some other way as it was', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    const [onTwo, onThree] = mockSurfaces;
    scenes.recoverScene.mockResolvedValue(true);
    // Its page failing on its own is the renderer's, not the scene's.
    pageFails(onThree);
    pageFails(onTwo, 'compile');
    await flush();
    expect(mockSurfaces.slice(2).map((surface) => surface.displayId)).toEqual([
      2,
    ]);
    expect(screensThrough(owner)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ displayId: 3, error: 'renderer' }),
      ]),
    );
  });

  it('asks nothing for what another copy cannot change', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner, { displayIds: [2, 3] });
    pageFails(mockSurfaces[0], 'gpu-reset');
    pageFails(mockSurfaces[1], 'context-lost');
    await flush();
    expect(scenes.recoverScene).not.toHaveBeenCalled();
  });

  it('leaves a monitor alone that was set to another look meanwhile', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    let answer: (kept: boolean) => void = () => undefined;
    scenes.recoverScene.mockReturnValue(
      new Promise<boolean>((resolve) => {
        answer = resolve;
      }),
    );
    pageFails(mockSurfaces[0], 'compile');
    setThrough(owner, { lookId: 'premium:aurora' });
    const before = mockSurfaces.length;
    answer(true);
    await flush();
    expect(mockSurfaces).toHaveLength(before);
    expect(mockSurfaces[mockSurfaces.length - 1].lookId).toBe('premium:aurora');
  });

  it('puts right a version that would not build behind the earlier build playing', async () => {
    const { deps, owner, scenes } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    scenes.sceneWouldNotBuild.mockReturnValue(true);
    scenes.recoverScene.mockResolvedValue(true);
    pageFails(mockSurfaces[0], 'compile');
    expect(scenes.recoverScene).toHaveBeenCalledWith('premium:alpine');
    expect(mockSurfaces[0].fail).not.toHaveBeenCalled();
    await flush();
    // The earlier build stays where it is; the copy kept reaches the monitor
    // through the stores, as an update does.
    expect(mockSurfaces).toHaveLength(1);
  });

  it('plays nothing again for a look this account no longer owns', async () => {
    const { deps, owner, scenes, setEntitled } = setup();
    registerWallpaperIpc(deps);
    setThrough(owner);
    let answer: (kept: boolean) => void = () => undefined;
    scenes.recoverScene.mockReturnValue(
      new Promise<boolean>((resolve) => {
        answer = resolve;
      }),
    );
    pageFails(mockSurfaces[0], 'compile');
    setEntitled(false);
    const before = mockSurfaces.length;
    answer(true);
    await flush();
    expect(mockSurfaces).toHaveLength(before);
  });
});
