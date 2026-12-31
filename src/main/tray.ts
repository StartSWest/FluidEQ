/*
<FluidEQ: System-wide parametric audio equalizer interface>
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

import fs from 'fs';
import path from 'path';
import { app, BrowserWindow, Menu, nativeImage, Tray } from 'electron';
import log from 'electron-log';
import { PRODUCT_NAME } from '../common/branding';
import { DEFAULT_LOCALE, LocaleCode, translate } from '../common/i18n';
import type { ITaskbarIconImage } from '../common/taskbarIcon';
import type { TWindowMode } from '../common/windowMode';
import { linuxTrayShown, linuxTrayTemplate } from './linux/linuxTrayMenu';
import type { TSwitchWindow } from './windowSwitch';
import {
  createTrayMenu,
  onTrayMenuSaid,
  runTrayMenuAct,
  trayMenuNow,
  type ITrayMenu,
  type ITrayMenuDeps,
} from './trayMenu';
import { aboutToOpen } from './windowReturn';

/**
 * The notification-area icon, and the window closing into it.
 *
 * WHY THE WINDOW OUTLIVES ITS CLOSE BUTTON. FluidEQ writes an equaliser chain
 * that Equalizer APO reads, and it keeps working with no window on screen —
 * but the app is also the only thing that can change it back, watch the config
 * for outside edits, or keep a Karaoke session alive. Quitting on the close
 * button meant the ordinary way to get the window out of the way was also the
 * way to shut down everything behind it, and there was no cheaper gesture.
 *
 * So the close button hides, and this is where the app goes when it does.
 * Quitting is still one click away — the tray menu has it — and it is now a
 * deliberate one rather than the thing that happens by default.
 */

/**
 * Held at module scope because the tray dies with its last reference.
 *
 * `new Tray()` returns an object whose icon disappears from the notification
 * area the moment it is collected, and a local inside a setup function is
 * collectable as soon as that function returns. This is the documented shape
 * of the bug and it presents as "the tray icon vanishes after a while", which
 * looks like a Windows problem and is not.
 */
let tray: Tray | null = null;

/**
 * Whether a quit is genuinely under way.
 *
 * The window's `close` handler cannot tell on its own why it is being closed:
 * the close button, the tray's Quit item, `app.quit()` from the disclaimer
 * gate and a Windows shutdown all arrive as the same event. Without this flag
 * the handler cancels every one of them and the app cannot be quit at all —
 * including by the installer, which is how an update ends up failing to
 * replace a file that is still open.
 */
let isQuitting = false;

/** The language the renderer is showing, for the tray's menu. */
let locale: LocaleCode = DEFAULT_LOCALE;

/**
 * Whether the tray should advertise that an update is waiting.
 *
 * Held here rather than passed on every rebuild, because the state only ever
 * changes when the updater says so — nativeUpdatePrompt flips this on 'ready'
 * and back off on a failure or the start of a new cycle. Callers that rebuild
 * the menu for other reasons (a language change) get the current state without
 * having to know what the updater is doing.
 */
let isUpdateReady = false;

/**
 * The two update actions the tray offers, captured once at setup.
 *
 * Held at module scope rather than passed on every menu rebuild, because a
 * language change and a "check now" click both rebuild the menu and neither
 * of the callers has any business knowing about updates. Without this, a
 * `setTrayLocale` from the language picker would rebuild the template with
 * no callbacks and quietly drop the update items — the tray would fall back
 * to Open/Quit only, exactly the failure mode this whole feature is meant to
 * prevent.
 */
let updateActions: {
  onInstallUpdate?: () => void;
  onCheckForUpdates?: () => void;
  onRecoverWindow?: () => void;
} = {};

