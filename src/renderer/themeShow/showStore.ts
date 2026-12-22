/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  movedInShow,
  readShowList,
  readShowPlay,
  type IShowItem,
  type IShowList,
  type IShowPlay,
} from '../../common/themeShow';
import { readStored, writeStored } from '../utils/graphStorage';

/**
 * The show as the window keeps it. Two names: the list is something its owner
 * made and stays through "Reset all settings"; how it plays is a setting and
 * goes back to a new show's (`settingsReset.ts`), so a reset window is not
 * dressed again a few seconds later.
 *
 * It holds the show and changes nothing in the window: what plays it hears
 * each change here (`showPlayer.ts`), so a theme's card can put the theme in
 * the show without bringing the player with it.
 */
export const SHOW_LIST_KEY = 'fluideq.themeShow';
export const SHOW_PLAY_KEY = 'fluideq.themeShowPlay';

export interface IThemeShowState extends IShowList, IShowPlay {
  /** The theme its owner put on over the show, which stands paused for it. */
  byHand?: string;
}

let list: IShowList = readShowList(readStored(SHOW_LIST_KEY));
let play: IShowPlay = readShowPlay(readStored(SHOW_PLAY_KEY));
let byHand: string | undefined;
let state: IThemeShowState = { ...list, ...play };
const listeners = new Set<() => void>();

const publish = () => {
  state = { ...list, ...play, ...(byHand === undefined ? {} : { byHand }) };
  listeners.forEach((listener) => listener());
};

export const themeShow = (): IThemeShowState => state;

export const watchThemeShow = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useThemeShow = (): IThemeShowState =>
  useSyncExternalStore(watchThemeShow, themeShow, themeShow);

export const setShowList = (next: IShowList) => {
  list = next;
  writeStored(SHOW_LIST_KEY, JSON.stringify(list));
  publish();
};

export const setShowPlay = (next: Partial<IShowPlay>) => {
  play = { ...play, ...next };
  writeStored(SHOW_PLAY_KEY, JSON.stringify(play));
  publish();
};

export const addToShow = (item: IShowItem) => {
  if (!list.items.some(({ id }) => id === item.id)) {
    setShowList({ items: [...list.items, item] });
  }
};

export const removeFromShow = (id: string) =>
  setShowList({ items: list.items.filter((item) => item.id !== id) });

export const moveInShow = (id: string, target: number) =>
  setShowList({ items: movedInShow(list.items, id, target) });

/**
 * Where the wait stands, kept for the next launch; nothing on screen reads
 * it. Not for a show whose settings are gone: "Reset all settings" forgets
 * them and loads the window again, and the wait held as it went wrote them
 * back, so the reset window was dressed by the show after all.
 */
export const keepShowWait = (
  next: Partial<Pick<IShowPlay, 'leftMs' | 'dueAt'>>,
) => {
  play = { ...play, ...next };
  state = { ...state, ...next };
  if (readStored(SHOW_PLAY_KEY) !== null) {
    writeStored(SHOW_PLAY_KEY, JSON.stringify(play));
  }
};

export const setShowByHand = (id: string | undefined) => {
  if (id !== byHand) {
    byHand = id;
    publish();
  }
};

/** As a window that opens reads it, for the tests. */
export const readShowAgain = () => {
  list = readShowList(readStored(SHOW_LIST_KEY));
  play = readShowPlay(readStored(SHOW_PLAY_KEY));
  byHand = undefined;
  publish();
};
