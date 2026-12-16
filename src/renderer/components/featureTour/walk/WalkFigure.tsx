/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { WALK_PACE, type IWalkShot } from './walkShots';

/** What a walk's picture is told: the moment it is at. */
export interface IWalkDrawingProps {
  shot: number;
}

interface IBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface IView {
  readonly scale: number;
  readonly left: number;
  readonly top: number;
  /** The lit part, in the room's own pixels. */
  readonly spot?: IBox;
}

/** Air round what the camera frames, in the drawing's pixels. */
const FRAME_AIR = 28;
/** Air between the lit part and its line, in the room's pixels. */
const SPOT_AIR = 4;
/** And the least between that line and the picture's edge. */
const SPOT_EDGE = 3;
/** How far out of the lit part's corner its number stands, where it can. */
const MARK_OUT = -19;
/** And how far inside the picture's edge. */
const MARK_AIR = 6;
/**
 * The closest the camera comes: past this the app's own words read as a
 * poster's, and nobody would take the page for the one in their window.
 */
const CLOSEST = 1.05;
/**
 * The least air kept between the lit part and the picture's edge, in the
 * room's pixels: its line and the number standing out of its corner.
 */
const LIT_AIR = SPOT_AIR - MARK_OUT + MARK_AIR;

/** The camera over one axis: centred on what it frames, never past an edge. */
const along = (room: number, size: number, middle: number) =>
  size <= room
    ? (room - size) / 2
    : Math.min(0, Math.max(room - size, room / 2 - middle));

/**
 * The camera over one axis moved the least that brings the lit part into the
 * picture whole, with room for its line and its number, never past the
 * window's edge. Centred on a large frame, the camera left the part a step
 * names out of the picture: the Equaliser's card is taller than the slide,
 * and its Saturation dial, at the card's foot, was never seen or lit
 * (2026-12-16, "the part the step names is never shown or marked").
 */
const toSight = (
  room: number,
  size: number,
  offset: number,
  litStart: number,
  litSize: number,
) => {
  const from = offset + litStart;
  const to = from + litSize;
  const moved =
    litSize + 2 * LIT_AIR > room
      ? room / 2 - (litStart + litSize / 2)
      : offset +
        Math.max(0, LIT_AIR - from) -
        Math.max(0, to - (room - LIT_AIR));
  return size <= room ? offset : Math.min(0, Math.max(room - size, moved));
};

/** What of `box` is inside the picture, its line drawn whole: a part that
 * runs off an edge is lit up to it, and one out of the picture not at all. */
const inside = (
  roomWidth: number,
  roomHeight: number,
  box: IBox,
): IBox | undefined => {
  const left = Math.max(SPOT_EDGE, box.left);
  const top = Math.max(SPOT_EDGE, box.top);
  const width = Math.min(roomWidth - SPOT_EDGE, box.left + box.width) - left;
  const height = Math.min(roomHeight - SPOT_EDGE, box.top + box.height) - top;
  return width > 0 && height > 0 ? { left, top, width, height } : undefined;
};

const close = (one: number, other: number) => Math.abs(one - other) < 0.5;
const sameBox = (one: IBox | undefined, other: IBox | undefined) =>
  one === undefined || other === undefined
    ? one === other
    : close(one.left, other.left) &&
      close(one.top, other.top) &&
      close(one.width, other.width) &&
      close(one.height, other.height);

/** Everything `selector` matches in the drawing, together, in its pixels. */
const boxOf = (
  drawing: HTMLElement,
  width: number,
  selector: string,
): IBox | undefined => {
  const origin = drawing.getBoundingClientRect();
  const scale = origin.width / width;
  const boxes = [...drawing.querySelectorAll(selector)]
    .map((part) => part.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.height > 0);
  if (boxes.length === 0 || scale <= 0) {
    return undefined;
  }
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const right = Math.max(...boxes.map((box) => box.right));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  return {
    left: (left - origin.left) / scale,
    top: (top - origin.top) / scale,
    width: (right - left) / scale,
    height: (bottom - top) / scale,
  };
};

/** Air kept round a part scrolled into its list's view, in CSS pixels. */
const SCROLL_AIR = 8;

