import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type { ISceneCameraControl } from '../common/sceneCameraControl';
import type { IScenePerformance } from '../common/scenePerformance';
import {
  WALLPAPER,
  type IWallpaperAudio,
  type IWallpaperPause,
  type IWallpaperStart,
  type IWallpaperTuning,
  type TWallpaperDaylight,
} from '../common/wallpaper';

/**
 * Controls belong to the app. The wallpaper receives a separate preload.
 * Main's replies are `unknown` here on purpose: the window checks their shape.
 */
const wallpaperBridge = {
  /**
   * The window's frame rate and resolution choice for visualizers, so the
   * monitors' pages — which have no store of their own — draw by it too.
   */
  setScenePerformance: (value: IScenePerformance) =>
    ipcRenderer.send(WALLPAPER.performance, value),
  /**
   * How a scene's camera is moved, so the monitors' pages and the desktop
   * helper follow the window's choice.
   */
  setSceneCameraControl: (value: ISceneCameraControl) =>
    ipcRenderer.send(WALLPAPER.cameraControl, value),
  /**
   * What the listener set for each visualizer — its controls, its timing and
   * the band it is drawn in — so a monitor showing one is drawn as the window
   * draws it. The whole record, on every change.
   */
  setSceneTuning: (value: Record<string, IWallpaperTuning>) =>
    ipcRenderer.send(WALLPAPER.tuning, value),
  /**
   * The Plus visualizer the graph shows, each time it changes to another
   * one, for the monitors set to follow the graph.
   */
  setGraphLook: (lookId: string) =>
    ipcRenderer.send(WALLPAPER.graphLook, lookId),
  /**
   * The time of day the window asks of its scenes, each time it moves — or
   * the clock, once — for the monitors set to follow the graph.
   */
  setGraphDaylight: (daylight: TWallpaperDaylight) =>
    ipcRenderer.send(WALLPAPER.graphDaylight, daylight),
  setBrightnessDaylight: (daylight: number) =>
    ipcRenderer.send(WALLPAPER.brightnessDaylight, daylight),
  getWallpaperState: (): Promise<unknown> =>
    ipcRenderer.invoke(WALLPAPER.state),
  startWallpaper: (request: IWallpaperStart): Promise<unknown> =>
    ipcRenderer.invoke(WALLPAPER.start, request),
  /** Without ids, every monitor stops. */
  stopWallpaper: (displayIds?: number[]): Promise<unknown> =>
    ipcRenderer.invoke(WALLPAPER.stop, displayIds),
  /** The person's Pause or Resume; without ids, every monitor. */
  pauseWallpaper: (request: IWallpaperPause): Promise<unknown> =>
    ipcRenderer.invoke(WALLPAPER.pause, request),
  onWallpaperState: (listener: (state: unknown) => void) => {
    const receive = (_event: IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(WALLPAPER.changed, receive);
    return () => {
      ipcRenderer.removeListener(WALLPAPER.changed, receive);
    };
  },
  onWallpaperAudioRequest: (listener: (requestId: number) => void) => {
    const receive = (_event: IpcRendererEvent, requestId: number) =>
      listener(requestId);
    ipcRenderer.on(WALLPAPER.readAudio, receive);
    // Only now can a read be answered, so main lets go of any sent earlier.
    ipcRenderer.send(WALLPAPER.audioReady);
    return () => {
      ipcRenderer.removeListener(WALLPAPER.readAudio, receive);
    };
  },
  sendWallpaperAudio: (requestId: number, frame: IWallpaperAudio) =>
    ipcRenderer.send(WALLPAPER.audio, { requestId, frame }),
  /**
   * Whether the window shows what this computer sends to another, which the
   * backgrounds then show too, answered by the window and not the core.
   */
  setWallpaperSoundFromWindow: (fromWindow: boolean) =>
    ipcRenderer.send(WALLPAPER.soundFromWindow, fromWindow),
};

export default wallpaperBridge;