/**
 * Whether this build can actually update itself.
 *
 * FALSE UNTIL PROVEN, and that is the whole point. The updater is built
 * asynchronously behind an Authenticode check, and it stays unbuilt for a
 * development build, an unsigned fork, or a signed one whose publisher or
 * feed does not verify. Having a callback wired in says nothing about any of
 * that — main.ts always passes one — so the presence of the function is not
 * evidence the menu item can do anything.
 *
 * Without this the tray offered "Check for updates" in every one of those
 * cases and the click reached a `return` and a log line. That is the failure
 * this project names outright: a click that visibly does nothing.
 */
let areUpdatesEnabled = false;

/**
 * The two icons the notification area swaps between, resolved at setup.
 *
 * Null until the tray is built, and `update` falls back to the plain mark
 * when the badged asset is not on disk — see the note where it is assigned.
 */
let trayIcons: { plain: string; update: string } | null = null;

/** What a Windows menu asks for at 100%; the 2x representation covers 200%. */
const MENU_ICON_PX = 16;

/**
 * The same two marks again, sized for the menu itself.
 *
 * NativeImages rather than paths, because a menu icon has to carry both
 * scalings: Windows asks for these in device pixels, and a lone 16px bitmap
 * on the 150% display most laptops run gets scaled up by the shell into the
 * same resampled smudge the multi-resolution .ico exists to avoid. Null when
 * the assets cannot be read — see `loadMenuIcon`.
 */
let menuIcons: {
  plain: Electron.NativeImage;
  update: Electron.NativeImage;
} | null = null;

/**
 * A menu-sized mark from `base`, with `retina` as its 2x representation.
 *
 * Null rather than an empty image when the asset is unreadable: Electron
 * accepts an empty NativeImage on a menu item without complaint, and it
 * reserves the icon gutter and paints nothing into it — an item that looks
 * like its icon failed to load rather than one that never had one.
 */
const loadMenuIcon = (
  base: string,
  retina: string,
): Electron.NativeImage | null => {
  const source = nativeImage.createFromPath(base);
  if (source.isEmpty()) {
    return null;
  }
  const icon = source.resize({
    width: MENU_ICON_PX,
    height: MENU_ICON_PX,
    quality: 'best',
  });
  const large = nativeImage.createFromPath(retina);
  if (!large.isEmpty()) {
    icon.addRepresentation({
      scaleFactor: 2,
      buffer: large
        .resize({
          width: MENU_ICON_PX * 2,
          height: MENU_ICON_PX * 2,
          quality: 'best',
        })
        .toPNG(),
    });
  }
  return icon;
};

/**
 * Put the right mark in the notification area for the current state.
 *
 * THE ONLY PART OF THIS THE USER SEES WITHOUT DOING ANYTHING. The tooltip
 * needs a hover and the menu item needs a right-click, so before this the
 * whole "an update is waiting" state was invisible to somebody glancing at
 * their taskbar — and the toast that announced it is gone within seconds.
 */
const applyTrayIcon = () => {
  if (!tray || tray.isDestroyed() || !trayIcons) {
    return;
  }
  tray.setImage(
    isUpdateReady ? trayIcons.update : (tintedIcon ?? trayIcons.plain),
  );
};

/**
 * The taskbar button's icon drawn in the window's colours, the same .ico
 * (`taskbarIcon.ts`), while "Tint app icon" is on; undefined for the
 * installed one (Ivan, 2026-10-26: "also I am not seeing the systray tints").
 * The update badge still wins: that mark is the only sign in the tray that
 * an update is waiting, and it exists as the installed icon alone.
 */
let tintedIcon: string | undefined;

/**
 * The same drawing for the menu the tray opens, whose "Open FluidEQ" item
 * kept the installed mark while the tray above it wore the drawn one (Ivan,
 * 2026-10-26: "in the systry the icon is now tinet but not inside th emenu
 * that opens"). Null while the switch is off.
 */
let tintedMenuIcon: Electron.NativeImage | null = null;

/** What the head of FluidEQ's own menu asks for: its mark at 36px, twice over. */
const HEAD_MARK_PX = 64;

