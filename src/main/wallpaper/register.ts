import {
  app,
  ipcMain,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron';
import log from 'electron-log';
import { readSceneFailureEntry } from '../../common/sceneFailureLog';
import { logSceneFailure } from '../sceneFailures';
import { isSceneCameraControl } from '../../common/sceneCameraControl';
import { isScenePerformance } from '../../common/scenePerformance';
import {
  WALLPAPER,
  isWallpaperDaylight,
  isWallpaperLookId,
  isWallpaperPause,
  isWallpaperStart,
  isWallpaperStop,
  isWallpaperTuningMap,
  type IWallpaperBootstrap,
} from '../../common/wallpaper';
import onWindowMessage from '../ipc/windowMessages';
import { createWallpaperManager, type IWallpaperDeps } from './manager';

/**
 * FluidWallpapers' own link to its desktop settings (its `appLinks.ts`,
 * strict allow-list): the only address this file ever opens.
 */
export const FLUIDWALLPAPERS_DESKTOP_LINK = 'fluidwallpapers://desktop';

/**
 * The desktop backgrounds' channels. The window may set and stop them; a
 * desktop surface may only ask for its own scene and the music, and report
 * that it drew or failed. Every sender is checked against the one it must be.
 */
const registerWallpaperIpc = (
  deps: IWallpaperDeps,
): {
  dispose: () => void;
  setGameInFront: (playing: boolean) => void;
  reset: () => void;
} => {
  const manager = createWallpaperManager(deps);

  const fromOwner = (event: IpcMainEvent | IpcMainInvokeEvent) =>
    event.senderFrame === event.sender.mainFrame &&
    event.sender === manager.ownerContents();
  const surfaceOf = (event: IpcMainEvent | IpcMainInvokeEvent) =>
    event.senderFrame === event.sender.mainFrame
      ? manager.surfaceFor(event.sender)
      : undefined;
  const ownerOnly =
    (handler: (raw: unknown) => void) =>
    (event: IpcMainInvokeEvent, raw: unknown) => {
      if (!fromOwner(event)) {
        throw new Error('Desktop controls belong to FluidEQ.');
      }
      handler(raw);
      return manager.state();
    };

  // The window asking for the state is the first moment it can answer the
  // monitors' audio reads, so what was set before FluidEQ last closed comes
  // back here — or later, when the membership is confirmed.
  ipcMain.handle(WALLPAPER.state, ownerOnly(manager.restoreSaved));
  ipcMain.handle(
    WALLPAPER.start,
    ownerOnly((raw) => {
      // A request this main cannot read is refused out loud: answered with
      // the state as it was, the dialog took "nothing changed" for success
      // and closed, and the desktop stayed as it was with nothing said.
      if (!isWallpaperStart(raw)) {
        log.warn('Desktop background: a start request of an unknown shape.');
        throw new Error('Not a desktop background request.');
      }
      manager.start(raw);
    }),
  );
  ipcMain.handle(
    WALLPAPER.stop,
    ownerOnly((raw) => {
      if (!isWallpaperStop(raw)) {
        log.warn('Desktop background: a stop request of an unknown shape.');
        throw new Error('Not a desktop background request.');
      }
      manager.stop(raw);
    }),
  );
  // Only this fixed link, never anything the window says: FluidWallpapers
  // opens on its desktop settings, where how its wallpapers play is set.
  ipcMain.handle(
    WALLPAPER.openInPeer,
    ownerOnly(() => {
      shell
        .openExternal(FLUIDWALLPAPERS_DESKTOP_LINK)
        .catch((error: unknown) =>
          log.warn(
            `Desktop background: FluidWallpapers did not open: ${error}`,
          ),
        );
    }),
  );
  ipcMain.handle(
    WALLPAPER.pause,
    ownerOnly((raw) => {
      if (!isWallpaperPause(raw)) {
        log.warn('Desktop background: a pause request of an unknown shape.');
        throw new Error('Not a desktop background request.');
      }
      manager.pause(raw);
    }),
  );
  ipcMain.handle(
    WALLPAPER.bootstrap,
    (event): IWallpaperBootstrap | undefined => {
      const surface = surfaceOf(event);
      if (!surface) {
        return undefined;
      }
      if (!manager.surfaceOwned(surface)) {
        manager.failUnowned();
        return undefined;
      }
      return { ...surface.scene, state: surface.surfaceState() };
    },
  );
  ipcMain.handle(WALLPAPER.requestAudio, (event) => {
    const surface = surfaceOf(event);
    if (!surface) {
      return undefined;
    }
    if (!manager.surfaceOwned(surface)) {
      manager.failUnowned();
      return undefined;
    }
    return manager.requestAudio(surface);
  });

  const cleanups = [
    onWindowMessage(WALLPAPER.performance, (event, raw: unknown) => {
      if (fromOwner(event) && isScenePerformance(raw)) {
        manager.setPerformance(raw);
      }
    }),
    onWindowMessage(WALLPAPER.cameraControl, (event, raw: unknown) => {
      if (fromOwner(event) && isSceneCameraControl(raw)) {
        manager.setCameraControl(raw);
      }
    }),
    onWindowMessage(WALLPAPER.tuning, (event, raw: unknown) => {
      if (fromOwner(event) && isWallpaperTuningMap(raw)) {
        manager.setTuning(raw);
      }
    }),
    onWindowMessage(WALLPAPER.graphLook, (event, raw: unknown) => {
      if (fromOwner(event) && isWallpaperLookId(raw)) {
        manager.setGraphLook(raw);
      }
    }),
    onWindowMessage(WALLPAPER.graphDaylight, (event, raw: unknown) => {
      if (fromOwner(event) && isWallpaperDaylight(raw)) {
        manager.setGraphDaylight(raw);
      }
    }),
    onWindowMessage(WALLPAPER.brightnessDaylight, (event, raw: unknown) => {
      // A number only: Brightness is never the clock.
      if (
        fromOwner(event) &&
        typeof raw === 'number' &&
        isWallpaperDaylight(raw)
      ) {
        manager.setBrightnessDaylight(raw);
      }
    }),
    // The window's language, for the words a desktop page shows (its view
    // reset): as main has it now, and again whenever the window changes it.
    (() => {
      manager.setLocale(deps.locale());
      return deps.onLocale(manager.setLocale);
    })(),
    onWindowMessage(WALLPAPER.audio, (event, raw: unknown) => {
      if (fromOwner(event)) {
        manager.acceptAudio(raw);
      }
    }),
    onWindowMessage(WALLPAPER.audioReady, (event) => {
      if (fromOwner(event)) {
        manager.audioReady();
      }
    }),
    onWindowMessage(WALLPAPER.failed, (event, reason: unknown) => {
      const surface = surfaceOf(event);
      if (surface) {
        manager.surfaceFailed(surface, reason);
      }
    }),
    // What the page's scene loop saw, named by the look this monitor shows:
    // the page itself knows only the pack.
    onWindowMessage(WALLPAPER.sceneFailure, (event, raw: unknown) => {
      const surface = surfaceOf(event);
      const entry = readSceneFailureEntry(raw);
      if (surface && entry) {
        logSceneFailure({
          ...entry,
          lookId: surface.lookId,
          surface: 'desktop',
        });
      }
    }),
    onWindowMessage(WALLPAPER.drawn, (event, generation: unknown) => {
      const surface = surfaceOf(event);
      if (!surface) {
        return;
      }
      if (!manager.surfaceOwned(surface)) {
        manager.failUnowned();
        return;
      }
      if (surface.drawn(generation)) {
        manager.surfaceDrawn(surface);
      }
    }),
  ];

  let disposed = false;
  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    manager.dispose();
    cleanups.forEach((cleanup) => cleanup());
    [
      WALLPAPER.state,
      WALLPAPER.start,
      WALLPAPER.stop,
      WALLPAPER.pause,
      WALLPAPER.openInPeer,
      WALLPAPER.bootstrap,
      WALLPAPER.requestAudio,
    ].forEach((channel) => ipcMain.removeHandler(channel));
  };
  app.once('before-quit', dispose);
  // Handed out so game profiles can hold every screen still while somebody
  // is playing, without the backgrounds knowing what a game is.
  return {
    dispose,
    setGameInFront: manager.setGameInFront,
    // "Reset all settings", which main's own handler runs.
    reset: manager.reset,
  };
};

export default registerWallpaperIpc;
