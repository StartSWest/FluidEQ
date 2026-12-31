/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { ipcRenderer, IpcRendererEvent, webUtils } from 'electron';
import type { IMotionPreferenceState } from './ipc/motionPreference';
import type { TMotionPreference } from './motionPreference';
import {
  FEATURES_GET_CHANNEL,
  FEATURES_SET_CHANNEL,
  type TFeaturesOff,
} from '../common/features';
import type { IStartWithWindows } from './startWithWindows';
import {
  WINDOW_SWEEP_CHANNEL,
  type IWindowState,
  type TWindowMode,
} from '../common/windowMode';
import {
  WINDOW_ZOOM_SET_CHANNEL,
  type TZoomStep,
} from '../common/windowZoomSteps';
// Type only, so the preload bundle does not pull `child_process` in behind it.
import type { TMediaTransportAction } from './mediaKeys';
import type { ISystemMediaSnapshot } from './systemMedia';
import {
  ITaskbarTransportState,
  TASKBAR_TRANSPORT_ACTION,
  TASKBAR_TRANSPORT_STATE,
  TTaskbarTransportAction,
} from '../common/taskbarTransport';
import {
  isTrayMenuCommand,
  TRAY_MENU_ASK,
  TRAY_MENU_COMMAND,
  TRAY_MENU_LOOK,
  TRAY_MENU_STATE,
  type ITrayMenuLook,
  type ITrayMenuState,
  type TTrayMenuCommand,
} from '../common/trayMenu';
import type { IAudioRestartOutcome } from '../common/audioEngine';
import {
  TASKBAR_ICON_CHANNEL,
  type TTaskbarIconRequest,
} from '../common/taskbarIcon';
import { VIDEO_DOWNLOAD_REVEAL } from '../common/videoDownloads';
import {
  CLIPBOARD_HAS_TEXT,
  CLIPBOARD_READ_TEXT,
} from '../common/clipboardText';
import {
  WINDOW_CAPTURE_COPY,
  WINDOW_CAPTURE_DROP,
  WINDOW_CAPTURE_PREVIEW,
  WINDOW_CAPTURE_TAKE,
  type IWindowCapture,
} from '../common/windowCapture';
import {
  RECORD_PRESETS_BESIDE,
  RECORD_PRESETS_LOAD,
  RECORD_PRESETS_PUT,
  RECORD_PRESETS_REMOVE,
  type IRecordPreset,
  type IRecordPresetPut,
} from '../common/recordPresets';
import { dspHostBridge } from './dspHost/bridge';
import karaokeBridge from './karaokeBridge';
import libraryBridge from './libraryBridge';
import libraryTagsBridge from './libraryTagsBridge';
import remoteAudioBridge from './remoteAudioBridge';
import accountBridge from './accountBridge';
import studioBridge from './studioBridge';
import plusBridge from './plusBridge';
import communityBridge from './communityBridge';
import fluidWallpapersBridge from './fluidWallpapersBridge';
import { engineHealthBridge } from './engineHealthBridge';
import { lightingBridge } from './lightingBridge';
import { outputMirrorBridge } from './outputMirrorBridge';
import { plusTermsNoticeBridge } from './plusTermsNoticeBridge';
import { recoveredProfilesBridge } from './recoveredProfilesBridge';
import { outsideOrnamentsBridge } from './outsideOrnamentsBridge';
import { sceneInsightsBridge } from './sceneInsightsBridge';
import { sceneStoreBridge } from './sceneStoreBridge';
import { lookStoreBridge } from './lookStoreBridge';
import weekWindowBridge from './weekWindowBridge';
import { presetLinkBridge } from './presetLinkBridge';
import { creatorBridge } from './creatorBridge';
import { plusReviewBridge } from './plusReviewBridge';
import { studioAgentBridge } from './studioAgentBridge';
import studioChatBridge from './studioChatBridge';
import soundChatBridge from './soundChatBridge';

export type Channels = string;

/**
 * `requestId` is sent when the window waits on a reply: main hands it back
 * beside the reply, which is how the reply finds that request among every
 * other one waiting on the same channel. A message nobody answers carries
 * none, and reaches main exactly as it always did.
 */
const sendMessage = (
  channel: Channels,
  args: unknown[],
  requestId?: number,
) => {
  if (requestId === undefined) {
    ipcRenderer.send(channel, args);
    return;
  }
  ipcRenderer.send(channel, args, requestId);
};

