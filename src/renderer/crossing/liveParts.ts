/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { joinSound } from '../graph/listening/soundLine';

/**
 * THE WINDOW'S MOVING PARTS GO ON WHILE ONE THEME TAKES ANOTHER'S PLACE (Ivan,
 * 2026-12-25: "el grafico se para por un segundo cuando cambia quiero que sea
 * fluido no se pare y sea real").
 *
 * Two things stood still. The page is held while a theme goes on, 270 to 510 ms
 * in the running window, and each part was told its frames by the page. And the
 * window that leaves is a still picture for the whole of the sweep, 760 ms.
 *
 * Each of these parts is drawn on a canvas by a thread of its own, and such a
 * canvas goes on reaching the screen while the page is held (measured in this
 * Electron, 150: a picture every frame through half a second of it). So from
 * shortly before a change until just after it each hears the sound itself
 * (`soundLine.ts`), and one whose look is leaving is not let go: its canvas is
 * laid over its place in the old picture and goes on until the edge has passed.
 */

export interface ILivePart {
  /** The box its canvas fills. */
  host: () => HTMLElement | null;
  hear: (port: MessagePort) => void;
  deafen: () => void;
}

export interface IStagedPart {
  /**
   * Another look's part stands there now. During a crossing this one goes on
   * where it stood, moved by `moveTo` with its canvas as it is; without one,
   * or where it was not seen, it is let go at once.
   */
  retire: (moveTo: (host: HTMLElement) => void, letGo: () => void) => void;
}

/** Where a part stood as the window before was captured, and how. */
interface IPlace {
  name: string;
  box: DOMRect;
  look: Partial<CSSStyleDeclaration>;
}

interface ICrossing {
  places: Map<HTMLElement, IPlace>;
  named: HTMLElement[];
  layer: HTMLElement;
  leaving: (() => void)[];
}

/** By the part, how it stops hearing. */
const parts = new Map<ILivePart, (() => void) | undefined>();
/** What they hear for themselves for, while there is anything. */
type TReason = 'rehearsal' | 'crossing';
const reasons = new Set<TReason>();
let crossing: ICrossing | undefined;

const startHearing = (part: ILivePart) => {
  const joined = joinSound();
  if (joined) {
    part.hear(joined.port);
  }
  parts.set(part, joined?.leave);
};

/** Every part by its own ears, from shortly before the page is held. */
export const hearAlone = (reason: TReason) => {
  const isNews = reasons.size === 0;
  reasons.add(reason);
  if (isNews) {
    [...parts.keys()].forEach(startHearing);
  }
};

/** The page tells them again, once there is no other reason. */
export const hearWithPage = (reason: TReason) => {
  if (reasons.delete(reason) && reasons.size === 0) {
    parts.forEach((leave, part) => {
      if (leave) {
        leave();
        part.deafen();
      }
      parts.set(part, undefined);
    });
  }
};

const LEAVING_CLASS = 'theme-leaves';

const nameIt = (element: HTMLElement, name: string, kind: string) => {
  const { style } = element;
  style.setProperty('view-transition-name', name);
  style.setProperty('view-transition-class', `${LEAVING_CLASS} ${kind}`);
};

const unname = ({ style }: HTMLElement) => {
  style.removeProperty('view-transition-name');
  style.removeProperty('view-transition-class');
};

const isSeen = ({ width, height }: DOMRect) => width > 0 && height > 0;

const overlap = (one: DOMRect, other: DOMRect) =>
  one.left < other.right &&
  other.left < one.right &&
  one.top < other.bottom &&
  other.top < one.bottom;

const levelOf = (element: Element) =>
  Number.parseInt(getComputedStyle(element).zIndex, 10) || 0;

/**
 * What the window paints over a part: its names and its nodes, a panel open in
 * front of it. The part is lifted out of the old picture to go on by itself,
 * and these have to stay over it.
 */
