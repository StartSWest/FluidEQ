/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import log from 'electron-log/renderer';
import type { ITrayMenuState } from '../../common/trayMenu';
import { usePlaybackOwner } from '../audio/playbackOwner';
import {
  useLastTransportOwner,
  useTransportSources,
} from '../audio/transportSource';
import pickTransportOwner from '../audio/transportRouting';
import useAutoPreAmp from '../components/useAutoPreAmp';
import { usePlayingPreset } from '../components/useVoicingPick';
import { requestHelpGuide } from '../help/helpGuideRequests';
import { openPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { useWornLooks } from '../store/wornLooks';
import { subscribeTheme } from '../utils/theme';
import readTrayMenuLookNow from '../utils/trayMenuLook';
import useEqualizerPower from '../utils/useEqualizerPower';
import { holdWindow } from './useWindowHold';

const said = (error: unknown) =>
  log.warn('The tray menu could not be told', error);

/**
 * The window's half of the tray's menu (`common/trayMenu.ts`,
 * `main/trayMenu.ts`): it says what the menu shows of it (the colours, the
 * power switch, Auto normalize, the preset and what plays) whenever one of
 * them changes and once more when the menu opens, and does what is pressed
 * there with the same switches the window's own controls use. The power
 * switch is the one press that is not the window's: main has its position
 * and presses it (`main/powerSwitch.ts`).
 *
 * Headless and mounted for the window's whole life: the menu is opened
 * while the window is hidden in the tray.
 */
const TrayMenuLink = () => {
  const power = useEqualizerPower();
  const auto = useAutoPreAmp();
  const { active } = usePlayingPreset();
  const sources = useTransportSources();
  const playingOwner = usePlaybackOwner();
  const lastOwner = useLastTransportOwner();
  const owner = pickTransportOwner(undefined, sources, playingOwner, lastOwner);
  const source = owner === undefined ? undefined : sources[owner];
  const { theme } = useWornLooks();

  const state: ITrayMenuState = {
    power: { on: power.isEnabled, blocked: power.isBlockingError },
    autoNormalize: { on: auto.isOn, disabled: auto.isDisabled },
    ...(active ? { preset: active.name } : {}),
    ...(source
      ? {
          transport: {
            title: source.title,
            ...(source.subtitle ? { subtitle: source.subtitle } : {}),
            isPlaying: source.isPlaying,
            canToggle: source.canToggle !== false,
            canPrevious: source.previous !== undefined,
            canNext: source.next !== undefined,
          },
        }
      : {}),
  };
  // Position ticks rebuild the source on every frame it plays: only what
  // the menu shows travels, and only when it changes.
  const stateKey = JSON.stringify(state);

  // Read at the press and at the ask, not subscribed with: the listeners
  // are made once.
  const latest = useRef({ auto, source, stateKey });
  latest.current = { auto, source, stateKey };

  // Linux too: its tray menu is the system's own, with these same switches
  // in it (`main/linux/linuxTrayMenu.ts`). Only the colours below stay
  // Windows', where FluidEQ draws the menu.
  useEffect(() => {
    const bridge = window.electron?.ipcRenderer;
    const platform = window.electron?.platform;
    if (
      (platform !== 'win32' && platform !== 'linux') ||
      !bridge?.setTrayMenuState
    ) {
      return;
    }
    bridge.setTrayMenuState(JSON.parse(stateKey) as ITrayMenuState).catch(said);
  }, [stateKey]);

  // The colours: now, when the brightness or the Store theme changes, and
  // whenever the menu opens (`trayMenuLook.ts` says why not more often).
  useEffect(() => {
    const bridge = window.electron?.ipcRenderer;
    if (window.electron?.platform !== 'win32' || !bridge?.setTrayMenuLook) {
      return undefined;
    }
    const sayLook = () =>
      bridge.setTrayMenuLook(readTrayMenuLookNow()).catch(said);
    // Read once the window has been drawn in its new colours, two frames on,
    // when the page is clean and the reading is free: read as the theme went
    // on, it restyled the whole window for a menu nobody had open. A hidden
    // window draws no frames, and that is when its tray is used: it says them
    // at once, or an app started in the tray opened its first menu in the
    // colours of no theme and changed them in sight.
    let frame = 0;
    const sayDrawnLook = () => {
      window.cancelAnimationFrame(frame);
      if (document.hidden) {
        sayLook();
        return;
      }
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(sayLook);
      });
    };
    sayDrawnLook();
    const offTheme = subscribeTheme(sayDrawnLook);
    const offAsk = bridge.onTrayMenuAsk?.(() => {
      sayLook();
      bridge
        .setTrayMenuState?.(
          JSON.parse(latest.current.stateKey) as ITrayMenuState,
        )
        .catch(said);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      offTheme();
      offAsk?.();
    };
  }, [theme]);

  useEffect(
    () =>
      window.electron?.ipcRenderer.onTrayMenuCommand?.((command) => {
        const now = latest.current;
        switch (command) {
          case 'autoNormalize':
            if (!now.auto.isDisabled) {
              // Main has it to write: the window is held until it has.
              now.auto.toggle().catch(said).finally(holdWindow('busy'));
            }
            break;
          case 'toggle':
            if (now.source?.canToggle !== false) {
              now.source?.toggle();
            }
            break;
          case 'previous':
            now.source?.previous?.();
            break;
          case 'next':
            now.source?.next?.();
            break;
          case 'store':
            openPlusPlace('featured');
            requestPlusTab();
            break;
          case 'help':
            requestHelpGuide();
            break;
          default:
            break;
        }
      }),
    [],
  );

  return null;
};

export default TrayMenuLink;
