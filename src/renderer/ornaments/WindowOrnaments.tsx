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
 * The boxes something stands on, named by `ThemeOrnaments.scss` and
 * `DressPanel.scss`. The names are the stylesheets', so each box is its own element's business. The title bar
 * is the one this is drawn in, and the transport bar says its height instead.
 */
const anchorOf = (place: IOrnament['place']): string | undefined => {
  if (place.startsWith('pane-')) {
    return '--theme-pane';
  }
  if (place === 'side-top') {
    return '--side-pane';
  }
  return place === 'sound-top' ? '--sound-pane' : undefined;
};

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
      anchor={anchorOf(ornament.place)}
      // One string along the top, not two: the one inside waits for a window
      // that fills the screen, where there is no outside.
      yieldsToOutside={hasOutsideTop && ornament.place === 'window-top'}
    />
  ));
}
