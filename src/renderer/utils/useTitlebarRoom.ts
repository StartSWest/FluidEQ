/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { RefObject, useLayoutEffect, useSyncExternalStore } from 'react';
import { createTitlebarCentre } from './titlebarCentre';
import { PLACE_SHED_ORDER, watchTitlebarPlaces } from './titlebarPlaces';

/**
 * Whether the titlebar is crowded: whether the creature in its right end
 * leaves the wave too little to be read. Published as `data-crowded` on the
 * bar, which takes her out (`App.scss`).
 *
 * THE WAVE LENDS HER ITS WIDTH (Ivan, 2026-12-20, no pet on a full HD
 * window). She used to leave at the wave's first lost pixel, and at 1920,
 * where the places are written out in words, the wave is short in every
 * language: she was gone from there to 2080 and back at 1600, where the
 * places are glyphs. Her 50px come out of the wave down to a floor: the
 * name's, while the name is in the bar (she goes before it does), and
 * `PET_METER_FLOOR_PX` once it is out. With no wave in the bar she stays
 * for as long as the ends have the room.
 *
 * Ivan, 2026-09-22: "the moment the wave starts narrowing remove help and pet
 * [...] and also hide the 'Your sound' text to make space". Of everything in
 * the bar she says the least — company rather than information — so she may
 * not cost the drawing a pixel. The slogan left with her until it left the
 * bar altogether (2026-10-25, the logo corner: one line, no slogan).
 *
 * MEASURED, NOT WRITTEN DOWN. They used to leave at fixed widths, the slogan
 * at 1560 and the creature at 1280, and the wave was giving ground above both:
 * measured in English it was 22px short at 1561 and 191px short at 1281, with
 * the creature still there. Where it first gives ground depends on the names
 * in the two ends, which is a different width in every language
 * ("Multimedia en línea" against "Online Media").
 *
 * The test. The bar is three tracks, `minmax(max-content, 1fr)` either side
 * of the wave's `auto` one, and the grid grows an `auto` track to its content
 * before it hands a `1fr` track anything beyond its own. So an end with room
 * beside its content means the wave already has all it asks for, and both
 * ends down to their content means the wave has only what was left: then it
 * is the wave's own width that says whether she can stay.
 *
 * Coming back is the same sum the other way: what the ends have spare pays
 * for her first, and the wave the rest. She is taken out of the page while
 * away, because her animations would otherwise go on running unseen, so her
 * width — a fixed 40px box — is remembered from the last time she stood there.
 *
 * AFTER THEM, THE BAR ITSELF RUNS OUT. The window's minimum is 1024, but the
 * page zooms to about twice its size, and from about 650px the bar's ends at
 * their content and the meter at its floor were wider than the window: the
 * minimise, maximise and close buttons went past its right edge. So, in the
 * order Ivan chose (2026-09-28, "shed small things"), the meter goes
 * (`data-shed-meter`), then Help and the compact-player switch
 * (`data-shed-tools`), then the places one at a time (`data-shed` on each,
 * `titlebarPlaces.ts`), and the equaliser's tab, the place on screen and the
 * window's buttons always stay.
 * Before all of them goes the name beside the logo (`data-shed-name`): the
 * broad-pen wordmark (2026-11-26) is about four times the old name's width
 * in a narrow window, and with it in place the meter went from 1000px down —
 * where the logo alone already says what the window is.
 * Neither of the two is lost: the actions menu beside them takes both in
 * while they are away (`useTitlebarToolsShed`). Each goes when the bar runs
 * past its edge and comes back when the ends have room for what it takes
 * back, remembered as it went; the last to go is the first back, and the
 * creature comes back only after both.
 *
 * THE THEME SHOW'S KEY COSTS NOBODY THEIR PLACE (2026-12-22). It stands in
 * the capsule always, 46px with the arrow that says it opens a panel. At
 * 1920, where the places are written out in words, that took the wave from
 * French and Italian, the creature from Spanish, and the camera, Help and the
 * compact-player switch from Russian. So the bar is laid out twice: with the
 * key on the camera's place, exactly as wide with its arrow in it
 * (`data-show-tight`: the camera in the actions menu), then whole; and it
 * stays whole only where nothing is gone from the bar that the first had.
 */

/** An end with less room than this beside its content has none to give. */
const NO_ROOM_PX = 0.5;

/**
 * Room wanted beyond an exact fit before anything comes back. Without it, a
 * window on the boundary lays out one way, measures as the other, and flips.
 */
