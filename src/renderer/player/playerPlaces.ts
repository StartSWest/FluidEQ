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

import {
  placeOf,
  type IPlace,
  type TPlacedZone,
} from '../shell/windowGeometry';
import { loudOf, secondsOf, type IWindowPlaces } from '../shell/windowPlaces';

/** What the drawing is told is open, where the window names its page. */
export const PLAYER_PAGE = 'player';

export interface IPlayerReading {
  places: IWindowPlaces;
  /** The foot, which the window has no zone for. */
  end?: IPlace;
  /** The one line it folds to, whole. */
  strip?: IPlace;
}

/** Every element a place is read from: what is watched for a change of size. */
const MARKS = {
  title: '.player-title',
  mark: '.player-title__mark',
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

const readPlayer = (root: HTMLElement): IPlayerReading => {
  const find = (mark: string) => root.querySelector(mark);
  const place = (mark: string) => placeOf(find(mark));
  const [title, dock, seek] = [
    place(MARKS.title),
    place(MARKS.dock),
    find(MARKS.seek),
  ];
  const volume = find(MARKS.volume);
  const zones: Partial<Record<TPlacedZone, IPlace | undefined>> = {
    title,
    player: raised(dock),
    bar: place(MARKS.bar),
    centre: place(MARKS.centre),
    list: place(MARKS.list),
  };
  return {
    places: {
      size: { W: root.clientWidth, H: root.clientHeight },
      ratio: Math.max(1, window.devicePixelRatio || 1),
      page: PLAYER_PAGE,
      isLight: document.documentElement.dataset.windowInk === 'dark',
      title,
      mark: place(MARKS.mark),
      foot: dock,
      cover: place(MARKS.cover),
      play: place(MARKS.play),
      seek: placeOf(seek),
      wave: place(`${MARKS.wave}.is-drawn`),
      seconds: secondsOf(seek),
      volume: placeOf(volume),
      loud: loudOf(volume),
      zones: Object.fromEntries(
        Object.entries(zones).filter(([, at]) => at !== undefined),
      ),
    },
    end: place(MARKS.end),
    strip: place(MARKS.strip),
  };
};

const ANY_MARK = Object.values(MARKS).join(', ');

const isMarked = (node: Node): boolean =>
  node instanceof Element &&
  (node.matches(ANY_MARK) || node.querySelector(ANY_MARK) !== null);

/**
 * Says where everything stands, at once and whenever that has changed: the
 * player dragged taller, a list opened, another song, the volume moved. Never
 * on a clock and never for what only plays: at most once a frame, and nothing
 * is read while none of these happens.
 */
export const watchPlayer = (
  root: HTMLElement,
  say: (reading: IPlayerReading) => void,
): (() => void) => {
  let frame = 0;
  let last = '';
  const seen = new Set<Element>();
  const look = () => {
    frame = 0;
    const now = new Set([root, ...root.querySelectorAll(ANY_MARK)]);
    seen.forEach((element) => {
      if (!now.has(element)) {
        sizes.unobserve(element);
        seen.delete(element);
      }
    });
    now.forEach((element) => {
      if (!seen.has(element)) {
        sizes.observe(element);
        // The volume says how far up it is by its style, and so does the
        // song's line how far it has gone, which is nobody's business here.
        marks.observe(element, {
          attributeFilter: element.matches(MARKS.volume)
            ? ['class', 'style']
            : ['class', 'max'],
        });
        seen.add(element);
      }
    });
    const reading = readPlayer(root);
    const next = JSON.stringify(reading);
    if (next !== last) {
      last = next;
      say(reading);
    }
  };
  const soon = () => {
    frame ||= requestAnimationFrame(look);
  };
  const sizes = new ResizeObserver(soon);
  const marks = new MutationObserver(soon);
  const parts = new MutationObserver((changes) => {
    if (
      changes.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(isMarked),
      )
    ) {
      soon();
    }
  });
  parts.observe(root, { childList: true, subtree: true });
  marks.observe(document.documentElement, {
    attributeFilter: ['data-window-ink', 'lang'],
  });
  look();
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    marks.disconnect();
    parts.disconnect();
  };
};