const on = (channel: Channels, func: (...args: unknown[]) => void) => {
  const subscription = (_event: IpcRendererEvent, ...args: unknown[]) =>
    func(...args);
  ipcRenderer.on(channel, subscription);

  return () => ipcRenderer.removeListener(channel, subscription);
};

// There is no `removeListener` here on purpose, and no `once` either.
//
// There was a `removeListener`, and it could not work: it built a brand new
// arrow function and asked Electron to remove that, which never matches
// anything registered, so it silently removed nothing at all. Every caller
// that believed it had cleaned up had not. Removal belongs to whoever
// subscribed, through the function `on` returns, because that is the only
// place the real subscription reference exists.
//
// `once` served requests, one listener each, and a one-shot listener takes
// whichever message reaches its channel first — somebody else's reply
// included. Requests now wait through `sendRequest`, which matches each reply
// to its request by id over a single `on` per channel.

const closeApp = () => {
  ipcRenderer.send('quit-app', []);
};

const openEqualizerApoConfigurator = () =>
  ipcRenderer.invoke('open-equalizer-apo-configurator') as Promise<string>;

const openEqualizerApoSettings = () =>
  ipcRenderer.invoke('open-equalizer-apo-settings') as Promise<string>;

const restartWindowsAudio = () =>
  ipcRenderer.invoke('restart-windows-audio') as Promise<IAudioRestartOutcome>;

/** A native message box owned by the window; resolves when it is dismissed. */
const showNativeMessage = (message: string) =>
  ipcRenderer.invoke('native-message', message) as Promise<void>;

/** A native OK/Cancel box; true when OK was pressed. */
const confirmNative = (message: string, ok: string, cancel: string) =>
  ipcRenderer.invoke('native-confirm', message, ok, cancel) as Promise<boolean>;

const minimizeWindow = () =>
  ipcRenderer.invoke('window-minimize') as Promise<void>;

const toggleMaximizeWindow = () =>
  ipcRenderer.invoke('window-toggle-maximize') as Promise<boolean>;

const closeWindow = () => ipcRenderer.invoke('window-close') as Promise<void>;

/**
 * Tell the main process which language the window is in.
 *
 * Only the tray menu needs it — everything else the main process says reaches
 * the user through the renderer, which already knows. The preference lives in
 * the renderer's local storage, so this is the only way it gets across.
 */
const setAppLocale = (locale: string) =>
  ipcRenderer.invoke('window-set-locale', locale) as Promise<void>;

/**
 * The colour the shell's floor is painted in, as `#rrggbb`. The theme decides
 * it and only the document knows it; what the window shows before the page's
 * first frame, and inside the strip a resize opens, is the native window's own
 * background, so it has to cross to main.
 */
const setWindowFloor = (colour: string) =>
  ipcRenderer.invoke('window-set-floor', colour) as Promise<void>;

/**
 * Linux: the system's on-screen keyboard, asked for when a finger lands in a
 * text field and put away when it leaves (`renderer/utils/touchKeyboard.ts`).
 */
const setTouchKeyboard = (shown: boolean) =>
  ipcRenderer.invoke('window-touch-keyboard', shown) as Promise<void>;

/**
 * Linux: asks to be told whenever the desktop covers this window or shows it
 * again, and answers what stands now (`main/linux/linuxWindowCovered.ts`).
 */
const watchWindowCovered = (listener: (isCovered: boolean) => void) => {
  const wrapped = (_event: IpcRendererEvent, isCovered: boolean) =>
    listener(isCovered);
  ipcRenderer.on('window-covered-changed', wrapped);
  ipcRenderer
    .invoke('window-covered-watch')
    .then((isCovered) => listener(isCovered === true))
    .catch(() => undefined);
  return () => {
    ipcRenderer.removeListener('window-covered-changed', wrapped);
  };
};

/** Animated or reduced, as chosen in the tools menu; applies from the next start. */
const motionPreference = () =>
  ipcRenderer.invoke(
    'motion-preference-get',
  ) as Promise<IMotionPreferenceState>;

const setMotionPreference = (motion: TMotionPreference) =>
  ipcRenderer.invoke(
    'motion-preference-set',
    motion,
  ) as Promise<IMotionPreferenceState>;

/** Which parts of FluidEQ are switched off, as main keeps them. */
const featuresOff = () =>
  ipcRenderer.invoke(FEATURES_GET_CHANNEL) as Promise<TFeaturesOff>;

/** One of the listener's zoom sizes, chosen in the main menu's Look column. */
const setWindowZoom = (step: TZoomStep) =>
  ipcRenderer.invoke(WINDOW_ZOOM_SET_CHANNEL, step) as Promise<boolean>;