/**
 * The mark at the head of FluidEQ's own menu, as a picture address: the
 * installed one, and the one drawn in the window's colours while "Tint app
 * icon" is on. Its own drawing at 64px, not the 16px menu icon: that one
 * stretched to the head's size was a smudge in a box (Ivan, 2026-12-13,
 * of the first real menu: "fix the icon on the tray menu WTF is that").
 */
let headMark: string | undefined;
let tintedHeadMark: string | undefined;

const headMarkFromDrawings = (
  drawings: readonly ITaskbarIconImage[],
): string | undefined => {
  const drawing = drawings.find(({ size }) => size === HEAD_MARK_PX);
  return drawing
    ? nativeImage
        .createFromBitmap(nativeBitmap(drawing), {
          width: drawing.size,
          height: drawing.size,
        })
        .toDataURL()
    : undefined;
};

/** What `setUpTray` was handed, so a change of icon can rebuild the menu. */
let menuWindow: (() => BrowserWindow | null) | null = null;

/**
 * The menu FluidEQ draws itself (`trayMenu.ts`), where there is one: on
 * Windows, in a build that was handed what it needs. Null everywhere else,
 * and there the tray keeps the menu Windows draws.
 */
let drawnMenu: ITrayMenu | null = null;

/**
 * The same rows in the menu the system draws, where the system draws every
 * tray menu itself: Linux (`linux/linuxTrayMenu.ts` says why). Null
 * everywhere else, and in a build that was not handed what the rows need.
 */
let systemRows: {
  source: TMenuSource;
  /** What the menu last handed over reads as, to hand it over once. */
  shown: string | undefined;
  stop: () => void;
} | null = null;

/** The display scales a menu icon carries a drawing for, by its size. */
const MENU_ICON_SCALES = [1, 1.25, 1.5, 2] as const;

/**
 * One drawing as Chromium holds a bitmap: BGRA with each colour already
 * multiplied by its alpha, which is what `createFromBitmap` reads. The
 * drawings are straight RGBA (`ITaskbarIconImage`); read as they are, red and
 * blue would trade places and every soft edge would carry a light fringe.
 */
const nativeBitmap = ({ rgba }: ITaskbarIconImage): Buffer => {
  const out = Buffer.alloc(rgba.length);
  for (let at = 0; at < rgba.length; at += 4) {
    const alpha = rgba[at + 3];
    out[at] = Math.round((rgba[at + 2] * alpha) / 255);
    out[at + 1] = Math.round((rgba[at + 1] * alpha) / 255);
    out[at + 2] = Math.round((rgba[at] * alpha) / 255);
    out[at + 3] = alpha;
  }
  return out;
};

/**
 * The menu's icon from the drawings themselves, one per display scale the
 * menu is drawn at, exactly as the .ico holds them: never one bitmap the
 * shell resamples, the smudge `loadMenuIcon` exists to avoid. Null without
 * the 16px drawing the menu asks for at 100%.
 */
export const menuIconFromDrawings = (
  drawings: readonly ITaskbarIconImage[],
): Electron.NativeImage | null => {
  const drawingAt = (scale: number) =>
    drawings.find(({ size }) => size === MENU_ICON_PX * scale);
  const base = drawingAt(1);
  if (!base) {
    return null;
  }
  const icon = nativeImage.createFromBitmap(nativeBitmap(base), {
    width: base.size,
    height: base.size,
  });
  MENU_ICON_SCALES.slice(1).forEach((scaleFactor) => {
    const drawing = drawingAt(scaleFactor);
    if (drawing) {
      icon.addRepresentation({
        scaleFactor,
        buffer: nativeImage
          .createFromBitmap(nativeBitmap(drawing), {
            width: drawing.size,
            height: drawing.size,
          })
          .toPNG(),
      });
    }
  });
  return icon;
};