const paintedOver = (host: HTMLElement, box: DOMRect): HTMLElement[] => {
  const over: HTMLElement[] = [];
  let at: HTMLElement | null = host;
  while (at && at !== document.body) {
    const mine: HTMLElement = at;
    const level = levelOf(mine);
    const siblings = [...(mine.parentElement?.children ?? [])];
    const place = siblings.indexOf(mine);
    siblings.forEach((each, index) => {
      if (
        each !== mine &&
        each instanceof Element &&
        'style' in each &&
        overlap(each.getBoundingClientRect(), box)
      ) {
        const other = levelOf(each);
        if (other > level || (other === level && index > place)) {
          over.push(each as HTMLElement);
        }
      }
    });
    at = mine.parentElement;
  }
  return over;
};

/** What its canvas is seen through, which it takes with it. */
const lookOf = (host: HTMLElement): IPlace['look'] => {
  const { borderRadius, opacity, filter, mixBlendMode, transform } =
    getComputedStyle(host);
  const reflect = getComputedStyle(host).getPropertyValue(
    '-webkit-box-reflect',
  );
  return {
    borderRadius,
    opacity,
    filter,
    mixBlendMode,
    // Its box is where it is seen; turned over, it is turned over in it.
    ...(transform.startsWith('matrix') && new DOMMatrixReadOnly(transform).d < 0
      ? { transform: 'scaleY(-1)' }
      : {}),
    ...(reflect && reflect !== 'none' ? { webkitBoxReflect: reflect } : {}),
  };
};

/** The window is about to be captured, and to go on in another theme. */
export const beginCrossing = () => {
  hearAlone('crossing');
  const layer = document.createElement('div');
  layer.className = 'leaving-parts';
  layer.setAttribute('aria-hidden', 'true');
  const mine: ICrossing = {
    places: new Map(),
    named: [],
    layer,
    leaving: [],
  };
  crossing = mine;
  // All of it read before any of it is written.
  const seen = [...parts.keys()].flatMap((part) => {
    const host = part.host();
    const box = host?.getBoundingClientRect();
    return host && box && isSeen(box)
      ? [{ host, box, look: lookOf(host), over: paintedOver(host, box) }]
      : [];
  });
  const hosts = new Set(seen.map(({ host }) => host));
  seen.forEach(({ host, box, look }, index) => {
    const name = `theme-leaves-${index}`;
    mine.places.set(host, { name, box, look });
    mine.named.push(host);
    nameIt(host, name, 'is-part');
  });
  new Set(seen.flatMap(({ over }) => over)).forEach((each) => {
    if (!hosts.has(each)) {
      nameIt(each, `theme-leaves-${mine.named.length}`, 'is-over');
      mine.named.push(each);
    }
  });
};

/** Captured: the names are the leaving parts' own from here on. */
export const openCrossing = () => {
  if (crossing) {
    crossing.named.forEach(unname);
    crossing.named = [];
    document.body.append(crossing.layer);
  }
};

/** Whether a change is being made that nobody sees yet. */
export const isCrossing = () => crossing !== undefined;

export const endCrossing = () => {
  const over = crossing;
  if (!over) {
    return;
  }
  over.named.forEach(unname);
  over.leaving.forEach((letGo) => letGo());
  over.layer.remove();
  crossing = undefined;
  // The page is held once more as the transition's own styles go; by the
  // second frame it keeps the music's time again.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!crossing) {
        hearWithPage('crossing');
      }
    }),
  );
};

/** A part on the page, for as long as it is. */
export const stagePart = (part: ILivePart): IStagedPart => {
  parts.set(part, undefined);
  if (reasons.size > 0) {
    startHearing(part);
  }
  let place: HTMLElement | null = part.host();
  return {
    retire: (moveTo, letGo) => {
      place = part.host() ?? place;
      const leave = parts.get(part);
      parts.delete(part);
      const end = () => {
        leave?.();
        letGo();
      };
      const stood = place ? crossing?.places.get(place) : undefined;
      if (!crossing || !stood) {
        end();
        return;
      }
      const { box, look, name } = stood;
      const host = document.createElement('div');
      host.className = 'leaving-part';
      Object.assign(host.style, look, {
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      nameIt(host, name, 'is-part');
      crossing.layer.append(host);
      moveTo(host);
      crossing.leaving.push(end);
    },
  };
};
