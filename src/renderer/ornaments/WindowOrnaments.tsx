/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useSyncExternalStore } from 'react';
import type { IOrnament } from '../../common/lookPackOrnaments';
import {
  useOutsideOrnaments,
  useWindowOrnaments,
} from '../store/wornOrnaments';
import { subscribeRoot } from '../utils/theme';
import Ornament from './Ornament';

/** A white window writes in dark ink (`data-window-ink`). */
const readSide = (): NonNullable<IOrnament['window']> =>
  document.documentElement.dataset.windowInk === 'dark' ? 'light' : 'dark';

interface IOutsideBridge {
  /** Absent from a preload older than the strips outside the window. */
  wearOutsideOrnaments?: (said: unknown) => void;
}

/** Tells main what stands outside the window, which no page can draw. */
const useOutsideStrips = () => {
  const outside = useOutsideOrnaments();
  const side = useSyncExternalStore(subscribeRoot, readSide);
  useEffect(() => {
    const bridge = window.electron?.ipcRenderer as IOutsideBridge | undefined;
    bridge?.wearOutsideOrnaments?.({
      ...outside,
      ornaments: outside.ornaments.filter(
        (ornament) => (ornament.window ?? side) === side,
      ),
    });
  }, [outside, side]);
  return outside.ornaments.some(({ place }) => place === 'outside-top');
};

/**
 * The page's pane, named by `ThemeOrnaments.scss` for what stands on it. The
 * name is the stylesheet's, so the pane is its own element's business.
 */
const PANE_ANCHOR = '--theme-pane';

/**
 * What the worn theme hangs on the window itself. In the title bar, so it is
 * hidden wherever the bar is (full screen, the compact player) and lies under
 * the menus that open from it.
 */
export default function WindowOrnaments() {
  const hasOutsideTop = useOutsideStrips();
  return useWindowOrnaments().map((ornament) => (
    <Ornament
      key={ornament.key}
      ornament={ornament}
      anchor={ornament.place === 'window-top' ? undefined : PANE_ANCHOR}
      // One string along the top, not two: the one inside waits for a window
      // that fills the screen, where there is no outside.
      yieldsToOutside={hasOutsideTop && ornament.place === 'window-top'}
    />
  ));
}