export interface ITrayTintedIcon {
  /** The drawn .ico, every size, for the notification area. */
  file: string;
  /** The drawings in it, for the menu's icon. */
  drawings: readonly ITaskbarIconImage[];
}

export const setTrayTintedIcon = (icon: ITrayTintedIcon | undefined) => {
  tintedIcon = icon?.file;
  tintedMenuIcon = icon ? menuIconFromDrawings(icon.drawings) : null;
  tintedHeadMark = icon ? headMarkFromDrawings(icon.drawings) : undefined;
  applyTrayIcon();
  // The menu is built once and handed to the tray, so it follows a colour
  // change only by being built again, as the image above does by being set.
  if (tray && !tray.isDestroyed() && menuWindow) {
    applyMenu(menuWindow);
  }
};

/** Read by the window's `close` handler; see the note on the flag. */
export const isAppQuitting = () => isQuitting;

/**
 * What language main-process UI (tray, native notifications) should use.
 *
 * The renderer owns this — see the note on `setTrayLocale`. Other main-side
 * surfaces read it at the moment they render, so a language change taking
 * effect between one call and the next never leaves a mixed screen.
 */
export const getTrayLocale = (): LocaleCode => locale;

const localeListeners = new Set<(next: LocaleCode) => void>();

/**
 * Told whenever the window's language changes, once its dictionary is loaded
 * here: for main-side surfaces that show text after they are drawn — the
 * desktop backgrounds' view reset.
 */
export const onTrayLocale = (
  listener: (next: LocaleCode) => void,
): (() => void) => {
  localeListeners.add(listener);
  return () => {
    localeListeners.delete(listener);
  };
};

/**
 * Arm a real quit.
 *
 * Every path that means to end the process calls this before asking for it,
 * and `before-quit` calls it as the backstop for the ones that come from
 * outside the app — the installer, a session logout, Task Manager's End Task.
 */
export const beginQuit = () => {
  isQuitting = true;
};

export interface ITrayDeps {
  getMainWindow: () => BrowserWindow | null;
  /**
   * Run the "install the downloaded update and restart" path.
   *
   * Optional so a build with no updater (development, unsigned dev branch)
   * can still have a tray with only Open and Quit. When present, and only
   * when `isUpdateReady` is on, a prominent item at the top of the menu calls
   * this. The install path itself lives in signedAutoUpdates' controller —
   * this is only a wire.
   */
  onInstallUpdate?: () => void;
  /**
   * Run an update check outside the periodic schedule.
   *
   * Optional for the same reason as onInstallUpdate. Rejections are the
   * caller's to log — the menu click has no UI to report back to.
   */
  onCheckForUpdates?: () => void;
  /**
   * Put the window back where it can be used: the full app, in the middle of
   * the screen it is nearest.
   *
   * The tray is the only surface that survives a window nobody can reach — a
   * player dragged off the side of the screen, one left on a display that has
   * since been unplugged, or one whose own controls cannot be got at. Optional
   * so a build without the window modes still gets a tray with Open and Quit
   * (Ivan, 2026-09-22).
   */
  onRecoverWindow?: () => void;
  /**
   * What the menu FluidEQ draws itself needs beyond the above
   * (`trayMenu.ts`): which of the two the window is, the switch between
   * them, and the version it shows. Given on Windows; without it, and on
   * the other systems, the tray keeps the menu the system draws.
   */
  drawnMenu?: {
    /** The menu's power switch, pressed (`powerSwitch.ts`). */
    power: () => void;
    mode: () => TWindowMode;
    /** The window forward, by the way given, as the mode given. */
    switchTo: TSwitchWindow;
    version: string;
  };
}

const revealWindow = (getMainWindow: () => BrowserWindow | null) => {
  const mainWindow = getMainWindow();
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }
  // Three different ways of being out of sight, and each needs its own call.
  // A window hidden into the tray is not minimised, and a window minimised
  // before it was hidden stays minimised through `show()` unless it is
  // restored first — which is the case that reads as the tray icon doing
  // nothing at all.
  // Unseen until it is whole, where its page was let go (`windowReturn.ts`).
  aboutToOpen(mainWindow);
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
};

