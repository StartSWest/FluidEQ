/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import { cameraMotionOf } from '../../common/sceneCameraControl';
import {
  WALLPAPER_CLOCK_DAYLIGHT,
  answersMouse,
  monitorDaylight,
  type IWallpaperSurfaceState,
  type TWallpaperCover,
  type TWallpaperPause,
} from '../../common/wallpaper';
import type { TSceneFailure } from '../scenePackStore';
import type { IDesktopHost } from './desktopHost';
import type { IMonitorDrawChoice, IMonitorRect } from './desktopHostWire';
import {
  desktopHostSceneOf,
  measuredByFluidEq,
  monitorDrawChoiceOf,
} from './desktopScene';
import {
  startWallpaperHost,
  type IWallpaperHost,
  type TWallpaperHostEvent,
} from './nativeHost';
import type { IDesktopSurface, IDesktopSurfaceOptions } from './surface';

/** The cover each of the helper's reports describes (`surface.ts`). */
const COVERS: Record<
  Exclude<TWallpaperHostEvent, 'ready' | 'error'>,
  TWallpaperCover
> = {
  active: 'none',
  paused: 'others',
  'paused-owner': 'window',
};

export interface INativeDesktopSurfaceOptions extends IDesktopSurfaceOptions {
  /** The monitor's rectangle in physical pixels, for the host's window. */
  rect: IMonitorRect;
  host: IDesktopHost;
  /** Whether the computer runs on its battery: every refresh is then sixty. */
  onBattery(): boolean;
  /**
   * The host drew the scene this surface shows now: the build is one that
   * plays, as a page's `drawn` says for its own (`sceneBuilds.ts`).
   */
  onSceneDrawn(): void;
  /**
   * The scene itself failed in the host — its code would not compile, or the
   * GPU reset under one of its frames — which the manager answers as it does
   * a page's: an earlier build of it in its place, or the monitor refused
   * (`surfaceFailed` in `manager.ts`).
   */
  onSceneFailed(reason: TSceneFailure): void;
}

/**
 * One monitor's background drawn by C++ (`desktopHost.ts`) rather than by a
 * hidden page: the same surface to the backgrounds (`surface.ts`), the same
 * desktop helper placing the window behind the icons and saying when the
 * monitor is covered, and the same rules — placed once the scene has a
 * frame, shown only then, a pause holding the picture and drawing nothing.
 * What the page drew from (`WallpaperSceneLayer.tsx`), main works out here
 * (`desktopScene.ts`). Only for a background the host draws as the page
 * would (`drawnByDesktopHost`, and never one that answers the mouse or
 * circles its camera, which the host cannot yet): the backgrounds keep the
 * page for the rest.
 */
