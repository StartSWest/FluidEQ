/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHERE THE COMPACT PLAYER'S OWN THINGS STAND, by the names the full window
 * says its own (`shell/windowPlaces.ts`): the theme's drawing behind the
 * window is then the drawing behind the player, with other places, and the two
 * cannot come apart (Ivan, 2026-12-24: "la idea es que las apps amp luzcan
 * bien y matcheen con el main").
 *
 * The player is the window stood on end: its title, the song's transport, the
 * sound's head as the page's bar, the sound as the page, what plays next as
 * the list down its side, and the foot.
 *
 * In CSS pixels from the window's corner, read all at once and only when
 * something has changed, as the window's are.
 */

import watchPlaces from '../shell/watchPlaces';
import {
  placeOf,
  type IPlace,
  type TPlacedZone,
} from '../shell/windowGeometry';
import { loudOf, secondsOf, type IWindowPlaces } from '../shell/windowPlaces';

/** What the drawing is told is open, where the window names its page. */
export const PLAYER_PAGE = 'player';

/** What the player scrolls, on a screen too low for all that is open. */
export interface IPlayerScroll {
  element: HTMLElement;
  /** Where it begins, from the player's head. */
  top: number;
  /** All it holds, in sight or not. */
  height: number;
}

export interface IPlayerReading {
  /** As they stand before anything is scrolled, however far it is. */
  places: IWindowPlaces;
  /** Only while there is something to scroll. */
  scroll?: IPlayerScroll;
  /** The foot, which the window has no zone for. */
  end?: IPlace;
  /** The one line it folds to, whole. */
  strip?: IPlace;
}

/** Every element a place is read from: what is watched for a change of size. */
const MARKS = {
  title: '.player-title',
  mark: '.player-title__mark',
  body: '.player-body',
  hero: '.player-hero',
  dock: '.player-dock',
  bar: '.player-eq__keys',
  centre: '.player-sound__drawer',
  list: '.player-shelf',
  end: '.player-foot',
  strip: '.player-fold',
  cover: '.player-hero__art',
  play: '.player-dock__play',
  seek: '.player-range--seek',
  wave: '.player-dock .seek-wave',
  volume: '.player-range--volume',
} as const;

/**
 * How far the transport's material comes up over the foot of the picture, under
 * the cover: a theme's trim runs along its head, up to 13px of it, and the
 * song's line stands 8px under that edge. Lower, Boombox's lay over the times.
 */
export const UNDER_THE_COVER = 8;

const raised = (dock: IPlace | undefined): IPlace | undefined =>
  dock && {
    ...dock,
    y: dock.y - UNDER_THE_COVER,
    h: dock.h + UNDER_THE_COVER,
  };

/**
 * The body scrolls when it holds more than it shows: a laptop of 768 lines
 * with the sound and the queue both open. Its last part says how much that is,
 * and never its own scrollHeight, which counts the layer laid in it.
 */
const scrollOf = (root: HTMLElement): IPlayerScroll | undefined => {
  const element = root.querySelector<HTMLElement>(MARKS.body);
  const [body, last] = [
    placeOf(element),
    placeOf(root.querySelector(MARKS.list)),
  ];
  if (!element || !body || !last) {
    return undefined;
  }
  const height = last.y + last.h + element.scrollTop - body.y;
  return height > body.h + 1 ? { element, top: body.y, height } : undefined;
};

const readPlayer = (root: HTMLElement): IPlayerReading => {
  const scroll = scrollOf(root);
  const gone = scroll?.element.scrollTop ?? 0;
  const find = (mark: string) => root.querySelector(mark);
  const fixed = (mark: string) => placeOf(find(mark));
  const place = (mark: string) => {
    const at = fixed(mark);
    return at && { ...at, y: at.y + gone };
  };
  const [title, dock, seek, volume] = [
    fixed(MARKS.title),
    place(MARKS.dock),
    find(MARKS.seek),
    find(MARKS.volume),
  ];
  const zones: Partial<Record<TPlacedZone, IPlace | undefined>> = {
    title,
    player: raised(dock),
    bar: place(MARKS.bar),
    centre: place(MARKS.centre),
    list: place(MARKS.list),
  };
  return {
    places: {
      size: {
        W: root.clientWidth,
        H: scroll ? scroll.top + scroll.height : root.clientHeight,
      },
      ratio: Math.max(1, window.devicePixelRatio || 1),
      page: PLAYER_PAGE,
      isLight: document.documentElement.dataset.windowInk === 'dark',
      title,
      mark: fixed(MARKS.mark),
      foot: dock,
      cover: place(MARKS.cover),
      play: place(MARKS.play),
      seek: place(MARKS.seek),
      wave: place(`${MARKS.wave}.is-drawn`),
      seconds: secondsOf(seek),
      volume: place(MARKS.volume),
      loud: loudOf(volume),
      zones: Object.fromEntries(
        Object.entries(zones).filter(([, at]) => at !== undefined),
      ),
    },
    scroll,
    end: fixed(MARKS.end),
    strip: fixed(MARKS.strip),
  };
};

const ANY_MARK = Object.values(MARKS).join(', ');

/**
 * Says where everything stands, at once and whenever that has changed: the
 * player dragged taller, a list opened, another song, the volume moved
 * (`watchPlaces.ts`).
 */
export const watchPlayer = (
  root: HTMLElement,
  say: (reading: IPlayerReading) => void,
): (() => void) => {
  let last = '';
  return watchPlaces(
    {
      within: root,
      marks: ANY_MARK,
      volume: MARKS.volume,
      hears: [[document.documentElement, ['data-window-ink', 'lang']]],
    },
    () => {
      const reading = readPlayer(root);
      const { scroll, ...rest } = reading;
      const next = JSON.stringify([rest, scroll?.top, scroll?.height]);
      if (next !== last) {
        last = next;
        say(reading);
      }
    },
  );
};