const setFeaturesOff = (off: TFeaturesOff) =>
  ipcRenderer.invoke(FEATURES_SET_CHANNEL, off) as Promise<TFeaturesOff>;

/** Whether Windows starts FluidEQ when this person signs in. */
const startWithWindows = () =>
  ipcRenderer.invoke('start-with-windows-get') as Promise<IStartWithWindows>;

const setStartWithWindows = (wanted: boolean) =>
  ipcRenderer.invoke(
    'start-with-windows-set',
    wanted,
  ) as Promise<IStartWithWindows>;

/**
 * "Reset all settings": main's half of them (`ipc/settingsReset.ts`). The
 * window forgets its own half after this answers, and reloads.
 */
const resetSettings = () =>
  ipcRenderer.invoke('settings-reset') as Promise<void>;

/**
 * The taskbar button in the window's colours (`main/taskbarIcon.ts`):
 * answered once the icon is set, which is when the window sends the next.
 */
const setTaskbarIcon = (request: TTaskbarIconRequest) =>
  ipcRenderer.invoke(TASKBAR_ICON_CHANNEL, request) as Promise<void>;

/**
 * The release notes that shipped with this build.
 *
 * `latest` is the version just installed and nothing else; `all` is the whole
 * file. Which one is right depends on whether the reader asked to see this.
 */
const getChangelog = (scope: 'latest' | 'all') =>
  ipcRenderer.invoke('get-changelog', scope) as Promise<string>;

/** Quit and run the update that has already been downloaded. */
const installUpdate = () =>
  ipcRenderer.invoke('install-update') as Promise<void>;

const isWindowMaximized = () =>
  ipcRenderer.invoke('window-is-maximized') as Promise<boolean>;

/**
 * Both window flags at once, for the renderer's first look.
 *
 * The window outlives the page: a renderer reload keeps it exactly as it was
 * while every flag in the page starts again at nothing, and main's own
 * announcement of the state fires on `did-finish-load` — before React has
 * mounted anything that could hear it. Asked for on mount instead, the page
 * meets the window it actually has rather than the one it assumes.
 */
const getWindowState = () =>
  ipcRenderer.invoke('window-get-state') as Promise<IWindowState>;

/**
 * The full app or the player. Answers the mode the window is in afterwards —
 * the one asked for, except in full screen, where there is no size to change.
 */
const setWindowMode = (mode: TWindowMode) =>
  ipcRenderer.invoke('window-set-mode', mode) as Promise<TWindowMode>;

/** What this page has let go of, collected now: answered once it is. */
const sweepWindowPage = () =>
  ipcRenderer.invoke(WINDOW_SWEEP_CHANNEL) as Promise<boolean>;

/** The player's Always on top. */
const setWindowPinned = (isPinned: boolean) =>
  ipcRenderer.invoke('window-set-pinned', isPinned) as Promise<void>;

/**
 * The player's height, in the page's CSS pixels: a deck opening or closing,
 * or the player folding to one line and back.
 */
const resizePlayerWindow = (height: number) =>
  ipcRenderer.invoke('window-resize-player', height) as Promise<void>;

/** Real fullscreen. The renderer's own Fullscreen API cannot do this. */
const setWindowFullScreen = (next: boolean) =>
  ipcRenderer.invoke('window-set-full-screen', next) as Promise<boolean>;

/**
 * Press a media key for the whole machine, not for this app's player.
 *
 * A name and never a key code: main keeps the only table that turns one into
 * the other. Nothing comes back — Windows does not say who answered.
 */
const sendMediaTransport = (action: TMediaTransportAction) =>
  ipcRenderer.invoke('media-transport', action) as Promise<void>;

const setTaskbarTransport = (state: ITaskbarTransportState) =>
  ipcRenderer.invoke(TASKBAR_TRANSPORT_STATE, state) as Promise<void>;

const onTaskbarTransport = (
  listener: (action: TTaskbarTransportAction) => void,
) => {
  const wrapped = (_event: IpcRendererEvent, action: unknown) => {
    if (
      action === 'previous' ||
      action === 'toggle' ||
      action === 'next' ||
      action === 'surprise'
    ) {
      listener(action);
    }
  };
  ipcRenderer.on(TASKBAR_TRANSPORT_ACTION, wrapped);
  return () => {
    ipcRenderer.removeListener(TASKBAR_TRANSPORT_ACTION, wrapped);
  };
};