export const createNativeDesktopSurface = (
  options: INativeDesktopSurfaceOptions,
): IDesktopSurface => {
  const { displayId, bounds, executable, rect } = options;
  let { scene } = options;
  let { lookId, wave, motion } = options.choice;
  let followsGraph = options.choice.followsGraph === true;
  let ownDaylight = options.choice.daylight;
  // Kept as chosen and said back; the host never takes the mouse, so a
  // monitor that answers it is drawn by its page (`drawerFor`).
  let interactive = answersMouse(options.choice);
  // The person's own pause of this monitor (`IWallpaperChoice.paused`).
  let paused = options.choice.paused === true;
  let { performance, tuning, cameraControl } = options;
  if (tuning?.wave) {
    wave = tuning.wave;
  }
  let helper: IWallpaperHost | undefined;
  let hwnd: bigint | undefined;
  let released = false;
  let attached = false;
  let coverKnown = false;
  let cover: TWallpaperCover = 'none';
  let ready = false;
  let frameReady = false;
  let renderGeneration = 1;
  // The last scene the host's first frame was reported for (`onSceneDrawn`).
  let reportedGeneration = 0;
  let phase: IWallpaperSurfaceState['phase'] = 'starting';
  let pauseReason: TWallpaperPause | undefined;
  let drawingPaused = false;

  const drawChoice = (): IMonitorDrawChoice =>
    monitorDrawChoiceOf(performance, options.onBattery());
  let toldChoice = JSON.stringify(drawChoice());
  /** The choice told again, when the performance or the battery moved it. */
  const retell = () => {
    const next = drawChoice();
    const text = JSON.stringify(next);
    if (text !== toldChoice) {
      toldChoice = text;
      monitor.choose(next);
    }
  };

  // The time of day this monitor draws at (`monitorDaylight`): the graph's
  // while it follows the graph, else its own, and the clock where it has no
  // choice of its own.
  const shownDaylight = () =>
    monitorDaylight(
      { followsGraph, daylight: ownDaylight },
      { graph: options.daylight(), brightness: options.brightness() },
    );
  let toldDaylight = shownDaylight();

  const surfaceState = (): IWallpaperSurfaceState => ({
    phase,
    renderGeneration,
    wave,
    motion,
    performance,
    ...(tuning ? { tuning } : {}),
    ...(toldDaylight !== undefined ? { daylight: toldDaylight } : {}),
    interactive,
    camera: cameraMotionOf(cameraControl),
    locale: options.locale(),
  });

  // Declared before the monitor opens: its answers can only come later, on
  // the event loop, but their handlers read this binding.
  let fail: (
    error: Parameters<IDesktopSurfaceOptions['onFail']>[0],
  ) => void = () => undefined;

  const applyPolicy = () => {
    // The helper says whether any of this monitor's desktop is in sight right
    // after placing the window; showing before that could flash over a game.
    if (released) {
      return;
    }
    // Unplugged or plugged in: every refresh the monitor offers, or sixty.
    retell();
    if (!helper || !attached || !coverKnown) {
      return;
    }
    // The person's pause holds the scene still once it has drawn its first
    // frame, so a monitor paused before a launch shows its picture, not the
    // plain desktop (`surface.ts`).
    const reason = paused && frameReady ? 'user' : options.pauseReason(cover);
    if (reason) {
      phase = 'paused';
    } else {
      phase = frameReady ? 'running' : 'starting';
    }
    pauseReason = reason;
    // Paused, the host draws nothing and the picture stays; only saving
    // power on battery takes it off (`surface.ts` says why).
    const held = reason !== undefined;
    if (held !== drawingPaused) {
      drawingPaused = held;
      monitor.pause(held);
    }
    helper.setVisible(reason !== 'battery' && frameReady);
    if (!ready) {
      ready = true;
      options.onReady();
    }
    options.onChange();
  };

  const place = () => {
    if (helper || hwnd === undefined) {
      return;
    }
    const handle = Buffer.alloc(8);
    handle.writeBigUInt64LE(hwnd);
    try {
      helper = startWallpaperHost(
        executable,
        handle,
        (message) => {
          if (released) {
            return;
          }
          if (message === 'error') {
            fail('host');
            return;
          }
          if (message === 'ready') {
            attached = true;
          } else {
            coverKnown = true;
            cover = COVERS[message];
          }
          applyPolicy();
        },
        // The helper is never told `touch` for a monitor the host draws, so
        // no record of the mouse ever comes.
        () => undefined,
        monitor.pid(),
      );
    } catch (error) {
      log.warn(`Desktop visualizer attachment: ${error}`);
      fail('host');
    }
  };

  const daylightOf = () => {
    toldDaylight = shownDaylight();
    return toldDaylight === undefined ||
      toldDaylight === WALLPAPER_CLOCK_DAYLIGHT
      ? ({ clock: true } as const)
      : ({ clock: false, value: toldDaylight } as const);
  };

  const monitor = options.host.open(rect, drawChoice(), {
    window: (window) => {
      hwnd = window;
    },
    loaded: () => undefined,
    drawn: (id) => {
      if (released || id !== renderGeneration) {
        return;
      }
      frameReady = true;
      // Once per scene shown, as a page reports the scene it was last given.
      if (reportedGeneration !== id) {
        reportedGeneration = id;
        options.onSceneDrawn();
      }
      // Placed only once the scene has a frame, so the desktop never shows
      // an empty window while the shader links.
      if (helper) {
        applyPolicy();
      } else {
        place();
      }
    },
    failed: (id, reason, words) => {
      if (id !== 0 && id !== renderGeneration) {
        return;
      }
      log.warn(`Desktop visualizer (C++): ${reason} ${words}`);
      // The scene's own failures are the manager's to answer, as a page's
      // are; anything else is the host's, and the monitor's to report.
      if (id !== 0 && (reason === 'compile' || reason === 'gpu-reset')) {
        options.onSceneFailed(reason);
        return;
      }
      fail('renderer');
    },
  });

  const show = () =>
    monitor.show(
      renderGeneration,
      desktopHostSceneOf(scene, rect, wave, tuning),
      measuredByFluidEq(scene),
    );

  const release = () => {
    if (released) {
      return;
    }
    released = true;
    helper?.stop();
    monitor.close();
  };

  fail = (error) => {
    if (released) {
      return;
    }
    release();
    options.onFail(error);
  };

  monitor.daylight(daylightOf());
  show();

  /** A change that the scene's program is built from: drawn as a new one. */
  const reshow = () => {
    renderGeneration += 1;
    show();
    options.onChange();
  };

  /** The time of day told again, when what decides it moved. */
  const retellDaylight = () => {
    if (shownDaylight() !== toldDaylight) {
      monitor.daylight(daylightOf());
    }
  };

  return {
    displayId,
    drawnBy: 'host',
    bounds,
    get lookId() {
      return lookId;
    },
    get scene() {
      return scene;
    },
    phase: () => phase,
    pauseReason: () => pauseReason,
    choice: () => ({
      lookId,
      wave,
      motion,
      ...(followsGraph ? { followsGraph } : {}),
      ...(ownDaylight ? { daylight: ownDaylight } : {}),
      ...(interactive ? {} : { interactive: false }),
      ...(paused ? { paused: true } : {}),
    }),
    retunePerformance: (next) => {
      performance = next;
      retell();
    },
    // The host draws a scene at its home camera; a monitor whose camera
    // circles on its own is moved to its page (`drawsAlike`).
    retuneCameraControl: (next) => {
      cameraControl = next;
    },
    applyTuning: (next) => {
      const nextWave = next?.wave ?? wave;
      if (
        JSON.stringify(next ?? null) === JSON.stringify(tuning ?? null) &&
        nextWave.height === wave.height &&
        nextWave.position === wave.position
      ) {
        return;
      }
      tuning = next;
      wave = nextWave;
      reshow();
    },
    applyDaylight: retellDaylight,
    // The host draws no words.
    applyLocale: () => undefined,
    retune: (next) => {
      followsGraph = next.followsGraph === true;
      ownDaylight = next.daylight;
      interactive = answersMouse(next);
      if ((next.paused === true) !== paused) {
        paused = next.paused === true;
        applyPolicy();
      }
      const moved =
        next.wave.height !== wave.height ||
        next.wave.position !== wave.position;
      ({ wave, motion } = next);
      retellDaylight();
      if (moved) {
        reshow();
      }
    },
    changeScene: (nextChoice, nextScene, nextTuning) => {
      if (released) {
        return;
      }
      ({ lookId, wave, motion } = nextChoice);
      followsGraph = nextChoice.followsGraph === true;
      ownDaylight = nextChoice.daylight;
      interactive = answersMouse(nextChoice);
      const wasPaused = paused;
      paused = nextChoice.paused === true;
      scene = nextScene;
      tuning = nextTuning;
      if (tuning?.wave) {
        wave = tuning.wave;
      }
      retellDaylight();
      // The scene on the monitor stays until the new one has linked.
      reshow();
      if (paused !== wasPaused) {
        applyPolicy();
      }
    },
    surfaceState,
    owns: () => false,
    applyPolicy,
    // The host says its own frames; a page's report is never this one's.
    drawn: () => false,
    fail: (error) => fail(error),
    release,
  };
};
