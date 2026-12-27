/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import { BrowserWindow, ipcMain, nativeImage, nativeTheme } from 'electron';
import log from 'electron-log';
import allowTaskbarMessages from './taskbarMessages';
import { forwardGroupMediaCommand } from './groupMediaKeys';
import {
  isLocaleLoaded,
  loadLocale,
  resolveLocale,
  translate,
} from '../common/i18n';
import {
  ITaskbarTransportState,
  isTaskbarTransportState,
  TASKBAR_TRANSPORT_ACTION,
  TASKBAR_TRANSPORT_STATE,
  TTaskbarTransportAction,
} from '../common/taskbarTransport';
import { sendToApp } from './windowPage';

const EMPTY: ITaskbarTransportState = {
  canToggle: false,
  canPrevious: false,
  canNext: false,
  isPlaying: false,
  canSurprise: false,
  locale: 'en',
  navigation: 'tracks',
};

/** The main window owns its toolbar and IPC for exactly its own lifetime. */
const installTaskbarTransport = (
  window: BrowserWindow,
  assetsPath: string,
  /**
   * A Library song goes on without the page that is going
   * (`libraryPlaysOn.ts`): its buttons stay as they are, and a press has the
   * page back to answer it.
   */
  isPlayingOn: () => boolean = () => false,
) => {
  if (process.platform !== 'win32') {
    return;
  }
  /**
   * Let Explorer's clicks through, the first time the buttons can be put up.
   *
   * It loads koffi's native module (20 ms to require, measured on a warm
   * disk) and two system DLLs to ask whether the process is elevated, and
   * nothing needs it until the window has a taskbar entry for the buttons to
   * be on — its first `show`, or its first `minimize` when it starts that way
   * — which is when `update` first gets past its check. Done ahead of the
   * buttons, never after: a button put up before the filter is lifted is one
   * whose click an elevated FluidEQ never hears. It used to run as the page
   * was asked for, on every launch, including the ones that never show a
   * window at all. Once, whether or not it worked.
   */
  let isDeliveryAllowed = false;
  const allowDelivery = () => {
    if (isDeliveryAllowed) {
      return;
    }
    isDeliveryAllowed = true;
    try {
      allowTaskbarMessages(window.getNativeWindowHandle());
      log.info('Taskbar command delivery ready');
    } catch (error) {
      log.error('Could not enable taskbar command delivery', error);
    }
  };
  let state = EMPTY;
  let applied: string | undefined;
  const icons = new Map<string, Electron.NativeImage>();
  const iconFor = (name: string, dark: boolean) => {
    const key = `${name}-${dark ? 'light' : 'dark'}`;
    let icon = icons.get(key);
    if (!icon) {
      icon = nativeImage.createFromPath(
        path.join(assetsPath, 'taskbar', `${key}.png`),
      );
      if (icon.isEmpty()) {
        throw new Error(`Missing taskbar icon: ${key}`);
      }
      icons.set(key, icon);
    }
    return icon;
  };
  const enabled = (action: TTaskbarTransportAction) => {
    if (action === 'toggle') {
      return state.canToggle;
    }
    if (action === 'surprise') {
      return state.canSurprise;
    }
    return action === 'next' ? state.canNext : state.canPrevious;
  };
  const send = (action: TTaskbarTransportAction) => {
    if (
      !window.isDestroyed() &&
      !window.webContents.isDestroyed() &&
      enabled(action)
    ) {
      log.info('Taskbar playback command', action);
      // A listening group carries the transport, never Surprise me: that is
      // this Library's own pick.
      if (
        action !== 'surprise' &&
        forwardGroupMediaCommand({ command: action })
      ) {
        return;
      }
      // Through `sendToApp`: the buttons stand on a minimised window, whose
      // page may have been let go; the press waits for the app.
      sendToApp(window.webContents, TASKBAR_TRANSPORT_ACTION, action);
    }
  };
  const flagsFor = (
    action: TTaskbarTransportAction,
  ): Electron.ThumbarButton['flags'] => {
    if (enabled(action)) {
      return [];
    }
    return action === 'surprise' ? ['hidden'] : ['disabled'];
  };
  const update = () => {
    if (
      window.isDestroyed() ||
      (!window.isVisible() && !window.isMinimized())
    ) {
      return;
    }
    allowDelivery();
    const dark = nativeTheme.shouldUseDarkColorsForSystemIntegratedUI;
    const locale = resolveLocale(state.locale);
    // This process holds only English until a language is asked for, and the
    // window can publish its state before it has named its language to the
    // tray. The buttons go up in English for the moment the dictionary takes
    // to load and are written again once it has — which is why whether it
    // was loaded is part of what they were written from.
    const translated = isLocaleLoaded(locale);
    if (!translated) {
      loadLocale(locale).then(update, (error: unknown) => {
        log.warn(`Could not load the ${locale} dictionary`, error);
      });
    }
    const signature = JSON.stringify([state, dark, translated]);
    if (applied === signature) {
      return;
    }
    const toggleIcon = state.isPlaying ? 'pause' : 'play';
    const buttons: Electron.ThumbarButton[] = [
      {
        action: 'previous' as const,
        icon: 'previous',
        tooltip: translate(
          locale,
          state.navigation === 'boundaries'
            ? 'karaoke.maker.jumpToStart'
            : 'library.previous',
        ),
      },
      {
        action: 'toggle' as const,
        icon: toggleIcon,
        tooltip: translate(
          locale,
          state.isPlaying ? 'library.pause' : 'library.play',
        ),
      },
      {
        action: 'next' as const,
        icon: 'next',
        tooltip: translate(
          locale,
          state.navigation === 'boundaries'
            ? 'karaoke.maker.jumpToEnd'
            : 'library.next',
        ),
      },
      {
        action: 'surprise' as const,
        icon: 'surprise',
        tooltip: translate(locale, 'library.upNext.surprise'),
      },
    ].map(({ action, icon, tooltip }) => ({
      icon: iconFor(icon, dark),
      tooltip,
      // Electron 43's native parser rejects "enabled" despite its typings.
      // No flags is the native enabled state (THBF_ENABLED = 0). Surprise
      // me is hidden, not greyed, while the Library is not what plays: the
      // shell keeps a button's place once added, so it is always in the
      // list and only shown when it does something.
      flags: flagsFor(action),
      click: () => send(action),
    }));
    // Electron can refuse before the shell has created this window's taskbar
    // entry. Only cache successful writes; ready-to-show/show retry by event.
    if (window.setThumbarButtons(buttons)) {
      if (!applied) {
        log.info('Taskbar playback controls registered');
      }
      applied = signature;
    } else {
      log.warn('Windows did not accept the taskbar playback controls');
    }
  };
  const clear = () => {
    state = { ...EMPTY, locale: state.locale };
    update();
  };
  ipcMain.handle(TASKBAR_TRANSPORT_STATE, (event, value: unknown) => {
    if (
      event.sender !== window.webContents ||
      event.senderFrame !== window.webContents.mainFrame
    ) {
      return;
    }
    if (!isTaskbarTransportState(value)) {
      return;
    }
    state = {
      canToggle: value.canToggle,
      canPrevious: value.canPrevious,
      canNext: value.canNext,
      isPlaying: value.isPlaying,
      canSurprise: value.canSurprise,
      locale: resolveLocale(value.locale),
      navigation: value.navigation,
    };
    update();
  });
  window.on('ready-to-show', update);
  window.on('show', () => {
    // hide() removes the shell toolbar; unchanged playback state still needs
    // to be registered again when the window comes back from the tray.
    applied = undefined;
    update();
  });
  window.on('minimize', update);
  nativeTheme.on('updated', update);
  window.webContents.on('render-process-gone', clear);
  window.webContents.on('did-start-navigation', (event) => {
    if (event.isMainFrame && !event.isSameDocument && !isPlayingOn()) {
      clear();
    }
  });
  window.once('closed', () => {
    ipcMain.removeHandler(TASKBAR_TRANSPORT_STATE);
    nativeTheme.removeListener('updated', update);
  });
};

export default installTaskbarTransport;
