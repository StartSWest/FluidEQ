/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { IKaraokeMakerNote } from '../../common/karaoke/makerProject';
import { createFramePainter } from '../utils/framePainter';
import KaraokeMakerToolIcon from './KaraokeMakerToolIcon';
import {
  type IKaraokeLiveValue,
  useKaraokeLiveSelector,
} from './karaokeLiveValue';
import {
  createNavigatorSongLayer,
  karaokeMakerViewportGeometry,
  paintNavigatorFrame,
  readNavigatorInks,
} from './makerNavigatorPaint';

interface IKaraokeMakerNavigatorProps {
  durationMs: number;
  /**
   * Where the window onto the editor starts, as it moves: read in each
   * repaint and by each gesture, and repainted on each move without React.
   * The strip itself renders only when the clock under its name changes.
   */
  viewportStart: IKaraokeLiveValue<number>;
  viewportDurationMs: number;
  /**
   * The playhead as it moves: read in each repaint and repainted on each of
   * its ticks without React, as the editor's canvas does. As a number prop
   * it rendered the strip, and drew the whole song again, on every tick.
   */
  playhead: IKaraokeLiveValue<number>;
  /** Where a scrub audition holds the line instead, while one runs. */
  heldPlayheadMs: number | undefined;
  waveform?: readonly number[];
  notes: readonly IKaraokeMakerNote[];
  minimumViewportMs: number;
  maximumViewportMs: number;
  follow: boolean;
  positionLabel: string;
  followLabel: string;
  resetZoomLabel: string;
  onMove: (startMs: number) => void;
  onResize: (startMs: number, durationMs: number) => void;
  onFollow: () => void;
  onResetZoom: () => void;
}

type TKaraokeMakerNavigatorDragMode = 'move' | 'resize-start' | 'resize-end';

