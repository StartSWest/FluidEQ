/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from 'react';

interface IMark {
  /** Where the number stands, in the frame's own pixels. */
  readonly left: number;
  readonly top: number;
}

/**
 * Where a number stands against its part: beside it by default, so it never
 * hides the reading it points at, or on it for a part too small to cover.
 */
export type TMarkSide = 'left' | 'right' | 'top' | 'corner' | 'center';

export interface ITourMark {
  readonly target: string;
  readonly side?: TMarkSide;
}

/** Half a mark and the air between it and its part. */
const MARK_REACH = 15;

interface ITourLiveFigureProps {
  /** The app's own controls on made-up data (`live26/`). */
  Drawing: ComponentType;
  /** The width the drawing is laid out at, in CSS pixels. */
  width: number;
  /**
   * Its height as expected, for the frame's size before it is drawn. The
   * drawing's own height is measured before the first paint and wins, so a
   * longer language that wraps a line is never cut off.
   */
  height: number;
  /**
   * The parts the slide's three points name, in their order, each matched
   * inside the drawing by a selector. Each gets its number beside the part.
   */
  marks?: readonly ITourMark[];
  /**
   * What a drawing to be tried is called. Without one it is a picture: it
   * cannot be pressed and is not read out.
   */
  tryName?: string;
}

/**
 * The most a drawing is drawn up: past this the app's 12px labels read as
 * a poster's, and nobody would mistake the panel for the one in their
 * window.
 */
const MOST = 1.2;

/** How large a drawing is drawn, and how tall it stands then, in its own pixels. */
export interface ITourFit {
  readonly zoom: number;
  readonly height: number;
}

/**
 * The largest a drawing can be drawn whole in its room.
 *
 * ONE WAY ONLY, FROM LARGE TO SMALL. A drawing's height is not one number:
 * CSS zoom lays it out again at the drawn size, so a line of words wraps at
 * one zoom and not at the next, and a height of 502.5 reads as 502 or 503.
 * Chosen from the height and the height read from it in turn, the zoom went
 * back and forth between two of them for good: React threw "Maximum update
 * depth exceeded" and the window came down with What's New, once in German
 * at 880 x 620 (2026-12-16) and again at 2560 x 1392 on the slide of the
 * themes, three pictures and not one word (2026-12-25). Here each turn is
 * smaller than the last and is taken only for a height taller than every one
 * before it, so it ends on every drawing there is.
 */
export const fitDrawing = (
  room: { readonly width: number; readonly height: number },
  width: number,
  heightAt: (zoom: number) => number,
): ITourFit => {
  let zoom = Math.min(MOST, room.width / width);
  let height = heightAt(zoom);
  let tallest = 0;
  while (height > tallest && height * zoom > room.height) {
    tallest = height;
    zoom = room.height / tallest;
    height = heightAt(zoom);
  }
  return { zoom, height };
};

const sameMarks = (one: readonly (IMark | undefined)[], other: typeof one) =>
  one.length === other.length &&
  one.every((mark, index) => {
    const twin = other[index];
    return mark === undefined || twin === undefined
      ? mark === twin
      : Math.abs(mark.left - twin.left) < 0.5 &&
          Math.abs(mark.top - twin.top) < 0.5;
  });

/**
 * A live figure of 2.6's What's New: the app's own panel, laid out at a
 * fixed size and drawn as large as the slide's room allows by CSS `zoom`
 * (which lays it out again at the drawn size, so its text stays as crisp as
 * the window's own), with a numbered mark on each part the points name.
 *
 * The frame is sized from the drawing's fixed size before anything is
 * drawn in it, so nothing on the slide moves while it fills (Ivan,
 * 2026-11-24: "nothing moves when data arrives").
 *
 * NOTHING IN IT CAN BE PRESSED OR READ OUT, but in one named to be tried:
 * `inert` and `aria-hidden`, the slide's words say what it shows. And it is
 * drawn only while some of it is
 * in sight of the slide's scroller: scrolled away, the drawing is unmounted
 * and every loop inside it stops with it, the frame keeping its place.
 */