/**
 * Bring the window back, from anywhere in the main process.
 *
 * The tray's own click handlers use the local `revealWindow`; this is the
 * same act exposed for the update notifications, whose whole premise is that
 * there may be no window on screen to talk to.
 */
export const revealMainWindow = (getMainWindow: () => BrowserWindow | null) => {
  revealWindow(getMainWindow);
};

const buildMenu = (getMainWindow: () => BrowserWindow | null) => {
  if (systemRows) {
    const { source } = systemRows;
    const model = trayMenuNow(source);
    systemRows.shown = linuxTrayShown(model);
    return Menu.buildFromTemplate(
      linuxTrayTemplate(model, (act) => runTrayMenuAct(source, act), {
        open: tintedMenuIcon ?? menuIcons?.plain,
        install: menuIcons?.update,
      }),
    );
  }
  const { onInstallUpdate, onCheckForUpdates, onRecoverWindow } = updateActions;
  const template: Electron.MenuItemConstructorOptions[] = [];

  // AT THE TOP WHEN THERE IS AN UPDATE TO INSTALL. Position carries the
  // emphasis: Electron's menu template has no weight or colour for a default
  // item on Windows, so first-with-a-separator-under-it is what makes it read
  // as the thing to press, and the mark beside it is the badged one the
  // notification area is already showing. The whole point of raising the tray
  // badge is to draw the eye here, and burying the action underneath Open
  // would waste the notification that got the user to this menu.
  if (areUpdatesEnabled && isUpdateReady && onInstallUpdate) {
    template.push({
      label: translate(locale, 'app.tray.installUpdate'),
      icon: menuIcons?.update,
      click: () => onInstallUpdate(),
    });
    template.push({ type: 'separator' });
  }

  // The only two items that stand for the app itself get its mark. Quit and
  // "check for updates" are left bare on purpose: there is no drawn glyph for
  // either in this project, and a made-up one would be the first piece of
  // iconography in the app that nothing else uses.
  template.push({
    label: translate(locale, 'app.tray.open', { product: PRODUCT_NAME }),
    // The tray's own mark, drawn or installed, so the menu matches the icon
    // it opened from.
    icon: tintedMenuIcon ?? menuIcons?.plain,
    click: () => revealWindow(getMainWindow),
  });

  // THE WAY BACK FROM A WINDOW NOBODY CAN REACH. Open brings the window
  // forward as it is, which is no help when "as it is" is a player three
  // quarters of the way off the side of the screen, one left on a display
  // that has since been unplugged, or one whose own controls cannot be got
  // at. This is the full app, in the middle of the screen, and it is in the
  // tray because the tray is the only surface left when the window is the
  // problem (Ivan, 2026-09-22).
  if (onRecoverWindow) {
    template.push({
      label: translate(locale, 'app.tray.recoverWindow'),
      click: () => {
        revealWindow(getMainWindow);
        onRecoverWindow();
      },
    });
  }

  if (areUpdatesEnabled && onCheckForUpdates && !isUpdateReady) {
    // Only when there is not one already staged. With "Install update and
    // restart" already at the top, offering a check as well reads as "did
    // you mean this or that" for the same subject; picking it would also
    // discard the download that is ready to go.
    template.push({
      label: translate(locale, 'app.tray.checkForUpdates'),
      click: () => onCheckForUpdates(),
    });
  }

  // No separator above Quit. Grouping is what a separator is for, and with
  // two or three items there are no groups to divide — it only added a rule
  // across a menu short enough to read in one glance.
  template.push({
    label: translate(locale, 'app.tray.quit', { product: PRODUCT_NAME }),
    click: () => {
      beginQuit();
      app.quit();
    },
  });

  return Menu.buildFromTemplate(template);
};