interface IKaraokeMakerNavigatorDrag {
  mode: TKaraokeMakerNavigatorDragMode;
  originX: number;
  startMs: number;
  durationMs: number;
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

const formatClock = (valueMs: number): string => {
  const safe = Math.max(0, valueMs);
  const minutes = Math.floor(safe / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1_000);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

export const karaokeMakerViewportStart = (
  requestedStartMs: number,
  durationMs: number,
  viewportDurationMs: number,
): number =>
  clamp(requestedStartMs, 0, Math.max(0, durationMs - viewportDurationMs));

export const karaokeMakerResizedViewport = (
  edge: 'start' | 'end',
  requestedEdgeMs: number,
  viewportStartMs: number,
  viewportDurationMs: number,
  durationMs: number,
  minimumViewportMs: number,
  maximumViewportMs: number,
): { startMs: number; durationMs: number } => {
  const safeDurationMs = Math.max(1, durationMs);
  const safeMinimumMs = clamp(minimumViewportMs, 1, safeDurationMs);
  const safeMaximumMs = clamp(maximumViewportMs, safeMinimumMs, safeDurationMs);
  const viewportEndMs = clamp(
    viewportStartMs + viewportDurationMs,
    safeMinimumMs,
    safeDurationMs,
  );

  if (edge === 'start') {
    const startMs = clamp(
      requestedEdgeMs,
      Math.max(0, viewportEndMs - safeMaximumMs),
      viewportEndMs - safeMinimumMs,
    );
    return { startMs, durationMs: viewportEndMs - startMs };
  }

  const endMs = clamp(
    requestedEdgeMs,
    viewportStartMs + safeMinimumMs,
    Math.min(safeDurationMs, viewportStartMs + safeMaximumMs),
  );
  return { startMs: viewportStartMs, durationMs: endMs - viewportStartMs };
};

const KaraokeMakerNavigator = ({
  durationMs,
  viewportStart,
  viewportDurationMs,
  playhead,
  heldPlayheadMs,
  waveform,
  notes,
  minimumViewportMs,
  maximumViewportMs,
  follow,
  positionLabel,
  followLabel,
  resetZoomLabel,
  onMove,
  onResize,
  onFollow,
  onResetZoom,
}: IKaraokeMakerNavigatorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<IKaraokeMakerNavigatorDrag | undefined>(undefined);
  const maximumStartMs = Math.max(0, durationMs - viewportDurationMs);
  // What the strip prints of the position: a clock in whole seconds. A
  // scroll moves the position on every frame and the clock a few times a
  // second, so that is how often the strip renders.
  const viewportClock = useKaraokeLiveSelector(
    viewportStart,
    (startMs) =>
      `${formatClock(startMs)}–${formatClock(
        Math.min(durationMs, startMs + viewportDurationMs),
      )}`,
  );
  // Told to assistive technology to the second, as the clock is.
  const viewportStartSecondMs = useKaraokeLiveSelector(
    viewportStart,
    (startMs) => Math.floor(startMs / 1_000) * 1_000,
  );

  const [songLayer] = useState(() =>
    createNavigatorSongLayer(() => document.createElement('canvas')),
  );
  // The paint reads what is current when it runs, so one painter, one
  // observer and one playhead subscription serve the life of the strip.
  const paint = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const width = Math.max(160, canvas.clientWidth);
    const height = Math.max(34, canvas.clientHeight);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(width * ratio) ||
      canvas.height !== Math.round(height * ratio)
    ) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }
    const inks = readNavigatorInks();
    const { viewportLeft, viewportWidth } = karaokeMakerViewportGeometry(
      width,
      durationMs,
      viewportStart.read(),
      viewportDurationMs,
    );
    paintNavigatorFrame(context, {
      width,
      height,
      ratio,
      // The wave and the notes, drawn only when they change: see
      // `makerNavigatorPaint.ts` for what drawing them each time cost.
      song: songLayer({
        width,
        height,
        ratio,
        durationMs,
        waveform,
        notes,
        inks,
      }),
      viewportLeft,
      viewportWidth,
      playheadX: clamp(
        ((heldPlayheadMs ?? playhead.read()) / durationMs) * width,
        0,
        width,
      ),
      inks,
    });
  };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  // One paint in the next frame that is due, however many reasons ask.
  const [painter] = useState(() =>
    createFramePainter(() => paintRef.current()),
  );
  useEffect(() => () => painter.cancel(), [painter]);

  // Drawn before the first frame it is seen in, not one frame after.
  useLayoutEffect(() => {
    paintRef.current();
  }, []);

  // Something it draws changed.
  useEffect(() => {
    painter.request();
  }, [
    painter,
    durationMs,
    heldPlayheadMs,
    notes,
    viewportDurationMs,
    waveform,
  ]);

  useEffect(() => playhead.subscribe(painter.request), [painter, playhead]);
  useEffect(
    () => viewportStart.subscribe(painter.request),
    [painter, viewportStart],
  );

  // One observer for the life of the strip. It was made again whenever the
  // drawing changed - each scroll step and each playhead tick - and a new
  // observer reports at once, so every one of them drew the strip twice.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(painter.request);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [painter]);

  const positionFromPointer = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ): { x: number; width: number } => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp(event.clientX - bounds.left, 0, bounds.width),
      width: Math.max(1, bounds.width),
    };
  };

  const modeFromPointer = (
    x: number,
    width: number,
  ): TKaraokeMakerNavigatorDragMode => {
    const { viewportLeft, viewportWidth } = karaokeMakerViewportGeometry(
      width,
      durationMs,
      viewportStart.read(),
      viewportDurationMs,
    );
    const leftDistance = Math.abs(x - viewportLeft);
    const rightDistance = Math.abs(x - viewportLeft - viewportWidth);
    const handleHitWidth = 10;
    if (Math.min(leftDistance, rightDistance) <= handleHitWidth) {
      return leftDistance <= rightDistance ? 'resize-start' : 'resize-end';
    }
    return 'move';
  };

  const updateCursor = (
    canvas: HTMLCanvasElement,
    mode: TKaraokeMakerNavigatorDragMode,
    dragging: boolean,
  ) => {
    if (mode === 'move') {
      canvas.style.cursor = dragging ? 'grabbing' : 'grab';
    } else {
      canvas.style.cursor = 'ew-resize';
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const { x, width } = positionFromPointer(event);
    const viewportStartMs = viewportStart.read();
    const { viewportLeft, viewportWidth } = karaokeMakerViewportGeometry(
      width,
      durationMs,
      viewportStartMs,
      viewportDurationMs,
    );
    const pointerInside =
      x >= viewportLeft && x <= viewportLeft + viewportWidth;
    const mode = modeFromPointer(x, width);
    const nextStartMs =
      pointerInside || mode !== 'move'
        ? viewportStartMs
        : karaokeMakerViewportStart(
            (x / width) * durationMs - viewportDurationMs / 2,
            durationMs,
            viewportDurationMs,
          );
    dragRef.current = {
      mode,
      originX: x,
      startMs: nextStartMs,
      durationMs: viewportDurationMs,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    updateCursor(event.currentTarget, mode, true);
    if (!pointerInside && mode === 'move') {
      onMove(nextStartMs);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const { x, width } = positionFromPointer(event);
    if (!drag) {
      updateCursor(event.currentTarget, modeFromPointer(x, width), false);
      return;
    }
    const deltaMs = ((x - drag.originX) / width) * durationMs;
    if (drag.mode === 'move') {
      onMove(
        karaokeMakerViewportStart(
          drag.startMs + deltaMs,
          durationMs,
          drag.durationMs,
        ),
      );
      return;
    }
    const resized = karaokeMakerResizedViewport(
      drag.mode === 'resize-start' ? 'start' : 'end',
      drag.mode === 'resize-start'
        ? drag.startMs + deltaMs
        : drag.startMs + drag.durationMs + deltaMs,
      drag.startMs,
      drag.durationMs,
      durationMs,
      minimumViewportMs,
      maximumViewportMs,
    );
    onResize(resized.startMs, resized.durationMs);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const { x, width } = positionFromPointer(event);
    dragRef.current = undefined;
    updateCursor(event.currentTarget, modeFromPointer(x, width), false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onPointerLeave = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) {
      event.currentTarget.style.cursor = 'grab';
    }
  };

  const resizeFromKeyboard = (scale: number) => {
    const nextDurationMs = clamp(
      viewportDurationMs * scale,
      minimumViewportMs,
      maximumViewportMs,
    );
    const centerMs = viewportStart.read() + viewportDurationMs / 2;
    const startMs = karaokeMakerViewportStart(
      centerMs - nextDurationMs / 2,
      durationMs,
      nextDurationMs,
    );
    onResize(startMs, nextDurationMs);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      resizeFromKeyboard(0.8);
      return;
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      resizeFromKeyboard(1.25);
      return;
    }
    let requested = viewportStart.read();
    if (event.key === 'ArrowLeft') {
      requested -= viewportDurationMs * 0.1;
    } else if (event.key === 'ArrowRight') {
      requested += viewportDurationMs * 0.1;
    } else if (event.key === 'PageUp') {
      requested -= viewportDurationMs * 0.75;
    } else if (event.key === 'PageDown') {
      requested += viewportDurationMs * 0.75;
    } else if (event.key === 'Home') {
      requested = 0;
    } else if (event.key === 'End') {
      requested = maximumStartMs;
    } else {
      return;
    }
    event.preventDefault();
    onMove(
      karaokeMakerViewportStart(requested, durationMs, viewportDurationMs),
    );
  };

  return (
    <div className="karaoke-maker-nav">
      <div className="karaoke-maker-nav__summary">
        <span>{positionLabel}</span>
        <strong>{viewportClock}</strong>
      </div>
      <canvas
        ref={canvasRef}
        className="karaoke-maker-nav__overview"
        role="slider"
        tabIndex={0}
        aria-label={positionLabel}
        aria-valuemin={0}
        aria-valuemax={Math.round(maximumStartMs)}
        aria-valuenow={viewportStartSecondMs}
        aria-valuetext={viewportClock}
        title={`${positionLabel} · ${resetZoomLabel}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onKeyDown={onKeyDown}
        onDoubleClick={onResetZoom}
      />
      <button
        type="button"
        className={`karaoke-maker-nav__follow${follow ? ' is-active' : ''}`}
        onClick={onFollow}
        aria-pressed={follow}
        data-tooltip={followLabel}
      >
        <KaraokeMakerToolIcon name="align" />
        <span>{followLabel}</span>
      </button>
    </div>
  );
};

export default KaraokeMakerNavigator;