export default function TourLiveFigure({
  Drawing,
  width,
  height,
  marks = [],
  tryName,
}: ITourLiveFigureProps) {
  const roomRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const [{ zoom, height: drawnHeight }, setFit] = useState<ITourFit>({
    zoom: 0,
    height,
  });
  // In sight until the observer says otherwise: the slide was just put on
  // stage, and starting hidden drew one empty frame before the panel.
  const [isInSight, setInSight] = useState(true);
  const [placed, setPlaced] = useState<readonly (IMark | undefined)[]>([]);

  // Before the first paint, whenever the room changes, and whenever what is
  // drawn changes size by itself.
  const drawnAt = useRef(height);
  useLayoutEffect(() => {
    const room = roomRef.current;
    const drawing = drawingRef.current;
    if (!room || !drawing) {
      return undefined;
    }
    // Its layout height, which is in its own pixels already and which no
    // motion scales. Read from its painted box it was taken mid pop-in: the
    // Features menu grows from 88% as it mounts, so 560 pixels read as 493,
    // nothing resized afterwards to read it again, and the frame stood 67
    // short with the menu running out of it and the slide scrolling
    // (2026-12-16). Out of sight it is unmounted, and stands as it stood.
    const heightAt = (at: number) => {
      drawing.style.zoom = String(at);
      drawnAt.current = drawing.offsetHeight || drawnAt.current;
      return drawnAt.current;
    };
    const fit = () => {
      const box = room.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) {
        return;
      }
      const next = fitDrawing(box, width, heightAt);
      setFit((before) =>
        before.zoom === next.zoom && before.height === next.height
          ? before
          : next,
      );
    };
    fit();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    // The drawing's own change is answered in the next frame: sized again
    // inside the observer's own turn, it would be the observer's loop.
    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.target === room)) {
        fit();
        return;
      }
      const now = drawing.offsetHeight;
      if (now > 0 && now !== drawnAt.current) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(fit);
      }
    });
    observer.observe(room);
    observer.observe(drawing);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [width, isInSight]);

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

  // The numbers follow the parts after every render and whenever anything
  // in the drawing finishes arriving: a part that moves as it mounts is
  // only where it stays once its motion ends.
  const place = useRef<() => void>(() => undefined);
  place.current = () => {
    const drawing = drawingRef.current;
    if (!drawing || marks.length === 0) {
      return;
    }
    const origin = drawing.getBoundingClientRect();
    // A number may stand out past the frame, in the room around it, but
    // never past the room: it would be cut off at the stage's edge.
    const room = roomRef.current?.getBoundingClientRect() ?? origin;
    const leftmost = room.left - origin.left + MARK_REACH;
    const rightmost = room.right - origin.left - MARK_REACH;
    const next = marks.map(({ target, side = 'left' }) => {
      const part = drawing.querySelector(target);
      if (!part) {
        return undefined;
      }
      const box = part.getBoundingClientRect();
      if (box.width <= 0 && box.height <= 0) {
        return undefined;
      }
      const left = box.left - origin.left;
      const top = box.top - origin.top;
      const middle = { left: left + box.width / 2, top: top + box.height / 2 };
      if (side === 'center') {
        return middle;
      }
      if (side === 'corner') {
        return {
          left: Math.max(leftmost, left),
          top: Math.max(MARK_REACH, top),
        };
      }
      if (side === 'top') {
        return {
          left: middle.left,
          top: Math.max(MARK_REACH, top - MARK_REACH),
        };
      }
      // Beside it, on the asked side while there is room there.
      const before = left - MARK_REACH;
      const after = left + box.width + MARK_REACH;
      const fitsBefore = before >= leftmost;
      const fitsAfter = after <= rightmost;
      if (side === 'left' ? fitsBefore : !fitsAfter && fitsBefore) {
        return { left: before, top: middle.top };
      }
      if (fitsAfter) {
        return { left: after, top: middle.top };
      }
      // A part as wide as its room: the number sits on its top-left corner,
      // as a badge does, over the edge rather than over what it holds.
      return { left: Math.max(leftmost, left), top: Math.max(MARK_REACH, top) };
    });
    const lowest = origin.height - MARK_REACH;
    const held = next.map(
      (mark) =>
        mark && {
          left: mark.left,
          top: Math.min(lowest, Math.max(MARK_REACH, mark.top)),
        },
    );
    setPlaced((before) => (sameMarks(before, held) ? before : held));
  };
  useLayoutEffect(() => place.current());
  useEffect(() => {
    const drawing = drawingRef.current;
    if (!drawing) {
      return undefined;
    }
    const again = () => place.current();
    const SETTLED = ['load', 'animationend', 'transitionend'] as const;
    SETTLED.forEach((type) => drawing.addEventListener(type, again, true));
    // A drawing that moves on its own (`useTourFrames`) renders inside
    // itself and never renders this figure again, so its parts are found
    // again whenever its markup changes: Tune with AI's draft, its card and
    // its version arrive a moment after the slide opens, and their numbers
    // stayed where nothing was. The marks stand outside the drawing, so
    // placing them changes nothing this watches.
    const changes =
      typeof MutationObserver === 'undefined'
        ? undefined
        : new MutationObserver(again);
    changes?.observe(drawing, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    return () => {
      SETTLED.forEach((type) => drawing.removeEventListener(type, again, true));
      changes?.disconnect();
    };
  }, [isInSight]);

  const shown = zoom > 0;
  return (
    <div ref={roomRef} className="tour-live">
      <div
        className="tour-live__frame"
        inert={tryName === undefined}
        aria-hidden={tryName === undefined ? true : undefined}
        role={tryName === undefined ? undefined : 'group'}
        aria-label={tryName}
        style={{
          width: shown ? width * zoom : undefined,
          height: shown ? drawnHeight * zoom : undefined,
          visibility: shown ? undefined : 'hidden',
        }}
      >
        <div
          ref={drawingRef}
          className="tour-live__drawing"
          style={{ width, zoom: zoom || 1 }}
        >
          {isInSight && <Drawing />}
        </div>
        {isInSight &&
          placed.map(
            (mark, index) =>
              mark && (
                <span
                  // eslint-disable-next-line react/no-array-index-key -- a mark is its point's number
                  key={index}
                  className="tour-live__mark"
                  style={{ left: mark.left, top: mark.top }}
                >
                  {index + 1}
                </span>
              ),
          )}
      </div>
    </div>
  );
}
