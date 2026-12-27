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

import path from 'path';
import { BrowserWindow, app, screen } from 'electron';
import log from 'electron-log';
import { RENDERER_READY_EVENT } from '../common/constants';
import { isPageStages, launchLine } from '../common/launchStages';
import {
  appMinimumSize,
  centreIn,
  clampInto,
  isPlayerRect,
  isUsableRect,
  playerFirstSize,
  playerMinimumSize,
  WINDOW_COMING_CHANNEL,
  WINDOW_MODE_PARAM,
  WINDOW_PUT_AWAY_CHANNEL,
  WINDOW_REST_KEPT_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
  WINDOW_SETTLED_CHANNEL,
  WINDOW_WOKE_CHANNEL,
  pageArrivalsOf,
} from '../common/windowMode';
import { WINDOW_HOLD_ASK_CHANNEL } from '../common/windowHold';
import { READING_ZOOM_KEYS_CHANNEL } from '../common/readingZoom';
import type { IRect, TWindowMode } from '../common/windowMode';
import type { TWindowModes } from './windowMode';
import type { TWindowZoom } from './windowZoom';
import listenForZoomChoice from './windowZoomChoice';
import pickCapturePicture from './captureSource';
import { resolveHtmlPath } from './util';
import openExternalIfSafe from './safeExternal';
import contentSecurityPolicy from './contentSecurityPolicy';
import MenuBuilder from './menu';
import { IAuthorizedAutoUpdater } from './signedAutoUpdates';
import { isAppQuitting } from './tray';
import { isWindowPutAway, watchWindowPutAway } from './windowAway';
import {
  createWindowPage,
  registerWindowPage,
  type IWindowPage,
} from './windowPage';
import { sleeperPageUrl } from './sleeperPage';
import type { IWindowUnload } from './windowUnload';
import type { TWindowLeft } from './graphicsRest';
import { createWindowReturn, registerWindowOpening } from './windowReturn';
import { cloakWindow } from './windowCloak';
import { followWindowPage } from './ipc/windowHolds';
import { applyWindowBackdrop, windowFloorColour } from './windowBackdrop';
import { installWindowRecovery } from './crashRecovery';
import isSupersededNavigation from './navigationAbort';
import { macWindowOptions } from './macWindowChrome';
import {
  shutdownDspHost,
  endPageOfDspHost,
  isLibraryPlayingOn,
} from './ipc/dspHost';
import { shutdownNativeInference } from './nativeInference';
import installTaskbarTransport from './taskbarTransport';
import installGroupMediaKeys from './groupMediaKeys';
import onWindowMessage from './ipc/windowMessages';

/** Windows' message to a minimised window that it is asked to open. */
const WM_QUERYOPEN = 0x0013;
/** Chromium's code for a load that another load took the place of: no failure. */
const LOAD_ABORTED = -3;
/** In the page: settled once two frames have been drawn from now on. */
const TWO_FRAMES =
  'new Promise((drawn) => { requestAnimationFrame(() => { requestAnimationFrame(() => { drawn(true); }); }); })';

/**
 * The window has no backdrop material and is not see-through (Ivan,
 * 2026-09-21).
 *
 * It used to carry Windows 11's acrylic — DWM blurring the desktop behind the
 * whole window, out of process — with the shell laying 90% of its own colour
 * over it. What it bought was a tint of the wallpaper in the gutters between
 * the panes; what it cost was a window whose colour changed with whatever was
 * dragged behind it. `windowBackdrop.ts` holds what replaced it: one opaque
 * colour, the shell's own floor, which the renderer states from the running
 * document.
 *
 * The corner is DWM's either way. Windows rounds a frameless window at the
 * system radius, which is about 8px and not adjustable, and keeps doing it
 * through every move, snap and resize; the page draws its own edge inside
 * that (`body::after` in App.scss) rather than trying to own the shape.
 *
 * A Mac's window keeps a title bar, hidden (`macWindowOptions`): that is what
 * gives it AppKit's traffic lights, and AppKit rounds and rims a titled
 * window itself, at whatever radius that release of macOS draws, so the page
 * draws no edge of its own there.
 */

/**
 * Building the window, and everything that has to be true before it opens.
 *
 * Two hundred and eighty lines of main.ts: the BrowserWindow itself, its
 * security posture, the state it is restored into, what it does when it is
 * closed, and the four background jobs that only start once there is something
 * to show. They came out together because they are one sequence — none of it
 * means anything without a window, and all of it has to happen exactly once.
 *
 * The window and the updater are written back through setters rather than
 * returned. Both are module state in main.ts with readers all over it, and an
 * imported binding cannot be assigned to; handing back a value would mean every
 * caller remembering to store it.
 */
export interface IMainWindowDeps {
  isDebug: boolean;
  setMainWindow: (next: BrowserWindow | null) => void;
  setActiveAutoUpdater: (next: IAuthorizedAutoUpdater | undefined) => void;

