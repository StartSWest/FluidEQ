/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { getEaseFactor } from '../../common/smoothing';
import { useTranslation } from '../utils/I18nContext';
import halfLifeOfFrameStep from '../utils/frameStep';
import { createCanvasLayer, layCanvasLayer } from './canvasLayer';
import DspPhaseModes from './DspPhaseModes';
import { startGraphLoop } from './graphLoop';
import {
  readDspAnalyser,
  readDspCorrelation,
  readDspScatter,
  setDspPhaseView,
  useDspPhaseView,
} from './store';
import { readTextInk, readAccent, readInk } from '../utils/theme';
import { fadeTrail, fadingContext } from '../utils/fadingCanvas';

/** Where the arc is marked, and what to write there. */
const TICKS: [number, string][] = [
  [-1, '-1'],
  [-0.75, ''],
  [-0.5, ''],
  [-0.25, ''],
  [0, '0'],
  [0.25, ''],
  [0.5, ''],
  [0.75, ''],
  [1, '+1'],
];

/** The sweep, in radians: a half circle, needle pivoting at the bottom. */
const START = Math.PI;
const SWEEP = Math.PI;

/** Correlation to the angle its needle points at. */
const angleOf = (value: number) => START + ((value + 1) / 2) * SWEEP;

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

interface IBox {
  width: number;
  height: number;
}

/** Where the dial stands in its box. */
const dialGeometry = (box: IBox) => {
  // As large as the box allows once the tick labels are accounted for, rather
  // than a dial floating inside a margin of it.
  const radius = Math.min(box.width / 2 - 6, box.height - 20);
  return { radius, pivotX: box.width / 2, pivotY: (box.height + radius) / 2 };
};

/**
 * The needle dial's scale: the arc and its marks, which hold still.
 *
 * Drawn once onto a layer and laid down each frame (`DspPhaseMeter`): the
 * marks' labels set a font, and a font set on a canvas in the page makes the
 * browser work out the page's styles on the spot — redrawn every frame, this
 * scale was most of the meter's cost.
 */