/**
 * The menu follows something it shows: Windows' own is built again and
 * handed over, FluidEQ's is told to draw again if it is open.
 */
const applyMenu = (getMainWindow: () => BrowserWindow | null) => {
  if (!tray || tray.isDestroyed()) {
    return;
  }
  if (drawnMenu) {
    drawnMenu.refresh();
    return;
  }
  tray.setContextMenu(buildMenu(getMainWindow));
};

const currentTooltip = () =>
  translate(
    locale,
    isUpdateReady ? 'app.tray.tooltip.updateReady' : 'app.tray.tooltip',
    { product: PRODUCT_NAME },
  );

/**
 * A panel's menu is handed over whole and stays as it was handed: when
 * something it shows may have moved it is handed over again, and only if it
 * now reads differently (`linuxTrayShown` says why not every time).
 */
const followSystemRows = () => {
  if (
    systemRows &&
    menuWindow &&
    linuxTrayShown(trayMenuNow(systemRows.source)) !== systemRows.shown
  ) {
    applyMenu(menuWindow);
  }
};

/**
 * The window became the player, or the app again. FluidEQ's own menu reads
 * which as it opens; a panel's menu named the other one until it was told
 * (seen on GNOME, 2026-12-20: after "Switch to the compact player" the row
 * still offered the compact player).
 */
export const setTrayWindowMode = () => followSystemRows();

/**
 * Rebuild the menu in the language the window is using.
 *
 * The chosen language lives in the renderer — it is a preference in local
 * storage, not something the main process can read — so it has to be pushed
 * across. Called once when the renderer starts and again whenever the picker
 * changes it, so the tray never sits in a language the rest of the app has
 * left behind.
 */
export const setTrayLocale = (
  next: LocaleCode,
  { getMainWindow }: Pick<ITrayDeps, 'getMainWindow'>,
) => {
  locale = next;
  localeListeners.forEach((listener) => listener(next));
  if (!tray || tray.isDestroyed()) {
    return;
  }
  tray.setToolTip(currentTooltip());
  applyMenu(getMainWindow);
};

/**
 * Say whether this build has a working updater behind it.
 *
 * Called once the Authenticode and feed checks have settled, which happens
 * after the tray may already exist — so this rebuilds the menu rather than
 * assuming it can be read at setup. Until it is called, and forever in a
 * build that cannot update, the tray offers only Open and Quit.
 */
export const setTrayUpdatesEnabled = (
  next: boolean,
  { getMainWindow }: Pick<ITrayDeps, 'getMainWindow'>,
) => {
  if (areUpdatesEnabled === next) {
    return;
  }
  areUpdatesEnabled = next;
  applyMenu(getMainWindow);
};

/**
 * Advertise (or stop advertising) that an update is waiting to install.
 *
 * Rebuilds the menu and the tooltip so somebody who opens the tray between
 * a background check finishing and the notification landing sees the same
 * "install update and restart" item without having to close and reopen it.
 * A no-op when the tray has failed to initialize — nothing to update.
 */
export const setTrayUpdateReady = (
  next: boolean,
  { getMainWindow }: Pick<ITrayDeps, 'getMainWindow'>,
) => {
  if (isUpdateReady === next) {
    return;
  }
  isUpdateReady = next;
  if (!tray || tray.isDestroyed()) {
    return;
  }
  applyTrayIcon();
  tray.setToolTip(currentTooltip());
  applyMenu(getMainWindow);
};

/** What the menu's rows are made from and what a press in them does. */
type TMenuSource = Omit<ITrayMenuDeps, 'onFailed'>;

