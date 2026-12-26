/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHERE THE WINDOW'S OWN THINGS STAND, for the theme's drawing behind them
 * (`WindowDrawing.tsx`): read off the window itself, so a drawing never asks
 * the window to make room for it, and one that is not on screen is not there.
 *
 * In CSS pixels from the window's corner. Read all at once and only when
 * something has changed: each reading lays the window out.
 */

import watchPlaces from './watchPlaces';
import {
  freeOf,
  isPlace,
  paneIn,
  partPage,
  placeIn,
  placeOf,
  round,
  type IPlace,
  type TZonePlaces,
} from './windowGeometry';

export interface IWindowPlaces {
  size: { W: number; H: number };
  /** Real pixels to one of the window's. */
  ratio: number;
  /** The page that is open. */
  page: string;
  /** A light window, written in dark ink. */
  isLight: boolean;
  title?: IPlace;
  mark?: IPlace;
  /** The page's own bar, under the title bar. */
  bar?: IPlace;
  /** The centre, whole. */
  centre?: IPlace;
  /** The right pane beside the page, and what is left under its cards. */
  pane?: IPlace;
  spare?: IPlace;
  foot?: IPlace;
  cover?: IPlace;
  play?: IPlace;
  seek?: IPlace;
  /** The box the song's wave stands in, over that line, while it has one. */
  wave?: IPlace;
  /** How long the song is, for the line it is measured along. */
  seconds?: number;
  /** The volume's own line, and how far up it is, nought to one. */
  volume?: IPlace;
  loud?: number;
  /** The microphone the Karaoke page has a photograph of. */
  microphone?: IPlace;
  /** What a page with nothing in it yet says, in its middle. */
  empty?: IPlace;
  /** The sleeves and the record of a Library with no music. */
  records?: IPlace;
  /** The pad of a Gaming Lab with no game. */
  pad?: IPlace;
  /** The tallest room a page leaves between its own parts. */
  free?: IPlace;
  /** The response graph, when it is shown over the bands. */
  graph?: IPlace;
  /** The page's own pane, whole. */
  pageBox?: IPlace;
  /** What every zone fills, edge to edge: where its panel is. */
  zones: TZonePlaces;
}

/** A row of a page's list of filters. */
export interface IListRow extends IPlace {
  /** What it names is on. */
  isOn: boolean;
  /** Its own page is the one open beside the list. */
  isOpen: boolean;
}

/** That list from its own corner, whole: however far it is scrolled. */
export interface IListPlaces {
  size: { W: number; H: number };
  isLight: boolean;
  rows: IListRow[];
}

export interface IWindowReading {
  places: IWindowPlaces;
  list?: { element: HTMLElement; places: IListPlaces };
}

/** The drawing told all of this, by the name a theme brings it under. */
export const WINDOW_PIECE = 'window';

/** And the one that moves, in the room under the sound panel's cards. */
export const OUTPUT_PIECE = 'window-output';

/** Where the list's drawing is put; its own last child (`WindowDrawing.tsx`). */
export const LIST_DRAWING = 'window-drawing__list';

/** Every element a place is read from: what is watched for a change of size. */
const MARKS = {
  title: '.window-titlebar',
  mark: '.brand-mark',
  bar: ':is(.dsp-studio__bar, .center-head, .library-main, .mic-page__main, .gaming-lab__main, .remote-audio__bar, .video-browser__bar)',
  row: '.dsp-rail-row',
  centre: '.center-workspace',
  // What a page has down its side, on every page that has it.
  list: ':is(.studio-rail-slot, .karaoke-playlist, .community__rail)',
  // Opened over the page it stands on a ground of its own.
  pane: '.right-content.is-shown:not(.is-open) > .right-content__panel',
  card: '.right-content.is-shown .sidebar-section',
  paneFoot: '.right-content.is-shown .right-content__footer',
  foot: '.now-playing-bar:not(.is-floating)',
  cover: '.now-playing-bar .library-cover-art',
  play: '.now-playing-bar__play',
  seek: '.now-playing-bar__seek',
  wave: '.now-playing-bar .seek-wave',
  // Share Audio has sliders of the same make, and its page comes first.
  volume: '.now-playing-bar .now-playing-bar__volume-slider',
  microphone: '.karaoke-workspace__microphone-art',
  empty: '.mic-empty',
  // Plus has an empty page in the same clothes, whose picture is its own.
  records: '.library-empty__art:not(.gallery-empty__art)',
  pad: '.games-empty__art',
  // Pages that are a column of parts, one under another.
  column: ':is(.remote-audio__body, .gaming-sheet, .autoeq-panel)',
  part: ':is(.remote-audio__body, .gaming-sheet, .autoeq-panel) > *',
  graph: '.graph-plot',
} as const;