/**
 * The tray's menu, drawn by FluidEQ (`common/trayMenu.ts`): the window says
 * its colours and what its switches show, and hears what is pressed there.
 */
const setTrayMenuLook = (look: ITrayMenuLook) =>
  ipcRenderer.invoke(TRAY_MENU_LOOK, look) as Promise<void>;

const setTrayMenuState = (state: ITrayMenuState) =>
  ipcRenderer.invoke(TRAY_MENU_STATE, state) as Promise<void>;

/** The menu is opening: say the look and the state again. */
const onTrayMenuAsk = (listener: () => void) => {
  const wrapped = () => listener();
  ipcRenderer.on(TRAY_MENU_ASK, wrapped);
  return () => {
    ipcRenderer.removeListener(TRAY_MENU_ASK, wrapped);
  };
};

const onTrayMenuCommand = (listener: (command: TTrayMenuCommand) => void) => {
  const wrapped = (_event: IpcRendererEvent, command: unknown) => {
    if (isTrayMenuCommand(command)) {
      listener(command);
    }
  };
  ipcRenderer.on(TRAY_MENU_COMMAND, wrapped);
  return () => {
    ipcRenderer.removeListener(TRAY_MENU_COMMAND, wrapped);
  };
};

/**
 * Ask main to report what the rest of the machine is playing, or to stop.
 *
 * On only while the bar has none of this app's own players to show: the
 * watcher is a child process, and one nobody is reading is one that should
 * not be running.
 */
const watchSystemMedia = (enabled: boolean) =>
  ipcRenderer.invoke('system-media-watch', enabled) as Promise<void>;

/**
 * Skip, seek, stop, or quieten whatever the machine is playing.
 *
 * Skip and seek are buttons, drawn only where the session said it takes them
 * — the flags travel with each snapshot. `pause` is not a button: it is sent
 * when a player of this app's starts, so the machine's sound gets out of the
 * way exactly as one of our own players would. Group playback uses explicit
 * Play too, so the globally registered media key cannot catch its own output.
 */
const sendSystemMediaCommand = (
  command: 'next' | 'previous' | 'seek' | 'stop' | 'play' | 'pause',
  positionMs?: number,
) =>
  ipcRenderer.invoke(
    'system-media-command',
    command,
    positionMs,
  ) as Promise<void>;

/**
 * Quieten every program playing on this machine, sparing the one named.
 *
 * One player at a time, whoever the players are. With a name it is two
 * programs that are both somebody else's — a Netflix tab started over a
 * Spotify album — and the one that just started is spared. With no name it is
 * this app taking the sound: a song started here, or a computer sending over
 * the LAN link, and everything on this machine gets out of the way.
 *
 * This app's own players are never among them: they are stopped through the
 * register, which knows how, and Windows would only be asked about a session
 * they might not even have.
 *
 * Sent only while the "one player at a time" switch is on, and for another
 * program only when it has just gone from silent to playing — one that was
 * already playing is not somebody pressing play.
 */
const pauseOtherSystemPlayers = (exceptApp?: string) =>
  ipcRenderer.invoke('system-media-pause-others', exceptApp) as Promise<void>;

/**
 * The picture for the cover id a reading of the machine's player carried, or
 * nothing when that song has already moved on. Asked once per cover; the
 * readings themselves carry only the id.
 */
const getSystemMediaCover = (id: string) =>
  ipcRenderer.invoke('system-media-cover', id) as Promise<string | undefined>;

/** Whatever the machine is playing now, or nothing. */
const onSystemMedia = (
  listener: (snapshot: ISystemMediaSnapshot | undefined) => void,
) => {
  const wrapped = (
    _event: IpcRendererEvent,
    snapshot: ISystemMediaSnapshot | undefined,
  ) => listener(snapshot);
  ipcRenderer.on('system-media-changed', wrapped);
  return () => {
    ipcRenderer.removeListener('system-media-changed', wrapped);
  };
};

/** Electron removed File.path; this is the supported replacement. */
const getPathForFile = (file: File): string => webUtils.getPathForFile(file);

/** A Paste button's questions; see `common/clipboardText.ts`. */
const clipboardHasText = () =>
  ipcRenderer.invoke(CLIPBOARD_HAS_TEXT) as Promise<boolean>;

const readClipboardText = () =>
  ipcRenderer.invoke(CLIPBOARD_READ_TEXT) as Promise<string>;

