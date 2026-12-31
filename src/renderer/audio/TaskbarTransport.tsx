/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import log from 'electron-log/renderer';
import type { TTaskbarTransportAction } from 'common/taskbarTransport';
import { useTranslation } from '../utils/I18nContext';
import { holdWindow } from '../shell/useWindowHold';
import { usePlaybackOwner, TPlaybackOwner } from './playbackOwner';
import {
  useLastTransportOwner,
  useTransportSources,
  type ITransportSource,
} from './transportSource';
import pickTransportOwner from './transportRouting';

const press = (action: TTaskbarTransportAction, source: ITransportSource) => {
  if (action === 'toggle' && source.canToggle !== false) {
    source.toggle();
  }
  if (action === 'previous') {
    source.previous?.();
  }
  if (action === 'next') {
    source.next?.();
  }
  if (action === 'surprise') {
    source.surprise?.();
  }
};

/** Mounted once, alongside the bars, including while the window is minimized. */
const TaskbarTransport = ({ tabOwner }: { tabOwner?: TPlaybackOwner }) => {
  const sources = useTransportSources();
  const playingOwner = usePlaybackOwner();
  const lastOwner = useLastTransportOwner();
  const { locale } = useTranslation();
  const owner = pickTransportOwner(tabOwner, sources, playingOwner, lastOwner);
  const source = owner === undefined ? undefined : sources[owner];
  const sourceRef = useRef(source);
  /**
   * Pressed with no player here yet. The buttons stand on a window whose page
   * has been let go; the press has it back, and its Library reads its list
   * from disk a moment after the page is up. The press waits for it, and the
   * window is held meanwhile, or it would go again with nothing done.
   */
  const waitingRef = useRef<
    { action: TTaskbarTransportAction; letGo: () => void } | undefined
  >(undefined);
  useLayoutEffect(() => {
    sourceRef.current = source;
    const waiting = waitingRef.current;
    if (source && waiting) {
      waitingRef.current = undefined;
      press(waiting.action, source);
      waiting.letGo();
    }
  }, [source]);

  useEffect(() => {
    if (window.electron?.platform !== 'win32') {
      return undefined;
    }
    return window.electron.ipcRenderer.onTaskbarTransport?.((action) => {
      // Read the current bar at click time. Holding the source from the first
      // render would keep controlling its old queue after a player handoff.
      const { current } = sourceRef;
      log.info('Taskbar command received', { action, owner: current?.owner });
      if (current) {
        press(action, current);
        return;
      }
      // One press waits: the last one is what is wanted by now.
      waitingRef.current?.letGo();
      waitingRef.current = { action, letGo: holdWindow('library') };
    });
  }, []);
  useEffect(
    () => () => {
      waitingRef.current?.letGo();
      waitingRef.current = undefined;
    },
    [],
  );

  const canToggle = source !== undefined && source.canToggle !== false;
  const canPrevious = source?.previous !== undefined;
  const canNext = source?.next !== undefined;
  const canSurprise = source?.surprise !== undefined;
  const isPlaying = source?.isPlaying === true;
  const navigation = source?.navigation ?? 'tracks';
  useEffect(() => {
    if (window.electron?.platform !== 'win32') {
      return;
    }
    window.electron.ipcRenderer
      .setTaskbarTransport?.({
        canToggle,
        canPrevious,
        canNext,
        isPlaying,
        canSurprise,
        locale,
        navigation,
      })
      ?.catch((error: unknown) =>
        log.error('Could not update taskbar playback controls', error),
      );
    // Position ticks and changing callbacks must not redraw the native toolbar.
  }, [
    canToggle,
    canPrevious,
    canNext,
    canSurprise,
    isPlaying,
    locale,
    navigation,
  ]);

  // Grey the buttons once the bars are gone, in whatever language is current
  // by then. Keyed on the language, this ran on every switch of it as well and
  // greyed the buttons for a moment before the new state put them back.
  const clearControls = useEffectEvent(() => {
    if (window.electron?.platform !== 'win32') {
      return;
    }
    window.electron.ipcRenderer
      .setTaskbarTransport?.({
        canToggle: false,
        canPrevious: false,
        canNext: false,
        isPlaying: false,
        canSurprise: false,
        locale,
        navigation: 'tracks',
      })
      ?.catch((error: unknown) =>
        log.error('Could not clear taskbar playback controls', error),
      );
  });
  useEffect(() => () => clearControls(), []);
  return null;
};

export default TaskbarTransport;