/**
 * With a wave in it: a video or a song not measured yet has the bare line in
 * the middle of the same box, and a scale at the box's foot stood 20px off it.
 */
const WAVE_DRAWN = '.now-playing-bar .seek-wave.is-drawn';

/** The pages with no bar of their own: a row of keys at the head of each part. */
const BANDED = '.library-main, .mic-page__main, .gaming-lab__main';

/**
 * How tall that row is with its line (`_themePageBand.scss`). Not measured off
 * the band, which only a theme with a frame draws, nor off the head of the list
 * beside it, which is not there while the list is folded: at 1024 wide three
 * pages lost their bar.
 */
const PAGE_BAND = 48;

/** The boxes a list of filters scrolls in. */
const LISTS = '.studio-rail__body, .gaming-rail';

/**
 * How wide a list's drawing is at the least: rows that begin at the list's own
 * edge (the Gaming Lab's) have this much before their mark.
 */
const BESIDE_THE_ROWS = 10;

/** The room a list's drawing has to end in, under its last row. */
const UNDER_THE_LAST = 24;

/** A page's bar, down to its line, however many rows of keys stand on it. */
const barOf = (bar: Element | null): IPlace | undefined => {
  const place = placeOf(bar);
  return place && bar?.matches(BANDED) ? { ...place, h: PAGE_BAND } : place;
};

/** The seek line is a range in milliseconds (`NowPlayingBar`). */
export const secondsOf = (seek: Element | null): number | undefined => {
  const most = seek instanceof HTMLInputElement ? Number(seek.max) : Number.NaN;
  return most > 0 ? Math.round(most / 1000) : undefined;
};

/** The volume's is one from nothing to all of it. */
export const loudOf = (slider: Element | null): number | undefined =>
  slider instanceof HTMLInputElement && Number(slider.max) > 0
    ? Math.round((100 * Number(slider.value)) / Number(slider.max)) / 100
    : undefined;

const every = (mark: string) => [...document.querySelectorAll(mark)];
/**
 * The one that is laid out: a page that was left stays in the window unseen,
 * and the Mic's list, first in it, was taken for the Gaming Lab's.
 */
const one = (mark: string): Element | null =>
  every(mark).find((element) => element.getClientRects().length > 0) ?? null;

/** Between the last card and the pane's foot, if the pane does not scroll. */
const spareOf = (
  pane: IPlace | undefined,
  foot: IPlace | undefined,
): IPlace | undefined => {
  const cards = every(MARKS.card);
  if (!pane || cards.length === 0) {
    return undefined;
  }
  const under = Math.max(
    ...cards.map((card) => card.getBoundingClientRect().bottom),
  );
  const until = foot?.y ?? pane.y + pane.h;
  return until - under < 1
    ? undefined
    : { x: pane.x, y: round(under), w: pane.w, h: round(until - under) };
};

const isLightWindow = () =>
  document.documentElement.dataset.windowInk === 'dark';