const COMEBACK_MARGIN_PX = 1;

/**
 * Narrowest the meter is left for the name beside the logo, px. Below it the
 * name goes: measured in the harness, keeping it held the meter at 144px at
 * 1100 and 154px at 1280, a drawing too short to read, while the logo alone
 * still says what the window is.
 */
export const NAME_METER_FLOOR_PX = 300;

/** Narrowest the wave is left for the creature once the name is out, px. */
export const PET_METER_FLOOR_PX = 120;

/** A wave switched off leaves a hairline in its track, which is no wave. */
const DRAWN_METER_PX = 2;

export interface ITitlebarRoom {
  /** How much wider each end's track is than its content, px. */
  leftSpare: number;
  rightSpare: number;
  /** The wave's width now, px; nothing when it is not in the bar. */
  meter: number;
  /** Whether the name is beside the logo: the wave then keeps the name's floor. */
  isNamed: boolean;
  /** How far the bar's contents run past its padding box, px. */
  overrun: number;
  /** What the creature would take back, px: her width and her gap. */
  comeback: number;
}

/** The decision alone, apart from the page it is measured on. */
export const isTitlebarCrowded = (
  wasCrowded: boolean,
  { leftSpare, rightSpare, meter, isNamed, overrun, comeback }: ITitlebarRoom,
): boolean => {
  const spare = leftSpare + rightSpare;
  const hasMeter = meter >= DRAWN_METER_PX;
  const floor = isNamed ? NAME_METER_FLOOR_PX : PET_METER_FLOOR_PX;
  if (wasCrowded) {
    const lent = comeback + COMEBACK_MARGIN_PX - spare;
    return lent > 0 && !(hasMeter && meter - lent >= floor);
  }
  const isWaveShort = leftSpare < NO_ROOM_PX && rightSpare < NO_ROOM_PX;
  return overrun > NO_ROOM_PX || (hasMeter && isWaveShort && meter < floor);
};

export interface ITitlebarFit {
  /** How far the bar's contents run past its padding box, px. */
  overrun: number;
  /** How much wider the two ends' tracks are than their content, px. */
  spare: number;
  /** What coming back would take, px, remembered as it went. */
  takesBack: number;
}

/** One of the bar's own parts: whether it is out, given how the bar fits. */
export const isShedFromTitlebar = (
  wasShed: boolean,
  { overrun, spare, takesBack }: ITitlebarFit,
): boolean =>
  wasShed ? spare < takesBack + COMEBACK_MARGIN_PX : overrun > NO_ROOM_PX;

export interface ITitlebarNameRoom {
  /** The meter's width now, px; with the name out, as it stands without it. */
  meter: number;
  /** What the meter would give up for the name to come back, px. */
  cost: number;
  /** How far the bar's contents run past its padding box, px. */
  overrun: number;
}

/** Whether the name beside the logo is out, given the meter's room. */
export const isNameShedFromTitlebar = (
  wasShed: boolean,
  { meter, cost, overrun }: ITitlebarNameRoom,
): boolean =>
  wasShed
    ? meter - cost < NAME_METER_FLOOR_PX + COMEBACK_MARGIN_PX
    : overrun > NO_ROOM_PX || meter < NAME_METER_FLOOR_PX;

// Whether Help and the compact-player switch are out of the bar, for the
// actions menu to take them in. A store and not a prop: the bar decides it
// in a layout effect by writing an attribute, never through React state, so
// the rest of the shell is not rendered again for it.
let toolsShed = false;
const toolsShedListeners = new Set<() => void>();
const setToolsShed = (next: boolean) => {
  if (next !== toolsShed) {
    toolsShed = next;
    toolsShedListeners.forEach((listener) => listener());
  }
};
const subscribeToolsShed = (listener: () => void) => {
  toolsShedListeners.add(listener);
  return () => {
    toolsShedListeners.delete(listener);
  };
};

/** True while Help and the compact-player switch are out of the titlebar. */
export const useTitlebarToolsShed = () =>
  useSyncExternalStore(subscribeToolsShed, () => toolsShed);

// Whether the camera is out of the bar, for the actions menu to take it in.
let cameraShed = false;
const cameraShedListeners = new Set<() => void>();
const setCameraShed = (next: boolean) => {
  if (next !== cameraShed) {
    cameraShed = next;
    cameraShedListeners.forEach((listener) => listener());
  }
};
const subscribeCameraShed = (listener: () => void) => {
  cameraShedListeners.add(listener);
  return () => {
    cameraShedListeners.delete(listener);
  };
};