/** A record's own presets; see `common/recordPresets.ts`. */
const loadRecordPresets = () =>
  ipcRenderer.invoke(RECORD_PRESETS_LOAD) as Promise<IRecordPreset[]>;

const putRecordPreset = (preset: IRecordPreset) =>
  ipcRenderer.invoke(RECORD_PRESETS_PUT, preset) as Promise<
    IRecordPresetPut | false
  >;

/** By a Library song's track id, or a Karaoke song's key. */
const takeRecordPresetsBeside = (song: string | { karaoke: string }) =>
  ipcRenderer.invoke(RECORD_PRESETS_BESIDE, song) as Promise<IRecordPreset[]>;

const removeRecordPreset = (id: string) =>
  ipcRenderer.invoke(RECORD_PRESETS_REMOVE, id) as Promise<boolean>;

/** The window's own picture for the forum; see `common/windowCapture.ts`. */
const takeWindowCapture = () =>
  ipcRenderer.invoke(WINDOW_CAPTURE_TAKE) as Promise<boolean>;
/** The picture just taken, to be shown; on the clipboard from here on. */
const previewWindowCapture = () =>
  ipcRenderer.invoke(WINDOW_CAPTURE_PREVIEW) as Promise<IWindowCapture | false>;

const copyWindowCapture = () =>
  ipcRenderer.invoke(WINDOW_CAPTURE_COPY) as Promise<boolean>;

const dropWindowCapture = () =>
  ipcRenderer.invoke(WINDOW_CAPTURE_DROP) as Promise<void>;

const revealVideoDownload = (filePath: string) =>
  ipcRenderer.invoke(VIDEO_DOWNLOAD_REVEAL, filePath) as Promise<boolean>;

export default {
  /**
   * What this build is running on, read once while the preload has a `process`.
   *
   * The window needs this to decide what to draw, and the transport buttons are
   * the case: they press Windows virtual keys, so on any other platform they
   * would be three controls that do nothing at all. Better not drawn.
   */
  platform: process.platform,
  ipcRenderer: {
    sendMessage,
    on,
    closeApp,
    openEqualizerApoConfigurator,
    openEqualizerApoSettings,
    restartWindowsAudio,
    showNativeMessage,
    confirmNative,
    minimizeWindow,
    toggleMaximizeWindow,
    closeWindow,
    setAppLocale,
    setWindowFloor,
    setTouchKeyboard,
    watchWindowCovered,
    motionPreference,
    setMotionPreference,
    featuresOff,
    setFeaturesOff,
    setWindowZoom,
    startWithWindows,
    setStartWithWindows,
    resetSettings,
    setTaskbarIcon,
    getChangelog,
    installUpdate,
    isWindowMaximized,
    getWindowState,
    setWindowMode,
    sweepWindowPage,
    setWindowPinned,
    resizePlayerWindow,
    setWindowFullScreen,
    sendMediaTransport,
    setTaskbarTransport,
    onTaskbarTransport,
    setTrayMenuLook,
    setTrayMenuState,
    onTrayMenuAsk,
    onTrayMenuCommand,
    watchSystemMedia,
    getSystemMediaCover,
    sendSystemMediaCommand,
    pauseOtherSystemPlayers,
    onSystemMedia,
    getPathForFile,
    revealVideoDownload,
    clipboardHasText,
    readClipboardText,
    loadRecordPresets,
    putRecordPreset,
    removeRecordPreset,
    takeRecordPresetsBeside,
    takeWindowCapture,
    previewWindowCapture,
    copyWindowCapture,
    dropWindowCapture,
    // Every feature's calls in a module of its own, spread rather than nested
    // so each one sits beside the calls above: the window reaches all of them
    // the same way, `window.electron.ipcRenderer.<call>`.
    ...dspHostBridge,
    ...karaokeBridge,
    ...libraryBridge,
    ...libraryTagsBridge,
    ...remoteAudioBridge,
    ...accountBridge,
    ...studioBridge,
    ...plusBridge,
    ...communityBridge,
    ...outputMirrorBridge,
    ...plusTermsNoticeBridge,
    ...recoveredProfilesBridge,
    ...outsideOrnamentsBridge,
    ...sceneInsightsBridge,
    ...sceneStoreBridge,
    ...lookStoreBridge,
    ...weekWindowBridge,
    ...presetLinkBridge,
    ...creatorBridge,
    ...plusReviewBridge,
    ...studioAgentBridge,
    ...studioChatBridge,
    ...soundChatBridge,
    ...engineHealthBridge,
    ...lightingBridge,
    ...fluidWallpapersBridge,
  },
};