const menuSource = (
  getMainWindow: () => BrowserWindow | null,
  { power, mode, switchTo, version }: NonNullable<ITrayDeps['drawnMenu']>,
): TMenuSource => ({
  getMainWindow,
  mode,
  version,
  facts: () => {
    const { onInstallUpdate, onCheckForUpdates, onRecoverWindow } =
      updateActions;
    const canInstall =
      areUpdatesEnabled && isUpdateReady && onInstallUpdate !== undefined;
    // The app's mark as the tray wears it: drawn in the window's colours
    // while that is on, the installed one otherwise.
    const mark = tintedHeadMark ?? headMark;
    return {
      locale,
      canInstall,
      canCheck:
        areUpdatesEnabled && onCheckForUpdates !== undefined && !isUpdateReady,
      canRecover: onRecoverWindow !== undefined,
      ...(mark ? { mark } : {}),
    };
  },
  run: {
    power,
    open: () => revealWindow(getMainWindow),
    mode: () => {
      switchTo(mode() === 'player' ? 'app' : 'player', () =>
        revealWindow(getMainWindow),
      ).catch((error) =>
        log.warn('The tray menu could not switch the window', error),
      );
    },
    recover: () => {
      revealWindow(getMainWindow);
      updateActions.onRecoverWindow?.();
    },
    install: () => updateActions.onInstallUpdate?.(),
    check: () => updateActions.onCheckForUpdates?.(),
    quit: () => {
      beginQuit();
      app.quit();
    },
  },
  showApp: () => switchTo('app', () => revealWindow(getMainWindow)),
});

/**
 * FluidEQ's own menu on this tray's right-click, in place of the one
 * Windows draws: a tray with no context menu set reports the click instead
 * of opening one. Its window is made as the pointer reaches the icon, so the
 * click finds it ready, and Windows' menu is still what opens if that window
 * cannot be made.
 */
const makeDrawnMenu = (
  icon: Tray,
  getMainWindow: () => BrowserWindow | null,
  drawn: NonNullable<ITrayDeps['drawnMenu']>,
): ITrayMenu => {
  const menu = createTrayMenu({
    ...menuSource(getMainWindow, drawn),
    onFailed: () => {
      if (!icon.isDestroyed()) {
        icon.popUpContextMenu(buildMenu(getMainWindow));
      }
    },
  });
  icon.setContextMenu(null);
  icon.on('right-click', menu.open);
  // A left click opens the app; a menu still up from before goes.
  icon.on('click', menu.close);
  icon.on('mouse-enter', menu.warm);
  icon.on('mouse-leave', menu.cool);
  return menu;
};