/** True while the camera is out of the titlebar. */
export const useTitlebarCameraShed = () =>
  useSyncExternalStore(subscribeCameraShed, () => cameraShed);

const gapOf = (element: HTMLElement) =>
  Number.parseFloat(getComputedStyle(element).columnGap) || 0;

/**
 * How far a part reaches outside its end, px: its negative margins. The
 * window's three buttons stand in the bar's own padding, flush with the
 * window's edge, and that much of them takes nothing from the end.
 */
const reachOf = (part: HTMLElement) => {
  const style = getComputedStyle(part);
  return (
    Math.min(0, Number.parseFloat(style.marginLeft) || 0) +
    Math.min(0, Number.parseFloat(style.marginRight) || 0)
  );
};

/**
 * What an end's parts take side by side: every part in the flow and its gaps,
 * without the elastic `auto` margin between them — which is the room.
 */
const contentWidth = (end: HTMLElement) => {
  const parts = Array.from(end.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      child.offsetWidth > 0 &&
      getComputedStyle(child).position !== 'absolute',
  );
  const widths = parts.reduce(
    (total, part) => total + part.getBoundingClientRect().width + reachOf(part),
    0,
  );
  return widths + Math.max(0, parts.length - 1) * gapOf(end);
};

const spareIn = (end: HTMLElement) =>
  end.getBoundingClientRect().width - contentWidth(end);

/** A change the ends are measured again for: anything outside a menu. */
const MENU = '[role="menu"]';
const movesAnEnd = (record: MutationRecord) => {
  const element =
    record.target instanceof Element
      ? record.target
      : record.target.parentElement;
  return !element?.closest(MENU);
};

/** What the bar says of itself as its own parts go, in the order they go. */
const SHED_ATTRIBUTES = [
  'data-crowded',
  'data-shed-name',
  'data-shed-meter',
  'data-shed-tools',
] as const;

/**
 * Watch the bar and keep `data-crowded` true to it. Returns the teardown.
 *
 * The bar is observed for size and the ends for what is in them, never the
 * ends for size: they are grid tracks, and every decision here moves them, so
 * a `ResizeObserver` on them would be answering its own writes — the loop
 * Chromium reports as undelivered notifications. The bar's width is the
 * window's and nothing in it. Their contents change by text (the language,
 * the media tab's one-word name), by children (the creature leaves while the
 * chrome idles) and by class (a tab chosen); `style` is left out, because the
 * creature's level is written there twenty times a second.
 *
 * Nothing inside an open menu counts. The actions menu and Help open inside
 * the right end, out of the flow, so what changes in them changes no end's
 * width — but every step of the menu's Brightness slider rewrote its
 * percentage and restyled its row, and each of those measured the bar: five
 * reads of the layout a step, on a window whose style had just been changed
 * everywhere, which was most of what held the slider to 20 frames a second.
 * A menu opening or closing is a child added to or taken from something
 * outside it, and is still measured.
 */