  /** Where a window with no remembered position should open. */
  firstRunPlacement: () => {
    maximize: boolean;
    width: number;
    height: number;
  };
  loadWindowState: () => {
    width?: number;
    height?: number;
    x?: number;
    y?: number;
    isMaximized?: boolean;
    mode?: TWindowMode;
    player?: IRect;
    isPinned?: boolean;
    zoom?: number;
    zoomRule?: number;
  };
  /**
   * Asks for the geometry to be written, and returns at once: the write is
   * the coalescing writer's (`asyncWriter`), one in flight and the newest
   * waiting, so calling this on every frame of a drag costs a handful of
   * writes and never blocks the main process.
   */
  saveWindowState: () => void;
  /** Tells the renderer whether it is maximised, so its chrome can match. */
  sendWindowState: () => void;
  /**
   * The same, with the full-screen state the window is moving INTO said
   * rather than read: see the two handlers that call it.
   */
  sendFullScreenState: (isFullScreen: boolean) => void;
  /** The app and the player, and the floor each keeps. */
  windowModes: TWindowModes;
  /** What the window is drawn at: its screen's scale and the listener's zoom. */
  windowZoom: TWindowZoom;
  /**
   * Was this launch the app restarting itself to finish an update?
   *
   * If so the window is built and loaded but never shown: an unattended update
   * only ever runs when FluidEQ was already out of the way, and putting a
   * window — plus the What's New dialog on top of it — in front of somebody
   * who minimised the app a minute ago is the interruption the whole
   * unattended path exists to avoid. The tray icon is there, and opening from
   * it works exactly as it does for any hidden window.
   */
  startsHidden: () => boolean;

  /**
   * Who decides whether a window put away lets its page go
   * (`windowUnload.ts`): told when the window is put away and back, and when
   * its page leaves. Without it the page always stays, as it did before.
   */
  windowUnload?: Pick<IWindowUnload, 'pageLeft' | 'putAway' | 'asked'>;
  /** The window's page, to let go and to have again; none once it is closed. */
  setWindowPage?: (page: IWindowPage | undefined) => void;
  /**
   * Told each time the window's page has been let go and its sleeper is
   * drawn, with how the window was left then (`graphicsRest.ts`).
   */
  pageAsleep?: (left: TWindowLeft) => void;

  /** Started only once a window exists — see the note on the interface. */
  syncDatabasesOnStartup: () => Promise<void>;
  setUpAutoUpdates: () => Promise<void>;
  startMemoryProbe: () => void;
  setUpMemoryTraceTrigger: () => void;
}