/**
 * Scrolls every list inside the drawing that holds the part `selector`
 * names until the part is in its view, as a person scrolls to what they are
 * about to press. Edit look's Save, Save as copy and Restore stand at the
 * foot of the editor's own scrolling body: the camera framed them and lit
 * them, and they were under the body's edge, never seen (2026-12-16). Only
 * what scrolls by itself is moved, and only as far as the part needs.
 */
const scrollToSight = (drawing: HTMLElement, selector: string) => {
  const part = drawing.querySelector(selector);
  for (
    let list = part?.parentElement;
    part && list && list !== drawing;
    list = list.parentElement
  ) {
    const { overflowX, overflowY } = getComputedStyle(list);
    const scrolls = (overflow: string) =>
      overflow === 'auto' || overflow === 'scroll';
    const view = list.getBoundingClientRect();
    const box = part.getBoundingClientRect();
    // The rectangles are the camera's, scaled; a scroll is the list's own.
    const scale = list.offsetHeight > 0 ? view.height / list.offsetHeight : 1;
    const by = (pixels: number) => pixels / (scale > 0 ? scale : 1);
    if (scrolls(overflowY) && list.scrollHeight > list.clientHeight) {
      if (box.bottom + SCROLL_AIR * scale > view.bottom) {
        list.scrollTop += by(box.bottom - view.bottom) + SCROLL_AIR;
      } else if (box.top - SCROLL_AIR * scale < view.top) {
        list.scrollTop -= by(view.top - box.top) + SCROLL_AIR;
      }
    }
    if (scrolls(overflowX) && list.scrollWidth > list.clientWidth) {
      if (box.right + SCROLL_AIR * scale > view.right) {
        list.scrollLeft += by(box.right - view.right) + SCROLL_AIR;
      } else if (box.left - SCROLL_AIR * scale < view.left) {
        list.scrollLeft -= by(view.left - box.left) + SCROLL_AIR;
      }
    }
  }
};

interface IWalkFigureProps {
  /** The app's own window on made-up data, at the moment it is handed. */
  Drawing: ComponentType<IWalkDrawingProps>;
  /** The size that window is laid out at, in CSS pixels. */
  width: number;
  height: number;
  shots: readonly IWalkShot[];
  shot: number;
}

/**
 * A walk's picture: the app's window as it is today, laid out at a window's
 * own size, with a camera over it. Each moment frames the part it tells,
 * lights it with its point's number, and where the listener would press
 * something the pointer goes there and presses it.
 *
 * What the camera frames is read from the drawing, never written down, so a
 * longer language or another theme's sizes move the camera with them. It is
 * read again whenever the drawing's markup changes or something in it ends
 * a motion.
 *
 * NOTHING IN IT CAN BE PRESSED OR READ OUT: `inert` and `aria-hidden`; the
 * slide's points say what it shows.
 */