const drawDialScale = (context: CanvasRenderingContext2D, box: IBox): void => {
  const textInk = readTextInk();
  const { radius, pivotX, pivotY } = dialGeometry(box);

  // The arc, in two halves. The left one is what this meter exists to warn
  // about, so it is warm before anything is drawn over it.
  context.lineWidth = 9;
  context.lineCap = 'butt';
  context.beginPath();
  context.arc(pivotX, pivotY, radius, START, START + SWEEP / 2);
  context.strokeStyle = 'rgba(255,100,124,0.42)';
  context.stroke();
  context.beginPath();
  context.arc(pivotX, pivotY, radius, START + SWEEP / 2, START + SWEEP);
  context.strokeStyle = readAccent(0.4, 'rgba(0,229,207,0.4)');
  context.stroke();

  context.font = `10px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  TICKS.forEach(([at, label]) => {
    const angle = angleOf(at);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = label === '' ? 4 : 7;
    context.beginPath();
    context.moveTo(pivotX + cos * (radius - 6), pivotY + sin * (radius - 6));
    context.lineTo(
      pivotX + cos * (radius + reach),
      pivotY + sin * (radius + reach),
    );
    context.strokeStyle = label === '' ? readInk(0.26) : readInk(0.5);
    context.lineWidth = label === '' ? 1 : 1.5;
    context.stroke();
    if (label !== '') {
      context.fillStyle = textInk;
      context.fillText(
        label,
        pivotX + cos * (radius - 17),
        pivotY + sin * (radius - 17),
      );
    }
  });
};

/**
 * The needle dial's reading, inside the arc above the pivot, where a meter's
 * own label has always gone.
 *
 * Drawn onto a layer of its own when the figure changes (`DspPhaseMeter`):
 * text on a canvas in the page makes the browser work out the page's styles
 * before it draws, every time, which cost more than the rest of the meter.
 */
const drawDialFigure = (
  context: CanvasRenderingContext2D,
  box: IBox,
  value: number,
): void => {
  const { pivotX, pivotY } = dialGeometry(box);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `600 19px ${FONT}`;
  context.fillStyle = value < 0 ? 'rgba(255,140,158,0.95)' : readInk(0.9);
  context.fillText(value.toFixed(2), pivotX, pivotY - 15);
};

/**
 * The needle, over everything, with a hub to sit on.
 *
 * The scale, the figure and this are drawn by the live view and by the
 * switched-off one alike — off is the dial at rest behind a lowered alpha,
 * not a different picture, so switching the block back on does not look like
 * a different instrument arriving.
 */
const drawDialNeedle = (
  context: CanvasRenderingContext2D,
  box: IBox,
  value: number,
): void => {
  const { radius, pivotX, pivotY } = dialGeometry(box);
  const warm = value < 0;
  const angle = angleOf(Math.max(-1, Math.min(1, value)));
  context.beginPath();
  context.moveTo(pivotX, pivotY);
  context.lineTo(
    pivotX + Math.cos(angle) * (radius - 3),
    pivotY + Math.sin(angle) * (radius - 3),
  );
  context.strokeStyle = warm ? 'rgba(255,140,158,0.95)' : readInk(1);
  context.lineWidth = 2.5;
  context.lineCap = 'round';
  context.stroke();
  context.beginPath();
  context.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
  context.fillStyle = warm ? 'rgba(255,140,158,0.95)' : readInk(1);
  context.fill();
};

/**
 * How much of the previous frame survives into this one, as a fade.
 *
 * The pairs arrive twenty-three times a second and the loop paints sixty, so
 * a display cleared every frame showed the same cloud flickering as it was
 * redrawn. Fading instead of clearing gives the trace a tail, which is both
 * calmer to look at and what a real one does — the phosphor is the reason a
 * goniometer draws shapes rather than confetti.
 */
const SCOPE_FADE = 0.16;

/**
 * The needle's swing as a half-life: the 0.09 a frame it was tuned at on a
 * 60 Hz screen, held to that speed on a screen of any rate.
 */
const NEEDLE_HALF_LIFE_MS = halfLifeOfFrameStep(0.09);

/**
 * The goniometer: every recent pair plotted, rotated a quarter turn.
 *
 * Left against right, turned 45 degrees so the axes mean something nameable.
 * Vertical is what both channels share and horizontal is what they differ by,
 * which makes the shape readable rather than decorative: a vertical line is
 * mono, a round cloud is wide, a horizontal smear is the two channels fighting
 * and is the thing that vanishes on a phone.
 *
 * It answers what the needle cannot. Correlation is one number, and a mix
 * leaning hard to one side and a mix that is genuinely narrow can report the
 * same one — here they look nothing alike.
 */
const drawScope = (context: CanvasRenderingContext2D, box: IBox): void => {
  // Faded rather than cleared, which is where the tail comes from — toward
  // transparent, so the card shows through the whole box (`fadingCanvas.ts`).
  // It was faded toward the card's colour, and an 8-bit canvas never got
  // there: the box settled a shade off the card and kept the dial's ghost
  // behind the trace for good (Ivan, 2026-09-22).
  fadeTrail(context, box.width, box.height, SCOPE_FADE);

  const size = Math.min(box.width, box.height) - 6;
  const midX = box.width / 2;
  const midY = box.height / 2;
  const half = size / 2;

  context.strokeStyle = readInk(0.12);
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(midX, midY - half);
  context.lineTo(midX, midY + half);
  context.moveTo(midX - half, midY);
  context.lineTo(midX + half, midY);
  context.stroke();

  // The single-channel diagonals, faint: a trace lying along one of them is a
  // signal in one channel only, worth recognising instantly.
  context.strokeStyle = readInk(0.06);
  context.beginPath();
  context.moveTo(midX - half, midY - half);
  context.lineTo(midX + half, midY + half);
  context.moveTo(midX - half, midY + half);
  context.lineTo(midX + half, midY - half);
  context.stroke();

  const pairs = readDspScatter();
  if (pairs.length < 2) {
    return;
  }
  // 0.707 keeps a full-scale mono signal inside the box: the rotation adds the
  // two channels, and without it a legal signal would draw outside its display.
  const scale = half * 0.707;
  context.fillStyle = readAccent(0.55, 'rgba(0,229,207,0.55)');
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    const left = pairs[i];
    const right = pairs[i + 1];
    // Up is what they share, across is what they differ by.
    const x = midX + (left - right) * scale;
    const y = midY - (left + right) * scale;
    context.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
  }
};

/**
 * Phase, in whichever of its three views is chosen.
 *
 * Not a prediction from the settings — the worklet measures the samples after
 * every filter has run and reports them back, so this shows the result of the
 * curve, the engine, the mid/side mode and the fuzz together rather than what
 * any one of them was asked for.
 *
 * The scale runs -1 to +1 and the interesting half is the left one:
 *
 *  - **+1** the two channels are identical and sum with no loss at all.
 *  - **around +0.5 to +1** normal stereo music.
 *  - **0** the channels are unrelated; summing loses the difference.
 *  - **BELOW 0** content that partly cancels the moment anything sums to mono,
 *    which is a phone speaker, a mono PA and most Bluetooth speakers. This is
 *    the reading that predicts a mix falling apart somewhere the listener is
 *    not, and it is why the negative half of the arc is drawn in warning colour
 *    rather than in the same ink as the rest.
 *
 * Canvas rather than DOM for the same reason as the curve: it updates about
 * twenty-three times a second and a re-render each time would be pointless
 * churn for something that repaints itself.
 */
interface IDspPhaseMeterProps {
  /** Named as a group of the page's dials is, for a skin that sets it beside them (`DspEqModules`). */
  isModule?: boolean;
}

const DspPhaseMeter = ({ isModule = false }: IDspPhaseMeterProps) => {
  const { t } = useTranslation();
  const view = useDspPhaseView();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // The scope fades its trail, which only completes on this kind of canvas.
    const context = canvas && fadingContext(canvas);
    if (!canvas || !context) {
      return undefined;
    }

    /**
     * The element's box in CSS pixels, kept by the observer below.
     *
     * It was measured with `getBoundingClientRect` at the top of every frame,
     * engine or not, which is a layout read sixty times a second: wherever
     * anything else on the page had changed since the last one, the browser
     * laid the window out right there to answer it.
     */
    const size: IBox = { width: 0, height: 0 };

    /**
     * The dial's scale, redrawn only for a new size or theme, and its figure,
     * redrawn only when the number shown changes. Off the page, so neither
     * asks the browser for the page's styles (`drawDialScale`).
     */
    const scale = createCanvasLayer();
    const figure = createCanvasLayer();
    const drawDial = (box: IBox, value: number) => {
      const ratio = window.devicePixelRatio || 1;
      const key = `${canvas.width}x${canvas.height}@${ratio}|${readTextInk()}|${readAccent(1, '')}|${readInk(1)}`;
      layCanvasLayer(context, scale, key, ratio, (pen) =>
        drawDialScale(pen, box),
      );
      layCanvasLayer(
        context,
        figure,
        `${key}|${value.toFixed(2)}|${value < 0}`,
        ratio,
        (pen) => drawDialFigure(pen, box, value),
      );
      drawDialNeedle(context, box, value);
    };

    /**
     * Sized from the element, which is the only place the box is decided.
     *
     * `keep` leaves the previous frame in place for the scope to fade over.
     * A resize still clears: the canvas is reallocated at the new size and
     * whatever was in it is gone anyway.
     */
    const measure = (keep = false): IBox | undefined => {
      if (size.width < 1) {
        return undefined;
      }
      const ratio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(size.width * ratio));
      const height = Math.max(1, Math.round(size.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!keep) {
        context.clearRect(0, 0, size.width, size.height);
      }
      return { width: size.width, height: size.height };
    };

    /** The dial with nothing to show, dimmed: an empty box read as broken. */
    const drawAtRest = (box: IBox): void => {
      context.globalAlpha = 0.28;
      drawDial(box, 0);
      context.globalAlpha = 1;
    };

    let redraw: () => void;
    let stop: () => void = () => undefined;
    if (view === 'off') {
      /**
       * Off paints the dial at rest and dimmed, and asks for no more frames
       * than a new size needs.
       *
       * The whole point of switching it off is that it stops moving in the
       * corner of the eye. A loop still turning behind a greyed picture would
       * be the cost without the benefit.
       */
      redraw = () => {
        const box = measure();
        if (box) {
          drawAtRest(box);
        }
      };
    } else {
      /** Eased toward the reading, so the needle swings rather than jumping. */
      let shown = 1;
      /** When the needle last moved, for a swing timed by the clock. */
      let swungAt = Number.NEGATIVE_INFINITY;
      // The scope's first frame starts from nothing: whatever the view before
      // it drew — the dial — is not a trail of this one, and faded instead of
      // cleared it stood behind the trace for as long as it took to go.
      let isFirstFrame = true;
      /**
       * The rack's own loop: it turns while the engine publishes, stops when
       * it lets go, and is started again by the engine registering rather
       * than by a render (`graphLoop.ts`).
       *
       * This one used to ask for its next frame unconditionally, because
       * stopping when there was no analyser had left the meter dead for good
       * whenever the page mounted before the engine started — nothing re-armed
       * it. That was a frame and a measurement sixty times a second on a page
       * with nothing playing; the registration is what re-arms it now.
       */
      const loop = startGraphLoop(
        () => {
          const box = measure(view === 'scope' && !isFirstFrame);
          if (box) {
            isFirstFrame = false;
          }
          // Nowhere to draw it yet: the observer asks again when a box arrives.
          // Nothing to report on: the dial at rest, until the engine publishes.
          if (!box) {
            return;
          }
          if (!readDspAnalyser('eq')) {
            drawAtRest(box);
            return;
          }
          if (view === 'scope') {
            drawScope(context, box);
          } else {
            // Slow enough to be read at a glance. The figure it is drawing moves
            // twenty-three times a second and a needle that followed it exactly
            // would be a blur — an analogue meter has mass for the same reason.
            const now = performance.now();
            shown +=
              (readDspCorrelation() - shown) *
              getEaseFactor(now - swungAt, NEEDLE_HALF_LIFE_MS);
            swungAt = now;
            drawDial(box, shown);
          }
        },
        { canvas: () => canvas },
      );
      redraw = loop.schedule;
      stop = loop.stop;
    }

    const observer = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1]?.contentRect;
      if (!box) {
        return;
      }
      size.width = box.width;
      size.height = box.height;
      redraw();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [view]);

  return (
    <div className={`${isModule ? 'dsp-band ' : ''}dsp-eq-phase`}>
      <div className={isModule ? 'dsp-band-head' : 'dsp-eq-phase-head'}>
        <span className={isModule ? 'dsp-band-title' : 'dsp-eq-preset-label'}>
          {t('dsp.eq.phase')}
        </span>
        <DspPhaseModes view={view} onChange={setDspPhaseView} />
      </div>
      <canvas
        ref={canvasRef}
        className="dsp-eq-phase-canvas"
        // A needle's face on every device: read as lights it is no needle.
        data-hand="own"
      />
    </div>
  );
};

export default DspPhaseMeter;