export const setUpTray = (deps: ITrayDeps) => {
  const { getMainWindow, onInstallUpdate, onCheckForUpdates, onRecoverWindow } =
    deps;
  updateActions = { onInstallUpdate, onCheckForUpdates, onRecoverWindow };
  menuWindow = getMainWindow;
  if (tray) {
    return;
  }

  const assetsPath = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname, '../../assets');

  // The .ico rather than a png, and for the same reason the window uses it:
  // Windows asks the notification area for a 16px icon at 100% and a 20 or 24
  // at the scalings most laptops actually run at, and picking those out of a
  // multi-resolution icon is the difference between a crisp mark and a
  // resampled smudge. macOS and Linux have no .ico, so they take the png.
  let iconPath = path.join(
    assetsPath,
    process.platform === 'win32' ? 'icon.ico' : 'icon.png',
  );
  if (process.platform === 'linux') {
    // GTK publishes this file at its original size. The 512px app artwork
    // left a cropped mark in GNOME's panel after the tray host returned.
    const panelIcon = path.join(assetsPath, 'icons', '24x24.png');
    if (fs.existsSync(panelIcon)) {
      iconPath = panelIcon;
    }
  }

  // The same mark with the update dot on it, built by
  // .erb/scripts/make-tray-badge-icon.ts. Resolved once here rather than at
  // each swap, and only if it is really on disk: `setImage` with a path
  // Electron cannot read does not throw, it sets an empty image — so a
  // missing asset would make the tray icon disappear entirely, which is a
  // great deal worse than not having a badge. Windows only, because the
  // generator emits an .ico and nothing else needs one.
  const badgedPath = path.join(assetsPath, 'icon-update.ico');
  trayIcons = {
    plain: iconPath,
    update:
      process.platform === 'win32' && fs.existsSync(badgedPath)
        ? badgedPath
        : iconPath,
  };
  if (trayIcons.update === iconPath && process.platform === 'win32') {
    log.warn(
      'Tray update badge is missing (assets/icon-update.ico); the icon will not change when an update is ready.',
    );
  }

  // The drawn 16px art rather than the app icon resampled down to it, for the
  // reason the tray takes the .ico: 16px is where a mark either survives or
  // turns to mush, and assets/icons holds a frame drawn at exactly that size.
  // Falling back to the tray's own icon keeps the item iconless-but-working
  // rather than gutter-with-a-hole if that directory ever stops shipping.
  const plainMenuIcon =
    loadMenuIcon(
      path.join(assetsPath, 'icons', '16x16.png'),
      path.join(assetsPath, 'icons', '32x32.png'),
    ) ?? loadMenuIcon(iconPath, iconPath);
  // Same source as the notification area is showing, badge and all, so the
  // menu that opens off a badged icon is not wearing the plain one.
  const updateMenuIcon = loadMenuIcon(trayIcons.update, trayIcons.update);
  menuIcons = plainMenuIcon
    ? { plain: plainMenuIcon, update: updateMenuIcon ?? plainMenuIcon }
    : null;
  const head = nativeImage.createFromPath(
    path.join(assetsPath, 'icons', `${HEAD_MARK_PX}x${HEAD_MARK_PX}.png`),
  );
  headMark = head.isEmpty() ? undefined : head.toDataURL();

  try {
    tray = new Tray(iconPath);
  } catch (error) {
    // A missing or unreadable icon must not take the app down with it. Without
    // a tray the close button has nowhere to hide the window, which is why
    // `isAppQuitting` reports true from here on: the window goes back to
    // closing for real rather than vanishing with no way to bring it back.
    log.error(`Could not create the ${PRODUCT_NAME} tray icon`, error);
    isQuitting = true;
    return;
  }

  // Before the first paint, because a download can finish before the tray
  // is built — setUpTray runs after createMainWindow resolves, and the
  // updater starts inside it.
  applyTrayIcon();
  tray.setToolTip(currentTooltip());
  if (deps.drawnMenu && process.platform === 'win32') {
    drawnMenu = makeDrawnMenu(tray, getMainWindow, deps.drawnMenu);
  }
  if (deps.drawnMenu && process.platform === 'linux') {
    const rows: NonNullable<typeof systemRows> = {
      source: menuSource(getMainWindow, deps.drawnMenu),
      shown: undefined,
      // The window said a switch moved or another track plays.
      stop: onTrayMenuSaid(followSystemRows),
    };
    systemRows = rows;
  }
  applyMenu(getMainWindow);

  // Windows convention: left click opens the thing, right click opens the menu
  // (which Electron wires to the context menu by itself, or to FluidEQ's own
  // below). On macOS a left click opens the menu instead, so this only ever
  // fires where it is wanted.
  tray.on('click', () => revealWindow(getMainWindow));
  // Double click is the older Windows habit and still what a lot of people do.
  tray.on('double-click', () => revealWindow(getMainWindow));
};

/**
 * Let the icon go on the way out.
 *
 * Windows keeps a dead tray icon on screen until something makes it repaint,
 * so a process that exits without this leaves a ghost the user can click on
 * and get nothing from.
 */
export const destroyTray = () => {
  drawnMenu?.dispose();
  drawnMenu = null;
  systemRows?.stop();
  systemRows = null;
  if (tray && !tray.isDestroyed()) {
    tray.destroy();
  }
  tray = null;
};