export default function WalkFigure({
  Drawing,
  width,
  height,
  shots,
  shot,
}: IWalkFigureProps) {
  const roomRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<IView>();
  const [isInSight, setInSight] = useState(true);
  const { point, seconds, focus, spot, press } = shots[shot];

  const look = useRef<() => void>(() => undefined);
  look.current = () => {
    const room = roomRef.current;
    const drawing = drawingRef.current;
    if (!room || !drawing) {
      return;
    }
    const { clientWidth, clientHeight } = room;
    if (clientWidth <= 0 || clientHeight <= 0) {
      return;
    }
    // As far back as it goes the window fills the room, edge to edge: its
    // height runs past the picture's, and the camera stands on the part lit.
    const back = Math.max(clientWidth / width, clientHeight / height);
    if (spot) {
      scrollToSight(drawing, spot);
    }
    const near = focus ? boxOf(drawing, width, focus) : undefined;
    const lit = spot ? boxOf(drawing, width, spot) : undefined;
    const framed = near ?? lit ?? { left: 0, top: 0, width, height: 0 };
    const scale = near
      ? Math.max(
          back,
          Math.min(
            CLOSEST,
            clientWidth / (near.width + 2 * FRAME_AIR),
            clientHeight / (near.height + 2 * FRAME_AIR),
          ),
        )
      : back;
    const centredLeft = along(
      clientWidth,
      width * scale,
      (framed.left + framed.width / 2) * scale,
    );
    const centredTop = along(
      clientHeight,
      height * scale,
      (framed.top + framed.height / 2) * scale,
    );
    const left = lit
      ? toSight(
          clientWidth,
          width * scale,
          centredLeft,
          lit.left * scale,
          lit.width * scale,
        )
      : centredLeft;
    const top = lit
      ? toSight(
          clientHeight,
          height * scale,
          centredTop,
          lit.top * scale,
          lit.height * scale,
        )
      : centredTop;
    const next: IView = {
      scale,
      left,
      top,
      spot:
        lit &&
        inside(clientWidth, clientHeight, {
          left: left + lit.left * scale - SPOT_AIR,
          top: top + lit.top * scale - SPOT_AIR,
          width: lit.width * scale + 2 * SPOT_AIR,
          height: lit.height * scale + 2 * SPOT_AIR,
        }),
    };
    setView((before) =>
      before &&
      Math.abs(before.scale - next.scale) < 0.001 &&
      close(before.left, next.left) &&
      close(before.top, next.top) &&
      sameBox(before.spot, next.spot)
        ? before
        : next,
    );
  };

  useLayoutEffect(() => look.current());

  useEffect(() => {
    const room = roomRef.current;
    const drawing = drawingRef.current;
    if (!room || !drawing) {
      return undefined;
    }
    const again = () => look.current();
    const ENDED = ['load', 'animationend', 'transitionend'] as const;
    ENDED.forEach((type) => drawing.addEventListener(type, again, true));
    const resized =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(again);
    resized?.observe(room);
    const changed =
      typeof MutationObserver === 'undefined'
        ? undefined
        : new MutationObserver(again);
    changed?.observe(drawing, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => {
      ENDED.forEach((type) => drawing.removeEventListener(type, again, true));
      resized?.disconnect();
      changed?.disconnect();
    };
  }, []);

  // Drawn only while some of it is in sight of the slide's scroller, as
  // `TourLiveFigure` is: scrolled away, every loop inside it stops.
  useEffect(() => {
    const room = roomRef.current;
    if (!room || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => setInSight(entries.some((entry) => entry.isIntersecting)),
      { root: room.closest('.feature-tour__stage') },
    );
    observer.observe(room);
    return () => observer.disconnect();
  }, []);

  // The last part lit, kept while nothing is: the light fades where it was
  // instead of gliding to a corner on its way out.
  const lastSpot = useRef<IBox | undefined>(undefined);
  if (view?.spot) {
    lastSpot.current = view.spot;
  }
  const lit = lastSpot.current;

  return (
    <div
      ref={roomRef}
      className={`tour-walk__room${view ? ' is-placed' : ''}`}
      inert
      aria-hidden="true"
    >
      <div
        className="tour-walk__camera"
        style={{
          width,
          height,
          transform: view
            ? `translate(${view.left}px, ${view.top}px) scale(${view.scale})`
            : undefined,
        }}
      >
        <div ref={drawingRef} className="tour-walk__drawing">
          {isInSight && <Drawing shot={shot} />}
        </div>
      </div>
      {lit && (
        <span
          className={`tour-walk__spot${view?.spot ? ' is-on' : ''}`}
          style={{
            width: lit.width,
            height: lit.height,
            translate: `${lit.left}px ${lit.top}px`,
          }}
        >
          <span
            className="tour-walk__mark"
            style={{
              left: Math.max(MARK_OUT, MARK_AIR - lit.left),
              top: Math.max(MARK_OUT, MARK_AIR - lit.top),
            }}
          >
            {point}
          </span>
        </span>
      )}
      {lit && (
        <span
          className={`tour-walk__pointer${view?.spot && press ? ' is-on' : ''}`}
          style={{
            translate: `${lit.left + lit.width / 2}px ${lit.top + lit.height / 2}px`,
          }}
        >
          {press && (
            <i
              key={shot}
              className={press === 'right' ? 'is-right' : undefined}
              style={{
                animationDelay: `${Math.max(0, seconds * WALK_PACE - 0.7)}s`,
              }}
            />
          )}
          <svg viewBox="0 0 24 24">
            <path d="M5 3l14 8.2-6.2 1.3L9.6 18.4z" />
          </svg>
        </span>
      )}
    </div>
  );
}