export const createMainWindowFactory = ({
  firstRunPlacement,
  isDebug,
  loadWindowState,
  saveWindowState,
  sendWindowState,
  sendFullScreenState,
  setActiveAutoUpdater,
  setMainWindow,
  setUpAutoUpdates,
  setUpMemoryTraceTrigger,
  startMemoryProbe,
  startsHidden,
  syncDatabasesOnStartup,
  windowModes,
  windowUnload,
  setWindowPage,
  pageAsleep,
  windowZoom,
}: IMainWindowDeps) => {
  const installExtensions = async () => {
    // Required lazily on purpose, and only in the debug branch that calls this:
    // the installer pulls in a chunk of dependency on import, and a packaged
    // build must never pay for it. main.ts had this switched off for the whole
    // file; one line is enough.
    // eslint-disable-next-line global-require
    const installer = require('electron-devtools-installer');
    const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
    const extensions = ['REACT_DEVELOPER_TOOLS'];

    return installer
      .default(
        extensions.map((name) => installer[name]),
        forceDownload,
      )
      .catch(log.error);
  };

  const createMainWindow = async () => {
    // React DevTools are optional. Keeping them opt-in avoids invoking the
    // installer's legacy session APIs on every development launch.
    if (isDebug && process.env.INSTALL_EXTENSIONS === 'true') {
      await installExtensions();
    }

    const RESOURCES_PATH = app.isPackaged
      ? path.join(process.resourcesPath, 'assets')
      : path.join(__dirname, '../../assets');

    const getAssetPath = (...paths: string[]): string => {
      return path.join(RESOURCES_PATH, ...paths);
    };

    const restored = loadWindowState();
    windowZoom.restore(restored.zoom, restored.zoomRule);
    const isFirstRun = restored.width === undefined;
    const firstRun = firstRunPlacement();
    // Closed as the player, it opens as the player — where it was, pulled
    // back onto a screen if that one has gone, at the amp's one width. With
    // nowhere remembered, or a player remembered as the whole screen, which
    // nobody sized (`isPlayerRect`), it opens at its own size in the middle
    // of the screen, and the record is forgotten.
    const remembered = restored.player;
    const rememberedArea = remembered
      ? screen.getDisplayMatching(remembered).workArea
      : screen.getPrimaryDisplay().workArea;
    const playerRect =
      remembered && isPlayerRect(remembered, rememberedArea)
        ? remembered
        : undefined;
    let player: IRect | undefined;
    if (restored.mode === 'player') {
      player = playerRect
        ? clampInto(
            { ...playerRect, width: playerFirstSize(1).width },
            rememberedArea,
          )
        : centreIn(playerFirstSize(1), rememberedArea);
    }
    // Even a first launch into the amp needs a full app to return to. Its
    // real initial bounds replace this seed when the app window is created.
    const appArea = isUsableRect(restored)
      ? screen.getDisplayMatching(restored).workArea
      : screen.getPrimaryDisplay().workArea;
    const appPlacement = {
      ...centreIn(
        {
          width: restored.width ?? firstRun.width,
          height: restored.height ?? firstRun.height,
        },
        appArea,
      ),
      ...(restored.x !== undefined && restored.y !== undefined
        ? { x: restored.x, y: restored.y }
        : {}),
      isMaximized:
        restored.isMaximized === true || (isFirstRun && firstRun.maximize),
    };
    windowModes.restore({
      mode: player ? 'player' : 'app',
      isPinned: restored.isPinned === true,
      app: appPlacement,
      player: playerRect ?? {},
    });
    // The floor for the mode it opens in. The player's is scaled by the
    // page's zoom, which is not known until the page has loaded — this is the
    // unzoomed one, and `did-finish-load` below sets the real one.
    const floor = player
      ? playerMinimumSize(1)
      : appMinimumSize(
          (isUsableRect(restored)
            ? screen.getDisplayMatching(restored)
            : screen.getPrimaryDisplay()
          ).workArea,
        );
    const position =
      player ??
      (restored.x !== undefined && restored.y !== undefined
        ? { x: restored.x, y: restored.y }
        : undefined);

    const created = new BrowserWindow({
      show: false,
      width: player?.width ?? restored.width ?? firstRun.width,
      minWidth: floor.width,
      height: player?.height ?? restored.height ?? firstRun.height,
      minHeight: floor.height,
      // A saved position if there is one and a screen still covers it —
      // otherwise the middle of the display.
      //
      // Omitting both leaves the placement to Chromium, which offsets each new
      // window down and right from the last one. On a first run that put FluidEQ
      // somewhere off-centre and slightly high for no reason anybody could see,
      // and it is the very first impression the app makes. `center` is ignored
      // when x and y are given, so the two cannot fight.
      ...(position ? { x: position.x, y: position.y } : { center: true }),
      // .ico carries every size Windows asks for — taskbar, alt-tab and the
      // window corner each want a different one, and scaling a single png for
      // all three is what makes it look soft.
      icon: getAssetPath(
        process.platform === 'win32' ? 'icon.ico' : 'icon.png',
      ),
      resizable: true,
      // The player never maximises (`applyLimits`), from its first frame.
      maximizable: !player,
      frame: false,
      // Windows 11 rounds a frameless window itself, at the system radius,
      // and keeps doing it through every move, snap and resize — which is
      // what makes the shape right in every case without the app tracking
      // any of them. Squared while the window fills the screen, as every
      // Windows window is; the page draws its own edge to match
      // (`is-window-filled` in App.scss).
      roundedCorners: true,
      // A Mac's own traffic lights, and a green button that only the full
      // app can use. Nothing anywhere else.
      ...macWindowOptions(process.platform, player !== undefined),
      // The shell's own floor, opaque, from the very first frame: Chromium
      // paints this until the page's first frame arrives and Windows fills
      // the strip a resize opens with it, and both used to be a pane of bare
      // backdrop material — an empty glass window at launch and at every
      // switch between the app and the player. See `windowBackdrop.ts`.
      backgroundColor: windowFloorColour(),
      webPreferences: {
        preload: app.isPackaged
          ? path.join(__dirname, 'preload.js')
          : path.join(__dirname, '../../.erb/dll/preload.js'),
        // Chromium fetches a hunspell dictionary the first time a spellchecked
        // field is focused and then keeps it resident. The only text anyone
        // types here is a preset name, so it buys nothing and costs a download
        // and a couple of megabytes for the life of the process.
        spellcheck: false,
        // What lets the Video tab exist at all. Off by default in Electron, and
        // only half the story: the tag is enabled here, and every attachment it
        // makes is stripped and re-specified in videoBrowser.ts, which is where
        // the player's actual privileges are decided.
        webviewTag: true,
        // The default, stated rather than assumed because it is load-bearing:
        // minimised or fully occluded, Chromium drops timers and animation
        // frames to roughly one a second. The meter, the creature and the whole
        // of euphoria mode are driven by animation frames, so leaving this on is
        // what stops a window nobody is looking at from animating at full rate.
        backgroundThrottling: true,
        // Electron's defaults, stated because the window's safety rests on
        // them: the page has no Node, cannot reach the preload's world, and
        // runs in Chromium's sandbox, whatever a later default becomes.
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // A page's own full screen never moves the window; the window goes
        // full screen only when the app asks for it (`setFullScreen` in
        // `windowMode.ts`). Electron syncs a webview guest's HTML full screen
        // up to its embedder and resizes the window by THIS window's setting,
        // not the guest's (`videoHardening.ts` sets the guest's, which alone
        // did nothing): YouTube's full-screen button took the window full
        // screen by itself, the app's own request then found it full screen
        // already, and taking YouTube's player back out of its full screen
        // took the window out with it — the press was undone as it landed
        // (Ivan, 2026-09-29). The Studio's stage, the one full screen of this
        // document's own, asks for the window as the app's others do.
        disableHtmlFullscreenWindowResize: true,
        // The page's compiled scripts kept from the FIRST launch after an
        // update, and read from the second. Chromium's own rule only marks a
        // script on its first run, keeps its code on the second if that is
        // under three days later, and reads it from the third
        // (`fileCodeCache.ts`): each update opened twice from nothing, and
        // FluidEQ opened once a week never any other way. Measured in Electron
        // 43.9.2 on a generated script of the window's size, by V8's own
        // events: kept on launch 1 and read on launch 2 with this, 2 and 3
        // without. Keeping it takes about 0.2 s of the launch that does so,
        // now the first one rather than the second. The code is checked
        // against the script's text either way, so a changed script is
        // compiled anew and never run from the build before it.
        v8CacheOptions: 'bypassHeatCheck',
      },
    });
    setMainWindow(created);
    windowModes.applyPin(created);
    // The floor follows the window. The app's is its screen's (1024×800, or
    // all of a smaller screen), so it is set again when the window lands on
    // another screen or the screens change; the player's is scaled by the
    // page's zoom, which is known once the page has loaded.
    const keepFloor = () => windowModes.applyLimits(created);
    // Drawn for the screen it stands on (`windowZoom.ts`): as the page is
    // committed, before it paints, and again whenever the window reaches
    // another screen or its own changes size - a monitor unplugged, a remote
    // desktop opened over it.
    const keepScale = () => {
      if (windowZoom.apply(created)) {
        keepFloor();
        sendWindowState();
      }
    };
    created.webContents.on('did-navigate', keepScale);
    created.on('moved', keepScale);
    created.on('resize', keepScale);
    screen.on('display-metrics-changed', keepScale);
    screen.on('display-removed', keepScale);
    // And the height the player holds itself to, which is only ever put
    // right between drags of the window's edge, never during one — and
    // where the player is left standing, so it opens there next time.
    windowModes.followWindow(created);
    saveWindowState();
    created.on('moved', keepFloor);
    created.webContents.on('did-finish-load', keepFloor);
    screen.on('display-metrics-changed', keepFloor);
    screen.on('display-removed', keepFloor);
    created.once('closed', () => {
      screen.off('display-metrics-changed', keepFloor);
      screen.off('display-removed', keepFloor);
      screen.off('display-metrics-changed', keepScale);
      screen.off('display-removed', keepScale);
    });
    // The material, from the first frame: it is what Windows rounds the
    // window's corners around, so a window without it is square from the
    // moment it opens.
    applyWindowBackdrop(created);

    const rendererUrl = resolveHtmlPath('index.html');
    // Opened as the player, the page is told so in its address and draws the
    // player from its first frame: asked over IPC, the answer came after the
    // window was shown, and the full app flashed squeezed into the player's
    // corner first. The page keeps the address in step with every switch
    // after this (`windowModeStore.ts`), so its own reload opens in the mode
    // the window is in; the first load and recovery's build it here.
    const appUrl = () => {
      const address = new URL(rendererUrl);
      if (windowModes.mode() === 'player') {
        address.searchParams.set(WINDOW_MODE_PARAM, 'player');
      }
      return address.toString();
    };
    const recoverWindow = installWindowRecovery(
      created,
      appUrl,
      async () => {
        const stopped = await Promise.allSettled([
          shutdownNativeInference(),
          shutdownDspHost(),
        ]);
        const failure = stopped.find((result) => result.status === 'rejected');
        if (failure?.status === 'rejected') {
          throw failure.reason;
        }
      },
      isDebug,
    );
    // The page, let go while the window is put away with nothing to do and
    // had again when it is wanted (`windowPage.ts`). What it had running in
    // main is ended as recovery ends it before a reload: nothing of it is
    // playing, or the page would not be going.
    /** The press on the X whose picture is being waited for; see `close`. */
    let closing: object | undefined;
    /** When the window was last put away, for who asks how long ago. */
    let putAwayAt = 0;
    const page = createWindowPage({
      contents: created.webContents,
      appUrl,
      // On the theme's own ground, which shows where no picture could be
      // taken and for the instant before one is drawn.
      sleeperUrl: () => sleeperPageUrl(windowFloorColour()),
      endPageWork: () =>
        Promise.allSettled([shutdownNativeInference(), endPageOfDspHost()]),
      isAway: () => isWindowPutAway(created),
      isMinimized: () => created.isMinimized(),
      // Closed to the tray, a window is not in sight at all; minimised, it
      // still counts as shown, and a click on its taskbar button has it back.
      asleep: () =>
        pageAsleep?.(
          created.isVisible()
            ? { how: 'taskbar', awayForMs: Date.now() - putAwayAt }
            : { how: 'tray' },
        ),
      onTold: () => {
        if (windowUnload && isWindowPutAway(created)) {
          created.webContents.send(
            WINDOW_HOLD_ASK_CHANNEL,
            windowUnload.asked(),
          );
        }
      },
      log: (message, error) => {
        if (error === undefined) {
          log.info(message);
        } else {
          log.error(message, error);
        }
      },
    });
    setWindowPage?.(page);
    registerWindowPage(created.webContents, page);
    // The window comes back unseen and is shown whole (`windowReturn.ts`).
    const comingBack = createWindowReturn({
      cloak: (isOn) => cloakWindow(created, 'return', isOn),
      isAway: () => isWindowPutAway(created),
      now: Date.now,
      log: (message) => log.info(message),
    });
    registerWindowOpening(created, comingBack.opening);
    if (typeof created.hookWindowMessage === 'function') {
      // Asked to open: what a minimised window hears before anything of it
      // is shown, from the taskbar's click and from `restore()` alike.
      created.hookWindowMessage(WM_QUERYOPEN, comingBack.opening);
    }
    // What takes the cloak off whatever the page says: its listener doing
    // something, or the page going wrong.
    created.webContents.on('before-input-event', () =>
      comingBack.show('a key pressed'),
    );
    created.on('blur', () => comingBack.show('the window left'));
    created.on('minimize', () => comingBack.show('minimised again'));
    created.webContents.on(
      'did-fail-load',
      (_event, code, _description, _url, isMainFrame) => {
        if (isMainFrame && code !== LOAD_ABORTED) {
          comingBack.failed('its page did not load');
        }
      },
    );
    created.webContents.on('render-process-gone', () =>
      comingBack.failed('its page went'),
    );
    const fromOwnPage =
      (heard: (args: unknown) => void) =>
      (event: { sender: unknown }, args: unknown) => {
        if (!created.isDestroyed() && event.sender === created.webContents) {
          heard(args);
        }
      };
    const stopPageWords = [
      onWindowMessage(
        WINDOW_REST_KEPT_CHANNEL,
        fromOwnPage((args) =>
          page.pictureKept(Array.isArray(args) && args[0] === true),
        ),
      ),
      onWindowMessage(WINDOW_REST_READY_CHANNEL, fromOwnPage(page.restReady)),
      onWindowMessage(
        WINDOW_SETTLED_CHANNEL,
        fromOwnPage((args) =>
          comingBack.settled(
            pageArrivalsOf(Array.isArray(args) ? args[0] : undefined),
          ),
        ),
      ),
      onWindowMessage(WINDOW_REST_SHOWN_CHANNEL, fromOwnPage(page.restShown)),
      onWindowMessage(WINDOW_WOKE_CHANNEL, fromOwnPage(page.pageWoke)),
      // Every time the app has drawn itself, the first and each one after a
      // sleep: the listener below this one is only for the first.
      onWindowMessage(RENDERER_READY_EVENT, fromOwnPage(page.appDrawn)),
    ];
    // What stands in the window, as the window reports it: the keeper
    // listens to the app only while the app's own document is in.
    created.webContents.on(
      'did-start-navigation',
      (_event, url, isInPlace, isMainFrame) => {
        if (isMainFrame && !isInPlace) {
          page.navigating(url);
          comingBack.left();
        }
      },
    );
    created.webContents.on('did-navigate', (_event, url) => {
      page.navigated(url);
    });
    created.once('closed', () => {
      stopPageWords.forEach((stop) => stop());
      setWindowPage?.(undefined);
    });
    if (windowUnload) {
      followWindowPage(
        created,
        created.webContents,
        () => (created.isDestroyed() ? null : created),
        windowUnload,
      );
    }
    const appSession = created.webContents.session;

    // Permission requests from FluidEQ's own renderer are deliberate UI
    // actions. In particular, Karaoke's mic switch must be able to complete the
    // getUserMedia handshake instead of depending on Electron's implicit
    // permission default. Remote Media pages use a different, locked-down
    // session in videoBrowser.ts, so this grant cannot leak into web content.
    // `created?.webContents` throws once the window has been destroyed —
    // Electron's accessors on a dead BrowserWindow raise "Object has been
    // destroyed" rather than returning undefined. The session outlives the
    // window, so these handlers keep firing during teardown and on a dev
    // reload, and an uncaught throw here takes the whole main process with it.
    const isOwnMainFrame = (
      contents: Electron.WebContents | null,
      details: { isMainFrame: boolean },
    ) => {
      if (!created || created.isDestroyed()) {
        return false;
      }
      return contents === created.webContents && details.isMainFrame;
    };
    appSession.setPermissionRequestHandler(
      (contents, _permission, callback, details) => {
        callback(isOwnMainFrame(contents, details));
      },
    );
    appSession.setPermissionCheckHandler(
      (contents, _permission, _origin, details) =>
        isOwnMainFrame(contents, details),
    );

    // The policy itself, and the reasoning behind every directive in it,
    // are in ./contentSecurityPolicy — where they can be tested.
    const policy = contentSecurityPolicy(isDebug);

    appSession.webRequest.onHeadersReceived((details, callback) => {
      // Every document loaded in this SESSION, which is the default one — not
      // only this window's. The webview's session is separate, so a policy
      // applied here cannot reach a video site, and must not, since those
      // pages are not ours to constrain. For the same reason any other window
      // of ours that carries a policy of its own needs a session of its own:
      // two policies both have to allow a thing, and this one refuses inline
      // script. The game card got its words from an inline script and was
      // drawn blank until it was given one (`gameToast.ts`).
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [policy],
        },
      });
    });

    // Keep the app session's normal Electron media handling. Chromium reports
    // the analyser's display-loopback handshake as a mixed media request even
    // though FluidEQ immediately discards its required video track. Applying an
    // audio-only policy to this session therefore disables the live spectrum.
    // Remote Media pages remain isolated in VIDEO_BROWSER_PARTITION, whose
    // permission and display-capture handlers are default-deny (videoBrowser.ts).
    appSession.setDisplayMediaRequestHandler((request, callback) => {
      if (
        !created ||
        request.frame !== created.webContents.mainFrame ||
        !request.audioRequested
      ) {
        callback({});
        return;
      }

      const page = request.frame;
      const provideLoopbackSource = async () =>
        callback({
          video: await pickCapturePicture(created, page),
          audio: 'loopback',
        });
      provideLoopbackSource();
    });

    // Nothing to do on a first run any more. This used to force the graph-view
    // height when there was no saved size, which is what pushed the window off
    // the bottom of the screen; the first-run size is now nine tenths of the work
    // area, which has room for the graph without being told. A saved size is a
    // decision the user made and was never overridden here. Toggling the graph
    // in-session still resizes.

    let askedForPageAt = 0;
    let hasRevealedMainWindow = false;
    let stopWaitingForPaint: (() => void) | undefined;
    /** The page has said that the app is on its way, and that it is whole. */
    let isAppComing = false;
    let isAppWhole = false;
    /**
     * Shows the window with an app in it that is whole. UNDER THE CLOAK FOR
     * ITS FIRST TWO FRAMES: maximised, the page has yet to lay itself out at
     * that size, and until it had, what stood in the window was its bare
     * ground. The cloak comes off however the frames end, and with the page
     * gone at once.
     */
    const showWhole = (show: () => void) => {
      if (created.isVisible() || !cloakWindow(created, 'launch', true)) {
        // In sight already, opened from the tray before it was whole; or a
        // system with no such cloak.
        show();
        return;
      }
      const seen = () => {
        if (!created.isDestroyed()) {
          created.webContents.off('render-process-gone', seen);
          cloakWindow(created, 'launch', false);
        }
      };
      created.webContents.once('render-process-gone', seen);
      show();
      created.webContents.executeJavaScript(TWO_FRAMES).then(seen, seen);
    };
    const revealMainWindow = () => {
      if (!created || created.isDestroyed() || hasRevealedMainWindow) {
        return;
      }
      hasRevealedMainWindow = true;
      stopWaitingForPaint?.();
      // Shown or left in the tray, its launch is settled from here: the page
      // hears each time it is put away and each time it is back.
      const settle = () =>
        watchWindowPutAway(created, (isPutAway) => {
          if (!created.isDestroyed()) {
            created.webContents.send(WINDOW_PUT_AWAY_CHANNEL, isPutAway);
          }
          // Back in sight, its page is woken before anything else hears of
          // it, and the picture it stood behind is done with.
          if (isPutAway) {
            putAwayAt = Date.now();
          } else {
            page.seen();
          }
          windowUnload?.putAway(isPutAway);
        });

      if (startsHidden()) {
        // Nothing at all: no show, no minimize. A minimized window would still
        // put an entry on the taskbar and flash it, which is the same
        // interruption in a smaller font.
        //
        // The maximise cannot happen here — `maximize()` shows the window, so
        // doing it now would defeat the whole point — and it cannot be
        // skipped either: a window that was never on screen answers
        // `isMaximized()` false, and saveWindowState writes that answer down.
        // Somebody who keeps FluidEQ maximised would be un-maximised by every
        // update, permanently. So it waits for the tray to open the window and
        // happens then, one frame late and visible as a snap, which is the
        // cost of not flashing a window at somebody who put it away.
        if (appPlacement.isMaximized && !player) {
          created.once('show', () => created.maximize());
        }
        settle();
        return;
      }

      if (process.env.START_MINIMIZED) {
        created.minimize();
      } else {
        // Maximize before showing, so the window does not appear at its restored
        // size and then visibly snap outward. A first run on a screen below 2K
        // takes the same path, for the same reason.
        // Never the player: `isMaximized` is the app's, kept for going back.
        const show = () => {
          if (!player && appPlacement.isMaximized) {
            created.maximize();
          }
          created.show();
        };
        if (isAppWhole) {
          showWhole(show);
        } else {
          show();
        }
      }
      settle();
      // No developer tools at launch, in development either. They opened
      // docked here on every start, and docked they set the page's width
      // themselves rather than the window (`devTools.ts`): a restart into the
      // amp drew it for a window four times its width (Ivan, 2026-10-25).
      // The menu and Inspect element open them in a window of their own.
    };

    /**
     * WHEN THE WINDOW APPEARS IS SAID BY THE PAGE, NEVER BY A CLOCK.
     *
     * `ready-to-show` is not the moment: it fires on Chromium's first frame,
     * which for a React app is an empty <div id="root">. Nor is the page's
     * word that it has painted (RENDERER_READY_EVENT), two frames after
     * React's first commit: the sound's state, the theme's pictures and the
     * scene arrive after it, one after another in front of whoever opened the
     * app. The first of these is:
     *
     *  - the page saying it is whole (WINDOW_SETTLED_CHANNEL,
     *    `renderer/shell/appSettled.ts`), as when the window comes back;
     *  - the page finishing its load — `await firstLoad` below, which is
     *    `did-finish-load` — WITHOUT HAVING SAID THAT THE APP IS COMING. A
     *    bundle that threw before it could draw anything still finishes
     *    loading, so this is what shows a crashed bundle's window, with
     *    whatever it managed to put up. It used to show every page, and a page
     *    finishes loading before the app has drawn a thing: a black window,
     *    for longest on the first start after an install, when Windows reads
     *    every new file through ("sale como una ventana en negro ... y luego
     *    se repinta", Ivan, 2026-12-27);
     *  - the page failing: its load refused (`did-fail-load`), its process
     *    gone (`render-process-gone`), its preload thrown (`preload-error`),
     *    or the window no longer answering (`unresponsive`). Recovery
     *    (`crashRecovery.ts`) takes each of those from here, and what it puts
     *    on screen — the reload, the crash page, its dialog — has a window to
     *    be seen in.
     *
     * This used to be a 1.5 s grace after `ready-to-show`, a guess at how long
     * a first paint takes that only ever decided anything when the load had
     * neither finished nor failed by then. What it covered that none of the
     * above does is a page hung in its own script before its load finished;
     * that window stays hidden, where it used to appear frozen, and the tray
     * still opens it, as a second start of FluidEQ does (`onlyCopy.ts`).
     *
     * A window that starts in the tray is not shown at all, and its launch is
     * settled as soon as the page has painted: nobody is waiting to see it,
     * and main waits on that to let the page go.
     */
    const fromThisPage =
      (heard: () => void) => (event: { sender: unknown }) => {
        if (!created.isDestroyed() && event.sender === created.webContents) {
          heard();
        }
      };
    const stopComing = onWindowMessage(
      WINDOW_COMING_CHANNEL,
      fromThisPage(() => {
        isAppComing = true;
      }),
    );
    const stopWhole = onWindowMessage(
      WINDOW_SETTLED_CHANNEL,
      fromThisPage(() => {
        isAppWhole = true;
        revealMainWindow();
      }),
    );
    let isPaintLogged = false;
    const stopReadyMessages = onWindowMessage(
      RENDERER_READY_EVENT,
      (event, args: unknown) => {
        if (created.isDestroyed() || event.sender !== created.webContents) {
          return;
        }
        const [stages] = Array.isArray(args) ? (args as unknown[]) : [];
        if (isPageStages(stages) && !isPaintLogged) {
          isPaintLogged = true;
          log.info(launchLine(performance.timeOrigin, askedForPageAt, stages));
        }
        if (startsHidden()) {
          revealMainWindow();
        }
      },
    );
    const revealOnFailedLoad = (
      _event: Electron.Event,
      _code: number,
      _description: string,
      _url: string,
      isMainFrame: boolean,
    ) => {
      if (isMainFrame) {
        revealMainWindow();
      }
    };
    created.webContents.on('did-fail-load', revealOnFailedLoad);
    created.webContents.on('render-process-gone', revealMainWindow);
    created.webContents.on('preload-error', revealMainWindow);
    created.on('unresponsive', revealMainWindow);
    const stopLaunchWords = () => {
      stopReadyMessages();
      stopComing();
      stopWhole();
    };
    stopWaitingForPaint = () => {
      stopLaunchWords();
      if (!created.isDestroyed()) {
        created.webContents.off('did-fail-load', revealOnFailedLoad);
        created.webContents.off('render-process-gone', revealMainWindow);
        created.webContents.off('preload-error', revealMainWindow);
        created.off('unresponsive', revealMainWindow);
      }
    };
    created.once('closed', stopLaunchWords);
    created.on('maximize', sendWindowState);
    created.on('unmaximize', sendWindowState);
    // When a drag of the window's edge begins and when it has ended, once
    // each: Windows says the first at every step of it. After `followWindow`,
    // which is who knows.
    let wasBeingSized = false;
    const saySizing = () => {
      const isBeingSized = windowModes.isBeingSized();
      if (isBeingSized !== wasBeingSized) {
        wasBeingSized = isBeingSized;
        sendWindowState();
      }
    };
    created.on('will-resize', saySizing);
    created.on('resized', saySizing);
    // The material comes off in full screen and goes back on the way out (see
    // `windowBackdrop.ts`), and the page squares its own edge off and rounds
    // it again with it.
    //
    // Both SAID, never read. Windows has no native full-screen state, and in
    // these two events the window still reports the state it is leaving —
    // which is why the backdrop is handed its answer too. Read, every entry
    // told the page "not full screen": the player's full-screen picture kept
    // the floating window's lit rim round it (Ivan, 2026-09-24: "it adds
    // crappy container border"), and a full screen left by any route but the
    // page's own reached it as one being entered.
    created.on('enter-full-screen', () => {
      applyWindowBackdrop(created, true);
      sendFullScreenState(true);
    });
    created.on('leave-full-screen', () => {
      applyWindowBackdrop(created, false);
      sendFullScreenState(false);
    });
    // Every frame of a drag asks for a write, and the writer coalesces them:
    // one write in flight, the newest waiting behind it, identical contents
    // skipped. It used to wait for 400 ms of quiet instead, a guess at when
    // the drag had ended that lost the last position to any close or crash
    // inside that window.
    created.on('resize', saveWindowState);
    created.on('move', saveWindowState);
    created.on('maximize', saveWindowState);
    created.on('unmaximize', saveWindowState);

    created.on('close', (event) => {
      // The final write, before the window goes. On a real quit the writer
      // has already been flushed by `before-quit`, which asked for this same
      // state first, so this finds it written and changes nothing.
      //
      // Runs on both paths on purpose. Hiding into the tray is where the
      // window stops being looked at, so it is exactly as good a moment to
      // write down its size and position as a real close is — and if the
      // process is later ended without another close, this is the only chance
      // there was.
      saveWindowState();

      // THE CLOSE BUTTON HIDES; IT DOES NOT QUIT. See tray.ts for why, and for
      // what sets the flag — every genuine quit arms it first, so this cancels
      // only the ones that came from somebody pressing the X.
      if (!isAppQuitting()) {
        event.preventDefault();
        // HIDDEN ONCE ITS PICTURE IS IN HAND (`windowPage.ts`, `aboutToHide`):
        // some 20 ms of a window still in sight, where asking and hiding in
        // one turn could leave the picture never answered. A SECOND PRESS
        // HIDES IT AT ONCE: nothing that is waited for may ever stand between
        // somebody and closing their window.
        if (closing) {
          closing = undefined;
          created.hide();
          return;
        }
        const press = {};
        closing = press;
        const hide = () => {
          // Not a window hidden already by that second press, and shown
          // again since.
          if (closing === press && !created.isDestroyed()) {
            closing = undefined;
            created.hide();
          }
        };
        page.aboutToHide().then(hide, hide);
      }
    });

    created.on('closed', () => {
      setMainWindow(null);
    });

    created.webContents.on('did-finish-load', sendWindowState);
    // Recovery can replace the first load while it is still pending. Install
    // the navigation policy before either document gets a chance to open links.
    created.webContents.setWindowOpenHandler((edata) => {
      openExternalIfSafe(edata.url);
      return { action: 'deny' };
    });
    // The window never becomes anything but the app. It carries the preload's
    // bridge — files, the audio engine, the account — and a link followed in
    // place, from anything the window shows, would have handed all of that to
    // whatever page it led to. A link out opens in the browser instead; the
    // app's own document reloading itself is the only move allowed.
    const ownDocument = (url: string) => {
      try {
        const next = new URL(url);
        const own = new URL(rendererUrl);
        return (
          next.protocol === own.protocol &&
          next.host === own.host &&
          next.pathname === own.pathname
        );
      } catch {
        return false;
      }
    };
    const stayInApp = (event: Electron.Event, url: string) => {
      if (!ownDocument(url)) {
        event.preventDefault();
        openExternalIfSafe(url);
      }
    };
    created.webContents.on('will-navigate', stayInApp);
    created.webContents.on('will-redirect', stayInApp);
    // Loaded at once, in development too. `pnpm dev` starts this process only
    // once the dev server is listening (`onListening` in
    // webpack.config.renderer.dev.ts), and webpack-dev-middleware holds the
    // request until the bundle is built — so there is nothing to wait for
    // here. This used to poll the server every 100 ms for up to two minutes.
    askedForPageAt = Date.now();
    const firstLoad = created.loadURL(appUrl()).catch((error) => {
      // Replaced by a newer navigation, which loads the page itself.
      if (isSupersededNavigation(error)) {
        log.info('Initial window load replaced by a newer navigation');
        return undefined;
      }
      log.error('Initial window load failed; handing it to recovery', error);
      return recoverWindow();
    });
    // The taskbar's buttons. Cheap now — the native part (koffi, and the two
    // system DLLs that ask whether the process is elevated) waits for the
    // window's first show (`taskbarTransport.ts`). In the same turn as the
    // load, so its IPC handler is registered before the page can have run a
    // line of script to send to.
    installTaskbarTransport(created, RESOURCES_PATH, isLibraryPlayingOn);
    installGroupMediaKeys(created);
    await firstLoad;
    if (created.isDestroyed() || isAppQuitting()) {
      return;
    }

    // The page has finished loading (`did-finish-load`, which is what
    // `loadURL` resolves on) — or recovery has finished with it. Shown now if
    // no app is on its way in it; see "when the window appears" above.
    if (!isAppComing) {
      revealMainWindow();
    }

    // Keep both public measurement databases current without blocking the first
    // paint. The renderer receives an event when the background sync finishes
    // and refreshes whichever source is currently selected.
    syncDatabasesOnStartup().catch((error) => {
      log.warn('Database startup synchronization failed', error);
    });

    // Zoom moves the player's floor, and it moves the radius the page draws
    // the window's edge at — everything in the page is measured in the zoom's
    // pixels and Windows clips the corner in the system's.
    const afterZoom = () => {
      keepFloor();
      sendWindowState();
      saveWindowState();
    };
    const menuBuilder = new MenuBuilder(created, windowZoom, afterZoom);
    menuBuilder.buildMenu();
    // The main menu's Look column chooses one of the sizes the keys move
    // between (`windowZoomChoice.ts`).
    created.once('closed', listenForZoomChoice(created, windowZoom, afterZoom));
    // The Forum says when it has the keyboard, and only this window's own
    // page is listened to: nothing else may take the window's zoom keys.
    const stopReadingKeys = onWindowMessage(
      READING_ZOOM_KEYS_CHANNEL,
      (event, args: unknown) => {
        if (event.sender === created.webContents) {
          menuBuilder.setReadingHasKeys(
            Array.isArray(args) && args[0] === true,
          );
        }
      },
    );
    created.once('closed', stopReadingKeys);

    setUpAutoUpdates().catch((error) => {
      // A setup failure is still a disabled updater. Never recover by loading it
      // without the signature and feed checks that just failed.
      setActiveAutoUpdater(undefined);
      log.warn('Updates disabled: updater setup failed closed.', error);
    });
    startMemoryProbe();
    setUpMemoryTraceTrigger();
  };

  return createMainWindow;
};