const readList = (): IWindowReading['list'] => {
  const element = one(MARKS.row)?.closest<HTMLElement>(LISTS);
  if (!element) {
    return undefined;
  }
  const inIt = placeIn(element);
  const rows = [...element.querySelectorAll(MARKS.row)].flatMap((row) => {
    const place = inIt(row);
    const says = (word: string) => row.classList.contains(word);
    return place
      ? [{ ...place, isOn: !says('is-off'), isOpen: says('is-active') }]
      : [];
  });
  if (rows.length === 0) {
    return undefined;
  }
  // No further than what the list itself holds, nor by more than a little than
  // its rows: a drawing that counted would keep the list long after they had
  // gone, and one as tall as its box flashed a scrollbar in a window made
  // smaller.
  const last = rows[rows.length - 1];
  const end = Math.max(
    ...[...element.children]
      .filter((child) => !child.classList.contains(LIST_DRAWING))
      .map(inIt)
      .filter(isPlace)
      .map(({ y, h }) => y + h),
  );
  return {
    element,
    places: {
      size: {
        W: Math.max(BESIDE_THE_ROWS, Math.floor(rows[0].x)),
        H: Math.floor(
          Math.min(
            last.y + last.h + UNDER_THE_LAST,
            Math.max(element.clientHeight, end),
          ),
        ),
      },
      isLight: isLightWindow(),
      rows,
    },
  };
};

const readWindow = (): IWindowReading => {
  const pane = placeOf(one(MARKS.pane));
  const seek = one(MARKS.seek);
  const volume = one(MARKS.volume);
  const bar = barOf(one(MARKS.bar));
  const pageBox = paneIn(one(MARKS.centre), '::after');
  return {
    places: {
      size: { W: window.innerWidth, H: window.innerHeight },
      ratio: Math.max(1, window.devicePixelRatio || 1),
      page: document.documentElement.dataset.page ?? '',
      isLight: isLightWindow(),
      title: placeOf(one(MARKS.title)),
      mark: placeOf(one(MARKS.mark)),
      bar,
      centre: placeOf(one(MARKS.centre)),
      pane,
      spare: spareOf(pane, placeOf(one(MARKS.paneFoot))),
      foot: placeOf(one(MARKS.foot)),
      cover: placeOf(one(MARKS.cover)),
      play: placeOf(one(MARKS.play)),
      seek: placeOf(seek),
      wave: placeOf(one(WAVE_DRAWN)),
      seconds: secondsOf(seek),
      volume: placeOf(volume),
      loud: loudOf(volume),
      microphone: placeOf(one(MARKS.microphone)),
      empty: placeOf(one(MARKS.empty)),
      records: placeOf(one(MARKS.records)),
      pad: placeOf(one(MARKS.pad)),
      free: freeOf(one(MARKS.column)),
      graph: placeOf(one(MARKS.graph)),
      pageBox,
      zones: {
        // A theme may make panes of these two as well (`ThemeRails.scss`).
        title: paneIn(one(MARKS.title), '::before'),
        ...(pageBox && partPage(pageBox, bar, placeOf(one(MARKS.list)))),
        side: paneIn(one(MARKS.pane), '::before'),
        player: paneIn(one(MARKS.foot), '::before'),
      },
    },
    list: readList(),
  };
};

const ANY_MARK = Object.values(MARKS).join(', ');

/**
 * Says where everything stands, at once and whenever that has changed
 * (`watchPlaces.ts`).
 */
export const watchWindow = (
  say: (reading: IWindowReading) => void,
): (() => void) => {
  let last = '';
  let lastList: HTMLElement | undefined;
  return watchPlaces(
    {
      within: document.body,
      marks: ANY_MARK,
      volume: MARKS.volume,
      hears: [
        [document.documentElement, ['data-page', 'data-window-ink', 'lang']],
        [document.getElementById('root'), ['class']],
      ],
    },
    () => {
      const reading = readWindow();
      const next = JSON.stringify([reading.places, reading.list?.places]);
      if (next !== last || reading.list?.element !== lastList) {
        last = next;
        lastList = reading.list?.element;
        say(reading);
      }
    },
  );
};
