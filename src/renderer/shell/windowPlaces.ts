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

export interface IPlace {
  x: number;
  y: number;
  w: number;
  h: number;
}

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
  /** The box the song's wave stands in, over that line. */
  wave?: IPlace;
  /** How long the song is, for the line it is measured along. */
  seconds?: number;
  /** The microphone the Karaoke page has a photograph of. */
  microphone?: IPlace;
  /** What a page with nothing in it yet says, in its middle. */
  empty?: IPlace;
  /** The tallest room a page leaves between its own parts. */
  free?: IPlace;
  /** The response graph, when it is shown over the bands. */
  graph?: IPlace;
}

/** A row of a page's list of filters, and whether what it names is on. */
export interface IListRow extends IPlace {
  isOn: boolean;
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

/** Where the list's drawing is put; its own last child (`WindowDrawing.tsx`). */
export const LIST_DRAWING = 'window-drawing__list';

/** Every element a place is read from: what is watched for a change of size. */
const MARKS = {
  title: '.window-titlebar',
  mark: '.brand-mark',
  bar: ':is(.dsp-studio__bar, .center-head, .library-main, .mic-page__main, .gaming-lab__main, .remote-audio__bar, .video-browser__bar)',
  row: '.dsp-rail-row',
  centre: '.center-workspace',
  // Opened over the page it stands on a ground of its own.
  pane: '.right-content.is-shown:not(.is-open) > .right-content__panel',
  card: '.right-content.is-shown .sidebar-section',
  paneFoot: '.right-content.is-shown .right-content__footer',
  foot: '.now-playing-bar:not(.is-floating)',
  cover: '.now-playing-bar .library-cover-art',
  play: '.now-playing-bar__play',
  seek: '.now-playing-bar__seek',
  wave: '.now-playing-bar .seek-wave',
  microphone: '.karaoke-workspace__microphone-art',
  empty: '.mic-empty',
  // Pages that are a column of parts, one under another.
  column: ':is(.remote-audio__body, .gaming-sheet, .autoeq-panel)',
  part: ':is(.remote-audio__body, .gaming-sheet, .autoeq-panel) > *',
  graph: '.graph-plot',
} as const;

/** The pages whose bar is a band across the head of the page, drawn by it. */
const BANDED = '.library-main, .mic-page__main, .gaming-lab__main';

/** The boxes a list of filters scrolls in. */
const LISTS = '.studio-rail__body, .gaming-rail';

/**
 * How wide a list's drawing is at the least: rows that begin at the list's own
 * edge (the Gaming Lab's) have this much before their mark.
 */
const BESIDE_THE_ROWS = 10;

/** The room a list's drawing has to end in, under its last row. */
const UNDER_THE_LAST = 24;

const round = (value: number) => Math.round(value * 2) / 2;

const placeOf = (element: Element | null | undefined): IPlace | undefined => {
  const box = element?.getBoundingClientRect();
  return !box || box.width < 1 || box.height < 1
    ? undefined
    : {
        x: round(box.x),
        y: round(box.y),
        w: round(box.width),
        h: round(box.height),
      };
};

/** A page's bar, down to its line, however many rows of keys stand on it. */
const barOf = (bar: Element | null): IPlace | undefined => {
  const place = placeOf(bar);
  if (!bar || !place || !bar.matches(BANDED)) {
    return place;
  }
  const band = Number.parseFloat(getComputedStyle(bar, '::before').height);
  return Number.isFinite(band) ? { ...place, h: round(band) } : undefined;
};

/** The seek line is a range in milliseconds (`NowPlayingBar`). */
const secondsOf = (seek: Element | null): number | undefined => {
  const most = seek instanceof HTMLInputElement ? Number(seek.max) : Number.NaN;
  return most > 0 ? Math.round(most / 1000) : undefined;
};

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

/**
 * Where an element is laid out, from the page's corner: where it comes to rest,
 * whatever moves it now. A page's rows and parts rise into place as it opens,
 * and read by what is seen of them they were drawn for 8px too low, with
 * nothing to say so once they had risen.
 */
const laidOut = (element: HTMLElement): { x: number; y: number } => {
  let x = 0;
  let y = 0;
  let at: Element | null = element;
  while (at instanceof HTMLElement) {
    x += at.offsetLeft + (at === element ? 0 : at.clientLeft);
    y += at.offsetTop + (at === element ? 0 : at.clientTop);
    at = at.offsetParent;
  }
  return { x, y };
};

/** An element's place in a box, from the corner of what the box holds. */
const placeIn = (box: HTMLElement) => {
  const corner = laidOut(box);
  return (element: Element): IPlace | undefined => {
    if (!(element instanceof HTMLElement) || element.offsetHeight < 1) {
      return undefined;
    }
    const { x, y } = laidOut(element);
    return {
      x: x - corner.x - box.clientLeft,
      y: y - corner.y - box.clientTop,
      w: element.offsetWidth,
      h: element.offsetHeight,
    };
  };
};

const isPlace = (place: IPlace | undefined): place is IPlace =>
  place !== undefined;

/** Where the parts of a page's column stand furthest apart. */
const freeOf = (column: Element | null): IPlace | undefined => {
  const whole = placeOf(column);
  // One that scrolls has no room of its own: what is drawn would lie under
  // its words.
  if (
    !(column instanceof HTMLElement) ||
    !whole ||
    column.scrollHeight > column.clientHeight + 1
  ) {
    return undefined;
  }
  const parts = [...column.children]
    .map(placeIn(column))
    .filter(isPlace)
    .sort((a, b) => a.y - b.y);
  return parts.reduce<IPlace | undefined>((most, part, index) => {
    const under = part.y + part.h;
    const h = (parts[index + 1]?.y ?? whole.h) - under;
    return h > (most?.h ?? 0)
      ? { x: whole.x, y: whole.y + under, w: whole.w, h }
      : most;
  }, undefined);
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
    return place ? [{ ...place, isOn: !row.classList.contains('is-off') }] : [];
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
  return {
    places: {
      size: { W: window.innerWidth, H: window.innerHeight },
      ratio: Math.max(1, window.devicePixelRatio || 1),
      page: document.documentElement.dataset.page ?? '',
      isLight: isLightWindow(),
      title: placeOf(one(MARKS.title)),
      mark: placeOf(one(MARKS.mark)),
      bar: barOf(one(MARKS.bar)),
      centre: placeOf(one(MARKS.centre)),
      pane,
      spare: spareOf(pane, placeOf(one(MARKS.paneFoot))),
      foot: placeOf(one(MARKS.foot)),
      cover: placeOf(one(MARKS.cover)),
      play: placeOf(one(MARKS.play)),
      seek: placeOf(seek),
      wave: placeOf(one(MARKS.wave)),
      seconds: secondsOf(seek),
      microphone: placeOf(one(MARKS.microphone)),
      empty: placeOf(one(MARKS.empty)),
      free: freeOf(one(MARKS.column)),
      graph: placeOf(one(MARKS.graph)),
    },
    list: readList(),
  };
};

const ANY_MARK = Object.values(MARKS).join(', ');

/** Whether a part of the page is, or holds, one of them. */
const isMarked = (node: EventTarget | null): boolean =>
  node instanceof Element &&
  (node.matches(ANY_MARK) || node.querySelector(ANY_MARK) !== null);

/** What moves a thing when it changes: a key's own light does not. */
const MOVES =
  /^(width|height|(min|max)-|grid-template|transform|translate|margin|padding|flex|top|right|bottom|left|inset)/;

/**
 * Says where everything stands, at once and whenever that has changed: a page
 * opened, a row switched, a pane folded, the window sized, another song. Never
 * on a clock, and never for what only plays: at most once a frame, and nothing
 * is read while none of these happens.
 */
export const watchWindow = (
  say: (reading: IWindowReading) => void,
): (() => void) => {
  let frame = 0;
  let last = '';
  let lastList: HTMLElement | undefined;
  const seen = new Set<Element>();
  const look = () => {
    frame = 0;
    const now = new Set(every(ANY_MARK));
    seen.forEach((element) => {
      if (!now.has(element)) {
        sizes.unobserve(element);
        seen.delete(element);
      }
    });
    now.forEach((element) => {
      if (!seen.has(element)) {
        sizes.observe(element);
        // A row says by its class that it was switched, whoever did it: a
        // hand, a preset, another window.
        marks.observe(element, { attributeFilter: ['class'] });
        seen.add(element);
      }
    });
    const reading = readWindow();
    const next = JSON.stringify([reading.places, reading.list?.places]);
    if (next !== last || reading.list?.element !== lastList) {
      last = next;
      lastList = reading.list?.element;
      say(reading);
    }
  };
  const soon = () => {
    frame ||= requestAnimationFrame(look);
  };
  const sizes = new ResizeObserver(soon);
  const parts = new MutationObserver((changes) => {
    if (
      changes.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(isMarked),
      )
    ) {
      soon();
    }
  });
  const marks = new MutationObserver(soon);
  parts.observe(document.body, { childList: true, subtree: true });
  marks.observe(document.documentElement, {
    attributeFilter: ['data-page', 'data-window-ink', 'lang'],
  });
  // Another song is another length on the same line.
  marks.observe(document.body, { attributeFilter: ['max'], subtree: true });
  const shell = document.getElementById('root');
  if (shell) {
    marks.observe(shell, { attributeFilter: ['class'] });
  }
  const abort = new AbortController();
  const heard = { signal: abort.signal, capture: true, passive: true };
  // A card or a pane that opens says so by the end of its own movement.
  document.addEventListener(
    'transitionend',
    ({ propertyName }) => {
      if (MOVES.test(propertyName)) {
        soon();
      }
    },
    heard,
  );
  window.addEventListener('resize', soon, heard);
  look();
  return () => {
    cancelAnimationFrame(frame);
    abort.abort();
    sizes.disconnect();
    parts.disconnect();
    marks.disconnect();
  };
};
