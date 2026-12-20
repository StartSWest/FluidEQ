/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import type { IHelpLiveFigure } from 'common/helpGuide';
import { useTranslation } from '../../utils/I18nContext';
import measureDrawing, {
  sameDrawn,
  type IHelpDrawn,
  type IHelpLiveMeasure,
} from './measureDrawing';

export type { IHelpLiveMeasure } from './measureDrawing';

interface IHelpLiveSurfaceProps {
  figure: IHelpLiveFigure;
  Drawing: ComponentType;
  /** How large it is drawn, as a share of its own CSS pixels. */
  zoom: number;
  /** Told each time what is drawn measures differently. */
  onMeasure?: (measure: IHelpLiveMeasure) => void;
}

/** What may change where a drawing's parts stand after it is laid out. */
const SETTLED = ['load', 'animationend', 'transitionend'] as const;

/**
 * A live figure's drawing: the panel laid out at the figure's own width,
 * moved so the part it frames stands at the corner, and clipped to that
 * part, all of it scaled.
 *
 * SCALED BY A TRANSFORM, NEVER BY CSS `zoom`. Zoom lays the panel out again
 * at the size it is drawn, so what a measurement reads depended on the size
 * worked out from the last one, and two figures chased themselves for good:
 * Plus at the head of the gallery showed its third control at 1,016px and
 * hid it at 1,054, the circle it gained or lost changed the room the picture
 * had, and the figure flipped between the two sizes every frame (Ivan,
 * 2026-12-11: "this move infinite due to drawing"). A transform changes
 * nothing's layout, so a measurement cannot hear the size it leads to. It is
 * also laid out once instead of once a size, and drawn as the panel is: zoom
 * snapped every box to the drawn pixel and dropped marks from the sliders.
 *
 * NOTHING IN IT CAN BE PRESSED, FOCUSED OR READ OUT: it is `inert` and
 * `aria-hidden`, and the figure says what it shows in words. It is a picture
 * of the app, never a second copy of it to operate.
 *
 * It measures what it drew as it is drawn and when its language changes, and
 * at most once a frame when anything in it is resized, loads or finishes
 * moving, which is how a cover arriving late or a menu's opening scale is
 * heard; never on a clock. Once a frame, because a panel arriving ends
 * hundreds of one-millisecond transitions together, and measured at each of
 * them a jump across the guide stood still for 2.3 s (2026-12-11).
 */
function HelpLiveSurface({
  figure,
  Drawing,
  zoom,
  onMeasure,
}: IHelpLiveSurfaceProps) {
  const { locale } = useTranslation();
  const drawingRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<IHelpDrawn>();
  // One element for as long as it is one drawing: the surface renders again
  // when it has been measured, and the whole panel with it otherwise.
  const panel = useMemo(() => <Drawing />, [Drawing]);

  const remeasure = useCallback(() => {
    const next =
      drawingRef.current && measureDrawing(drawingRef.current, figure);
    if (next) {
      setDrawn((last) => (last && sameDrawn(last, next) ? last : next));
    }
  }, [figure]);

  useLayoutEffect(() => {
    // A drawing is a picture shown whole, so its images load now. A cover
    // asks to load lazily, which the browser judges against the screen, and
    // inside a scaled panel clipped to one of its parts — the enlarged one
    // in the lightbox above all — it judged two covers never shown and the
    // player's album art stayed an empty square.
    drawingRef.current
      ?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')
      .forEach((image) => {
        image.loading = 'eager';
      });
    remeasure();
  }, [remeasure, locale]);

  useEffect(() => {
    const drawing = drawingRef.current;
    if (!drawing || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    let asked: number | undefined;
    const ask = () => {
      asked ??= requestAnimationFrame(() => {
        asked = undefined;
        remeasure();
      });
    };
    const observer = new ResizeObserver(ask);
    observer.observe(drawing);
    // A figure that frames nothing and names nothing watches only itself:
    // an empty selector throws, and it took the whole window down with it.
    const parts = [
      figure.frame,
      ...(figure.controls ?? []).map((control) => control.target),
    ].filter((selector): selector is string => Boolean(selector));
    if (parts.length > 0) {
      drawing
        .querySelectorAll(parts.join(', '))
        .forEach((element) => observer.observe(element));
    }
    // A picture arriving, and a part that moves into place as it mounts —
    // the menu opens with a scale — which no resize reports: a transform
    // changes nothing's size, and measured mid-way the menu's frame lost its
    // last row. The drawing's motion is cut to a millisecond
    // (`_helpLive.scss`), never to nothing, so these still arrive.
    SETTLED.forEach((type) => drawing.addEventListener(type, ask, true));
    return () => {
      observer.disconnect();
      SETTLED.forEach((type) => drawing.removeEventListener(type, ask, true));
      if (asked !== undefined) {
        cancelAnimationFrame(asked);
      }
    };
  }, [figure, locale, remeasure]);

  // Before it is painted: told after, the figure showed its first frame at the
  // size it was expected to be and then jumped to its own.
  useLayoutEffect(() => {
    if (drawn) {
      onMeasure?.(drawn.measure);
    }
  }, [drawn, onMeasure]);

  // To whole pixels, so a figure's type and hairlines never start half-way
  // across one.
  const x = -Math.round((drawn?.left ?? 0) * zoom);
  const y = -Math.round((drawn?.top ?? 0) * zoom);
  return (
    <div
      className="help-live"
      inert
      aria-hidden="true"
      style={{
        width: (drawn?.measure.width ?? figure.width) * zoom,
        height: (drawn?.measure.height ?? figure.height) * zoom,
      }}
    >
      <div
        ref={drawingRef}
        className="help-live__drawing"
        style={{
          width: figure.width,
          transform: `translate(${x}px, ${y}px) scale(${zoom})`,
        }}
      >
        {panel}
      </div>
    </div>
  );
}

// Memoised: a circle or a line of the list pointed at renders its figure
// again, and the panel behind it has nothing to do with that.
export default memo(HelpLiveSurface);