export const watchTitlebarRoom = (
  bar: HTMLElement,
  left: HTMLElement,
  right: HTMLElement,
): (() => void) => {
  let petWidth = 0;
  const pet = () => right.querySelector<HTMLElement>(':scope > .support-pet');

  const comeback = () => (pet() && petWidth > 0 ? petWidth + gapOf(right) : 0);
  /**
   * What she holds now, which whatever outranks her counts as its own on the
   * way back: the bar is then the same at a width whichever way the window
   * was dragged to it.
   */
  const held = () => (bar.hasAttribute('data-crowded') ? 0 : comeback());

  // The bar's own parts, in the order they go.
  const name = () =>
    left.querySelector<HTMLElement>(
      '.workspace-header__identity > .header-wordmark',
    );
  const meter = () => bar.querySelector<HTMLElement>(':scope > .titlebar-nav');
  // The camera with them, as `data-shed-tools` takes it: left out of the sum,
  // there was a width where they came back to a bar without room for it, went
  // again, and were left standing past its edge.
  const tools = () =>
    Array.from(
      right.querySelectorAll<HTMLElement>(
        '.titlebar-instrument > :is(.help-menu, .window-mode-switch, .capture-key, .theme-show)',
      ),
    );
  // What each would take back, measured the moment it went: the name and the
  // gap beside it, the meter at its floor and the gap its track stood in, the
  // two tools and their gaps.
  const meterWidth = () => meter()?.getBoundingClientRect().width ?? 0;
  let nameBack = 0;
  let meterBack = 0;
  let toolsBack = 0;
  const places = watchTitlebarPlaces(bar);

  /** How far the right end runs past the bar's padding box, px. */
  const overrun = () => {
    const edge =
      bar.getBoundingClientRect().right -
      (Number.parseFloat(getComputedStyle(bar).paddingRight) || 0);
    return Math.max(0, right.getBoundingClientRect().right - edge);
  };
  const fit = (takesBack: number): ITitlebarFit => ({
    overrun: overrun(),
    spare: spareIn(left) + spareIn(right),
    takesBack,
  });

  /**
   * The bar's own parts, last out first back; true when it changed the bar.
   * Undefined when neither is out and the bar still fits with the meter,
   * which leaves the creature to the decision below.
   */
  const shed = (): boolean | undefined => {
    if (bar.hasAttribute('data-shed-tools')) {
      // The places go after Help and the switch and come back before them.
      if (places.isAnyShed() || isShedFromTitlebar(false, fit(0))) {
        const changed = places.step({
          overruns: isShedFromTitlebar(false, fit(0)),
          hasRoomFor: (width) => !isShedFromTitlebar(true, fit(width)),
        });
        if (changed || places.isAnyShed()) {
          return changed;
        }
      }
      if (isShedFromTitlebar(true, fit(toolsBack))) {
        return false;
      }
      bar.removeAttribute('data-shed-tools');
      setToolsShed(false);
      return true;
    }
    if (bar.hasAttribute('data-shed-meter')) {
      if (!isShedFromTitlebar(true, fit(meterBack - held()))) {
        bar.removeAttribute('data-shed-meter');
        return true;
      }
      // She stays while there is room without the meter, and goes before Help.
      if (held() > 0 || !isShedFromTitlebar(false, fit(0))) {
        return undefined;
      }
      toolsBack = tools().reduce(
        (total, tool) =>
          total +
          tool.getBoundingClientRect().width +
          (tool.parentElement ? gapOf(tool.parentElement) : 0),
        0,
      );
      bar.setAttribute('data-shed-tools', '');
      setToolsShed(true);
      return true;
    }
    const shedMeter = () => {
      meterBack = (meter()?.getBoundingClientRect().width ?? 0) + gapOf(bar);
      bar.setAttribute('data-shed-meter', '');
      return true;
    };
    if (bar.hasAttribute('data-shed-name')) {
      // The tracks are equal, so the name costs the meter twice whatever of
      // it the left end's spare room cannot hold.
      const back = {
        meter: meterWidth() + held(),
        cost: 2 * Math.max(0, nameBack - spareIn(left)),
        overrun: overrun(),
      };
      if (!isNameShedFromTitlebar(true, back)) {
        bar.removeAttribute('data-shed-name');
        return true;
      }
      return held() === 0 && isShedFromTitlebar(false, fit(0))
        ? shedMeter()
        : undefined;
    }
    const named = name();
    const room = { meter: meterWidth(), cost: 0, overrun: overrun() };
    if (
      bar.hasAttribute('data-crowded') &&
      named &&
      named.offsetWidth > 0 &&
      isNameShedFromTitlebar(false, room)
    ) {
      const identity = named.parentElement;
      nameBack =
        named.getBoundingClientRect().width + (identity ? gapOf(identity) : 0);
      bar.setAttribute('data-shed-name', '');
      return true;
    }
    if (bar.hasAttribute('data-crowded') && isShedFromTitlebar(false, fit(0))) {
      return shedMeter();
    }
    return undefined;
  };

  /** One decision; true when it changed the bar. */
  const decide = () => {
    const shedding = shed();
    if (shedding !== undefined) {
      return shedding;
    }
    const wasCrowded = bar.hasAttribute('data-crowded');
    if (!wasCrowded) {
      petWidth = pet()?.getBoundingClientRect().width || petWidth;
    }
    const crowded = isTitlebarCrowded(wasCrowded, {
      leftSpare: spareIn(left),
      rightSpare: spareIn(right),
      meter: bar.hasAttribute('data-shed-meter') ? 0 : meterWidth(),
      isNamed: Boolean(name()) && !bar.hasAttribute('data-shed-name'),
      overrun: overrun(),
      comeback: wasCrowded ? comeback() : 0,
    });
    if (crowded === wasCrowded) {
      return false;
    }
    bar.toggleAttribute('data-crowded', crowded);
    return true;
  };

  // Settled before anything is painted: each decision is read straight back
  // off the layout it produced, so a creature met for the first time while
  // the bar is crowded — whose width was not yet known — can come back and
  // go again in the same frame, and a window that opens at its narrowest
  // sheds every step before its first frame. The longest run is the creature,
  // the name, the meter, the tools and every place, and the place on screen
  // coming back first; the bound is one more than that.
  const rounds = 4 + PLACE_SHED_ORDER.length + 2;
  const settle = () => {
    for (let round = 0; round < rounds; round += 1) {
      if (!decide()) {
        return;
      }
    }
  };

  /** What the bar has let go of as it stands, by name. */
  const gone = () => [
    ...SHED_ATTRIBUTES.filter((attribute) => bar.hasAttribute(attribute)),
    ...(meterWidth() < PET_METER_FLOOR_PX ? ['meter'] : []),
    ...(places.isAnyShed() ? ['places'] : []),
  ];

  // Tried again only when what decides it has changed, the bar's width or the
  // words on it: a tab chosen changes neither, and each trial can take the
  // creature out and back, which starts her over.
  let triedWith: string | undefined;
  const words = () =>
    Array.from(bar.querySelectorAll('.workspace-tab'))
      .map((tab) => tab.textContent ?? '')
      .join('|');
  const centre = createTitlebarCentre(bar);
  const measure = () => {
    // Every decision below is about ends as wide as what they hold.
    centre.release();
    const ends = () => ({
      left: contentWidth(left),
      right: contentWidth(right),
    });
    if (meterWidth() >= DRAWN_METER_PX) {
      centre.spendWords(ends);
    }
    const key = right.querySelector('.titlebar-instrument > .theme-show');
    const tryWith = key ? `${bar.clientWidth}|${words()}` : undefined;
    if (tryWith === triedWith) {
      settle();
    } else if (tryWith === undefined) {
      bar.removeAttribute('data-show-tight');
      settle();
    } else {
      bar.setAttribute('data-show-tight', '');
      settle();
      const before = gone();
      bar.removeAttribute('data-show-tight');
      settle();
      if (gone().some((part) => !before.includes(part))) {
        bar.setAttribute('data-show-tight', '');
        // Back to what the tight bar had, and not worked out from what the
        // whole one let go of: that asks for room for the arrow as well, which
        // the tight bar draws in the key's own place, and Help stayed away.
        SHED_ATTRIBUTES.filter((part) => !before.includes(part)).forEach(
          (part) => bar.removeAttribute(part),
        );
        setToolsShed(bar.hasAttribute('data-shed-tools'));
        settle();
      }
    }
    triedWith = tryWith;
    // Then the wave is stood in the middle, where there is one in the bar.
    const areToolsLent = meterWidth() >= DRAWN_METER_PX && centre.settle(ends);
    const areToolsOut = areToolsLent || bar.hasAttribute('data-shed-tools');
    setToolsShed(areToolsOut);
    setCameraShed(areToolsOut || bar.hasAttribute('data-show-tight'));
  };

  measure();
  const size = new ResizeObserver(measure);
  size.observe(bar);
  const contents = new MutationObserver((records) => {
    if (records.some(movesAnEnd)) {
      measure();
    }
  });
  [left, right].forEach((end) =>
    contents.observe(end, {
      characterData: true,
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    }),
  );
  return () => {
    size.disconnect();
    contents.disconnect();
    SHED_ATTRIBUTES.forEach((part) => bar.removeAttribute(part));
    bar.removeAttribute('data-show-tight');
    centre.release();
    setToolsShed(false);
    setCameraShed(false);
    places.reset();
  };
};

export const useTitlebarRoom = (
  header: RefObject<HTMLElement | null>,
  left: RefObject<HTMLElement | null>,
  right: RefObject<HTMLElement | null>,
) => {
  // A layout effect, so the first decision is made before the first paint
  // and a narrow window never shows the creature for a frame.
  useLayoutEffect(() => {
    const bar = header.current;
    // `ResizeObserver` is absent in the jsdom the titlebar's tests run under —
    // see `useTransportStrip` for the same guard — so this is a no-op there
    // rather than something to mock.
    if (
      !bar ||
      !left.current ||
      !right.current ||
      typeof ResizeObserver === 'undefined'
    ) {
      return undefined;
    }
    return watchTitlebarRoom(bar, left.current, right.current);
  }, [header, left, right]);
};

export default useTitlebarRoom;
