import type { Display, WebContents } from 'electron';
import log from 'electron-log';
import type { LocaleCode } from '../../common/i18n';
import type { IScenePerformance } from '../../common/scenePerformance';
import type { ISceneCameraControl } from '../../common/sceneCameraControl';
import {
  answersMouse,
  type IWallpaperChoice,
  type IWallpaperScreen,
  type IWallpaperTuning,
  type TWallpaperCover,
  type TWallpaperDaylight,
  type TWallpaperError,
  type TWallpaperPause,
} from '../../common/wallpaper';
import { drawnByDesktopHost, drawnByHostAt } from './desktopScene';
import {
  createDesktopSurface,
  type IDesktopSurface,
  type IDesktopSurfaceOptions,
  type IWallpaperScene,
} from './surface';

export interface IMonitorFailure {
  choice: IWallpaperChoice;
  error: TWallpaperError;
}

interface IMonitorBackgroundsOptions {
  /** The desktop helper, when this build has one. */
  executable(): string | undefined;
  /**
   * Why a monitor should not play now, given what keeps its desktop out of
   * sight, if anything does.
   */
  pauseReason(cover: TWallpaperCover): TWallpaperPause | undefined;
  /** The window's frame rate and resolution choice, as it is now. */
  performance(): IScenePerformance;
  /** How the window moves a scene's camera, as it is now. */
  cameraControl(): ISceneCameraControl;
  /** What the listener set for one visualizer, as it is now. */
  tuning(lookId: string): IWallpaperTuning | undefined;
  /** The window's time of day, once it has said it. */
  daylight(): TWallpaperDaylight | undefined;
  /** The window's Brightness as a time of day, once it has said it. */
  brightness(): number | undefined;
  /** The window's language, as it is now. */
  locale(): LocaleCode;
  /** The last surface has gone. */
  onEmpty(): void;
  /**
   * Whether a new window may go on the desktop now: false while the other
   * app plays the desktop (desktop sharing, one engine at a time). Nothing is
   * recorded for a monitor refused this way: it shows the other app's scene.
   * Absent, always.
   */
  mayPlace?(): boolean;
  /**
   * A background drawn by the C++ host (`nativeSurface.ts`), for what it
   * draws as the page would; absent where the host cannot run.
   */
  nativeSurface?: (options: IDesktopSurfaceOptions) => IDesktopSurface;
}

/**
 * Each monitor's surface, or the reason it has none. A failure is kept until
 * that monitor is started again or stopped, so the window can say which
 * monitor failed and why — and so a retry keeps the wave and motion it was
 * set with.
 */
