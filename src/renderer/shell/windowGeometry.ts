/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How a place in the window is measured (`windowPlaces.ts`): what is seen of a
 * thing, where it comes to rest, and how a page's pane is parted.
 */

export interface IPlace {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The zones a panel is laid behind, each to its edge (`WindowPanels.tsx`). */
export type TPlacedZone =
  'title' | 'bar' | 'list' | 'centre' | 'queue' | 'side' | 'player';
export type TZonePlaces = Partial<Record<TPlacedZone, IPlace>>;

export const round = (value: number) => Math.round(value * 2) / 2;

export const placeOf = (
  element: Element | null | undefined,
): IPlace | undefined => {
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

/**
 * The pane a frame draws in a box: its layer's own insets, which are the
 * frame's gaps (`ThemeFrame.scss`), and the whole box where there is no layer.
 */
export const paneIn = (
  box: Element | null,
  layer: string,
): IPlace | undefined => {
  const place = placeOf(box);
  if (!box || !place) {
    return undefined;
  }
  const { content, top, right, bottom, left } = getComputedStyle(box, layer);
  const [t, r, b, l] = [top, right, bottom, left].map(Number.parseFloat);
  return content === 'none' || ![t, r, b, l].every(Number.isFinite)
    ? place
    : {
        x: round(place.x + l),
        y: round(place.y + t),
        w: round(place.w - l - r),
        h: round(place.h - t - b),
      };
};

/** A column beside a page's bar is at least this wide; less is its rounding. */
const BESIDE_A_BAR = 24;

/**
 * The page's pane, parted: its bar from one side to the other, since nothing
 * is parted behind a bar; its list under that, and the centre in what is left.
 * A column that stands beside the bar and not under it, the Library's queue,
 * is a part from top to foot: the bar's line ran behind its song's name.
 */
export const partPage = (
  page: IPlace,
  bar: IPlace | undefined,
  list: IPlace | undefined,
): TZonePlaces => {
  const foot = page.y + page.h;
  const end = page.x + page.w;
  const barEnd = bar ? bar.x + bar.w : end;
  const right = end - barEnd < BESIDE_A_BAR ? end : barEnd;
  const under = bar ? Math.max(page.y, bar.y + bar.h) : page.y;
  const beside = list ? Math.max(page.x, list.x + list.w) : page.x;
  const whole = {
    bar: { x: page.x, y: page.y, w: right - page.x, h: under - page.y },
    list: { x: page.x, y: under, w: beside - page.x, h: foot - under },
    centre: { x: beside, y: under, w: right - beside, h: foot - under },
    queue: { x: right, y: page.y, w: end - right, h: page.h },
  };
  return Object.fromEntries(
    Object.entries(whole).filter(([, { w, h }]) => w >= 1 && h >= 1),
  );
};

/**
 * Where an element is laid out, from the page's corner: where it comes to rest,
 * whatever moves it now. A page's rows and parts rise into place as it opens,
 * and read by what is seen of them they were drawn for 8px too low, with
 * nothing to say so once they had risen.
 */
export const laidOut = (element: HTMLElement): { x: number; y: number } => {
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
export const placeIn = (box: HTMLElement) => {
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

export const isPlace = (place: IPlace | undefined): place is IPlace =>
  place !== undefined;

/** Where the parts of a page's column stand furthest apart. */
export const freeOf = (column: Element | null): IPlace | undefined => {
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