export const createMonitorBackgrounds = (
  options: IMonitorBackgroundsOptions,
) => {
  const surfaces = new Map<number, IDesktopSurface>();
  /**
   * The background a monitor is still showing while its replacement loads.
   * It is off the list the window is told about — what that says is what the
   * monitor is coming to — but it is still drawing, still served its audio,
   * and still paused with the rest.
   */
  const leaving = new Map<number, IDesktopSurface>();
  const failures = new Map<number, IMonitorFailure>();
  // Set once by the owner, which publishes the state these maps make up.
  let changed: () => void = () => undefined;
  /**
   * What should draw `scene` set with `choice`: the host where it can. Not a
   * monitor that answers the mouse, nor one whose camera circles by itself:
   * the host draws every scene at its home camera, with no Reset view. And
   * only at a quality whose sizes the host draws as the page does
   * (`drawnByHostAt`).
   */
  const drawerFor = (
    choice: IWallpaperChoice,
    scene: IWallpaperScene,
  ): IDesktopSurface['drawnBy'] =>
    options.nativeSurface &&
    drawnByDesktopHost(scene, choice.motion) &&
    !answersMouse(choice) &&
    options.cameraControl().orbit === 'off' &&
    drawnByHostAt(options.performance())
      ? 'host'
      : 'page';

  const letGo = (displayId: number) => {
    const surface = leaving.get(displayId);
    leaving.delete(displayId);
    surface?.release();
  };

  const remove = (displayId: number) => {
    letGo(displayId);
    const surface = surfaces.get(displayId);
    surfaces.delete(displayId);
    surface?.release();
    if (surface && surfaces.size === 0) {
      options.onEmpty();
    }
  };

  const fail = (
    displayId: number,
    choice: IWallpaperChoice,
    error: TWallpaperError,
  ) => {
    remove(displayId);
    failures.set(displayId, { choice, error });
  };

  const place = (
    display: Display,
    choice: IWallpaperChoice,
    scene: IWallpaperScene,
  ) => {
    if (options.mayPlace && !options.mayPlace()) {
      return;
    }
    // A new window replacing another — a monitor that changed shape, which
    // no window can follow (`change` covers everything else) — used to take
    // the old one off the desktop first, so the plain wallpaper was on screen
    // for as long as the new scene took to load and compile. The one playing
    // stays until the new one is on the desktop, or has learned it must not
    // be seen at all.
    const playing = surfaces.get(display.id);
    const handOver = playing?.phase() === 'running' ? playing : undefined;
    if (handOver) {
      letGo(display.id);
      surfaces.delete(display.id);
      leaving.set(display.id, handOver);
    } else {
      remove(display.id);
    }
    failures.delete(display.id);
    const executable = options.executable();
    if (!executable) {
      letGo(display.id);
      failures.set(display.id, { choice, error: 'unavailable' });
      return;
    }
    let surface: IDesktopSurface | undefined;
    try {
      const create =
        drawerFor(choice, scene) === 'host' && options.nativeSurface
          ? options.nativeSurface
          : createDesktopSurface;
      surface = create({
        displayId: display.id,
        bounds: display.bounds,
        scale: display.scaleFactor,
        choice,
        scene,
        performance: options.performance(),
        cameraControl: options.cameraControl(),
        tuning: options.tuning(choice.lookId),
        daylight: options.daylight,
        brightness: options.brightness,
        locale: options.locale,
        executable,
        pauseReason: options.pauseReason,
        onReady: () => {
          // Only what this surface replaced, and only while it is still the
          // monitor's: a late report from one already replaced again must not
          // take its successor's predecessor away.
          if (surfaces.get(display.id) === surface) {
            letGo(display.id);
          }
        },
        onChange: () => changed(),
        onFail: (error) => {
          // A replaced surface reporting late must not remove its successor.
          if (surface && surfaces.get(display.id) !== surface) {
            return;
          }
          fail(display.id, surface?.choice() ?? choice, error);
          changed();
        },
      });
    } catch (error) {
      log.warn(`Desktop visualizer start: ${error}`);
      letGo(display.id);
      failures.set(display.id, { choice, error: 'renderer' });
      return;
    }
    // A surface that failed while it was being built has recorded why, and
    // took the one it was replacing with it.
    if (!failures.has(display.id)) {
      surfaces.set(display.id, surface);
    }
  };

  /**
   * Another visualizer for a monitor: into the page already on it, which
   * crossfades once the new one has drawn, wherever that window still fits
   * the monitor. `place` alone put every change in a window of its own, and
   * the swap between the two windows was a blink and a hard cut, never a
   * fade. A monitor with nothing on it, or one whose rectangle has changed,
   * gets a new window as before (the desktop helper cannot move one).
   */
  const change = (
    display: Display,
    choice: IWallpaperChoice,
    scene: IWallpaperScene,
  ) => {
    const playing = surfaces.get(display.id);
    const { x, y, width, height } = display.bounds;
    if (
      playing &&
      playing.bounds.x === x &&
      playing.bounds.y === y &&
      playing.bounds.width === width &&
      playing.bounds.height === height &&
      // The host and the page cannot take each other's scenes.
      playing.drawnBy === drawerFor(choice, scene)
    ) {
      playing.changeScene(choice, scene, options.tuning(choice.lookId));
      return;
    }
    place(display, choice, scene);
  };

  return {
    /** Hears what a surface changes on its own: its phase, or its failing. */
    onChange: (listener: () => void) => {
      changed = listener;
    },
    place,
    change,
    fail,
    /** Nothing on the monitor: no surface and no failure. */
    clear: (displayId: number) => {
      remove(displayId);
      failures.delete(displayId);
    },
    /**
     * Every window off the desktop at once, the ones on their way out too,
     * with nothing recorded against their monitors: the other app plays them
     * now. A monitor's failure stays.
     */
    releaseAll: () => {
      [...surfaces.keys()].forEach(remove);
      [...leaving.keys()].forEach(letGo);
    },
    /** Every running surface failed for one reason; false when none ran. */
    failEverywhere: (error: TWallpaperError): boolean => {
      const running = [...surfaces.values()];
      running.forEach((surface) =>
        fail(surface.displayId, surface.choice(), error),
      );
      return running.length > 0;
    },
    surfaceOn: (displayId: number) => surfaces.get(displayId),
    /** Whether `surface` can take `choice` as it is drawn now. */
    drawsAlike: (surface: IDesktopSurface, choice: IWallpaperChoice): boolean =>
      surface.drawnBy === drawerFor(choice, surface.scene),
    lookOn: (displayId: number) => surfaces.get(displayId)?.lookId,
    surfaces: () => [...surfaces.values()],
    failures: () => [...failures],
    failureOn: (displayId: number) => failures.get(displayId),
    ids: () => [...surfaces.keys(), ...failures.keys()],
    // A background on its way out still draws, so its page is still answered:
    // the audio it reads, and the frames and failures it reports.
    surfaceFor: (contents: WebContents) =>
      [...surfaces.values(), ...leaving.values()].find((surface) =>
        surface.owns(contents),
      ),
    applyPolicy: () => {
      surfaces.forEach((surface) => surface.applyPolicy());
      leaving.forEach((surface) => surface.applyPolicy());
    },
    /** The window's choice changed: every monitor playing follows it. */
    retunePerformance: (next: IScenePerformance) =>
      surfaces.forEach((surface) => surface.retunePerformance(next)),
    /** The window's way of moving a camera changed: every monitor follows. */
    retuneCameraControl: (next: ISceneCameraControl) =>
      surfaces.forEach((surface) => surface.retuneCameraControl(next)),
    /**
     * The listener tuned their visualizers: every monitor takes what belongs
     * to the look it shows, whichever monitors those are.
     */
    applyTuning: (tuningOf: (lookId: string) => IWallpaperTuning | undefined) =>
      surfaces.forEach((surface) =>
        surface.applyTuning(tuningOf(surface.lookId)),
      ),
    /**
     * The window's time of day moved: every monitor following the graph
     * follows it, the one fading out included, so a crossfade does not pass
     * through the hour it left.
     */
    applyDaylight: () => {
      surfaces.forEach((surface) => surface.applyDaylight());
      leaving.forEach((surface) => surface.applyDaylight());
    },
    /** The window's language changed: every page's words follow it. */
    applyLocale: () => {
      surfaces.forEach((surface) => surface.applyLocale());
      leaving.forEach((surface) => surface.applyLocale());
    },
    screens: (): IWallpaperScreen[] => [
      ...[...surfaces.values()].map((surface): IWallpaperScreen => ({
        displayId: surface.displayId,
        ...surface.choice(),
        phase: surface.phase(),
        pauseReason: surface.pauseReason(),
        ...(surface.drawnBy === 'host' ? { drawnByHost: true as const } : {}),
      })),
      ...[...failures].map(([displayId, failure]): IWallpaperScreen => ({
        displayId,
        ...failure.choice,
        phase: 'error',
        error: failure.error,
      })),
    ],
    dispose: () => {
      [...surfaces.keys()].forEach(remove);
      // A hand-over in flight on a monitor with nothing else on it: its window
      // outlives the app that put it there unless it is let go here too.
      [...leaving.keys()].forEach(letGo);
      failures.clear();
    },
  };
};
