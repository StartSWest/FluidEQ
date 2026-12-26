/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { readInk, readTextInk } from '../utils/theme';
import { IMaximizerSettings } from '../../common/dsp/chain';
import LiveFigure from '../components/LiveFigure';
import { useTranslation } from '../utils/I18nContext';
import { readDspMaximizerReduction, readDspPeak } from './store';
import { IGraphLoopFrame, startGraphLoop } from './graphLoop';
import { publishStagePlot } from './lens/stagePlot';
import { paintWaveBars } from './plainPictures';
import { scaleEndInk } from './scaleInk';
import {
  COUNTER_CSS,
  counterInk,
  BASE_CURVE_CSS,
  baseCurveInk,
} from './dspInks';
import writeLiveText from '../utils/liveText';
import useCanvasSize from './useCanvasSize';
import createMaximizerReadout from './maximizerReadout';

/**
 * What the Maximizer did to the last six seconds of the record.
 *
 * Deliberately NOT the frequency plot the EQ, Exciter and Master pages draw.
 * A limiter has no frequency axis to have an opinion about — it treats 40 Hz
 * and 12 kHz identically and acts on the level of the moment — so a spectrum
 * behind this stage would be the same picture the two pages either side of it
 * already draw, with nothing of this stage in it.
 *
 * The axis that means something here is TIME, and the shape that means
 * something is the envelope: a wave that grows until it meets the ceiling and
 * then goes flat along the top is exactly what maximizing looks like and what
 * it sounds like. The band above the ceiling is the part that was held
 * down — drawn from the same reading the meter reports, so the picture cannot
 * disagree with the number beside it.
 *
 * Everything here is read inside the frame loop from plain module values
 * rather than through React state. The reduction changes every audio block; a
 * state update per block is a repaint at a rate no display can show and the
 * reconciler cannot afford.
 */

/** How much history the strip holds. Long enough to see a release recover. */
const WINDOW_MS = 6_000;

/**
 * One column per this many milliseconds, so the strip scrolls at the same
 * speed on a 60 Hz panel and a 144 Hz one. Between columns the loop keeps the
 * PEAK of everything it saw: a limiter display that averages its samples is a
 * display that misses the transient the limiter exists for.
 */
const SAMPLE_MS = 33;

const HISTORY = Math.ceil(WINDOW_MS / SAMPLE_MS) + 1;

/** The envelope's floor. Below this the wave is a line at the axis. */
const FLOOR_DB = -30;

/**
 * Headroom above full scale, and the reason this display works at all.
 *
 * The scale used to stop at 0 dBFS, which is where a ceiling of −1 dB sits two
 * percent from the top of the plot — leaving the band between the ceiling and
 * the peak that was held down nowhere to be drawn. What the limiter caught is
 * ABOVE full scale by definition: it is the level the signal would have
 * reached, and it is the whole subject of this picture.
 */
const TOP_DB = 6;

/** Full deflection of the reduction meter, matching the old bar's scale. */
const GR_FULL_SCALE_DB = 12;

/** Decay toward rest, so a short reduction stays visible long enough to read. */
const RELEASE_PER_FRAME = 0.82;

/** The peak-hold tick falls this far per frame once it starts moving. */
const PEAK_HOLD_FALL_DB = 0.035;

const PAD_L = 38;
/** Room for the reduction meter and its scale, which live in this margin. */
const PAD_R = 62;
/**
 * The legend and the status chips own two fixed rows above the plot, at the
 * heights the stylesheet puts them. Drawing the wave under either one made the
 * readings look like they were labelling whatever passed behind them.
 */
const PAD_T = 64;
const PAD_B = 22;

/** The least distance between two figures of a scale, in pixels. */
const FIGURE_HEIGHT = 11;
const GRID_DB = [0, -6, -12, -24];
const GR_TICKS_DB = [0, 3, 6, 12];

const GRAPH_FONT =
  '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

/**
 * The figures at their widest, for the boxes they are laid out in on their
 * own (`LiveFigure`). Twelve decibels of drive over a ceiling as low as -12
 * cannot ask for a reduction of 100 dB; the output reads to within half a
 * decibel of -120 dBFS before it is a dash.
 */
const DEPTH_WIDEST = ['-00.0 dB'];
const OUTPUT_WIDEST = ['-000.0 dBFS'];

/** Below this the output is nothing, and says so with a dash. */
const OUTPUT_FLOOR_DB = -119.5;

const amplitudeDb = (value: number): number =>
  value > 1e-6 ? 20 * Math.log10(value) : -120;

interface IDspMaximizerGraphProps {
  maximizer: IMaximizerSettings;
}

const DspMaximizerGraph = ({ maximizer }: IDspMaximizerGraphProps) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reductionRef = useRef<HTMLSpanElement | null>(null);
  const holdRef = useRef<HTMLSpanElement | null>(null);
  const outputRef = useRef<HTMLSpanElement | null>(null);
  /**
   * The output's dash and its figure, one of them showing.
   *
   * Two elements rather than one figure that also holds the dash: a figure
   * keeps the width of its widest reading, and the dash standing alone in a
   * box as wide as -119.5 dBFS would leave a long empty chip on every page
   * with nothing playing. The swap happens only when the output starts or
   * stops, which is when the chip changed width before too.
   */
  const outputRestRef = useRef<HTMLSpanElement | null>(null);
  const outputReadingRef = useRef<HTMLSpanElement | null>(null);
  const isReadingRef = useRef(false);
  /**
   * The strip, oldest first, written as a ring so scrolling costs one index.
   *
   * Two parallel arrays rather than one array of objects: this is rewritten
   * thirty times a second and read in full on every frame, and the pair are
   * always written together.
   */
  const levels = useRef(new Float32Array(HISTORY).fill(-120));
  const depths = useRef(new Float32Array(HISTORY));
  const writeAt = useRef(0);
  const pendingLevel = useRef(-120);
  const pendingDepth = useRef(0);
  const sampledAt = useRef(0);
  const heldDepth = useRef(0);
  const peakHold = useRef(0);
  /** The running loop's way in, for a render that has to reach the canvas. */
  const redraw = useRef<(() => void) | undefined>(undefined);
  /**
   * A frame drawn at once, for a new box: it is reported before the frame it
   * arrived in is painted, and a frame asked for instead would show the old
   * picture stretched over the new box until the next one.
   */
  const paintNow = useRef<(() => void) | undefined>(undefined);
  const size = useCanvasSize(canvasRef, () => paintNow.current?.());

  const { ceilingDb, enabled } = maximizer;

  useEffect(() => {
    const readout = createMaximizerReadout();
    if (!enabled) {
      heldDepth.current = 0;
      peakHold.current = 0;
      writeLiveText(reductionRef.current, '0.0 dB');
      writeLiveText(holdRef.current, '0.0 dB');
    }
    const paint = ({ schedule }: IGraphLoopFrame) => {
      const textInk = readTextInk();
      // What was held down, and the ceiling it was held under (`counterInk`).
      const heldInk = counterInk();
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) {
        // Waiting on the document rather than on the engine, so asked for
        // again whether or not anything is playing.
        schedule();
        return;
      }

      const now = performance.now();
      const levelDb = amplitudeDb(readDspPeak());
      // The published figure is the deepest sample of its block and is never
      // positive; everything here works in the magnitude of it.
      const depthDb = enabled ? Math.abs(readDspMaximizerReduction()) : 0;
      pendingLevel.current = Math.max(pendingLevel.current, levelDb);
      pendingDepth.current = Math.max(pendingDepth.current, depthDb);
      if (now - sampledAt.current >= SAMPLE_MS) {
        levels.current[writeAt.current] = pendingLevel.current;
        depths.current[writeAt.current] = pendingDepth.current;
        writeAt.current = (writeAt.current + 1) % HISTORY;
        pendingLevel.current = levelDb;
        pendingDepth.current = depthDb;
        sampledAt.current = now;
      }

      heldDepth.current =
        depthDb > heldDepth.current
          ? depthDb
          : heldDepth.current * RELEASE_PER_FRAME +
            depthDb * (1 - RELEASE_PER_FRAME);
      peakHold.current =
        heldDepth.current > peakHold.current
          ? heldDepth.current
          : Math.max(heldDepth.current, peakHold.current - PEAK_HOLD_FALL_DB);

      const reading = readout.sample(now, {
        reductionDb: depthDb,
        peakHoldDb: peakHold.current,
        outputDb: levelDb,
      });
      if (reading) {
        writeLiveText(
          reductionRef.current,
          reading.reductionDb < 0.05
            ? '0.0 dB'
            : `-${reading.reductionDb.toFixed(1)} dB`,
        );
        writeLiveText(
          holdRef.current,
          reading.peakHoldDb < 0.05
            ? '0.0 dB'
            : `-${reading.peakHoldDb.toFixed(1)} dB`,
        );
        const isReading = reading.outputDb > OUTPUT_FLOOR_DB;
        if (isReading) {
          writeLiveText(
            outputRef.current,
            `${reading.outputDb.toFixed(1)} dBFS`,
          );
        }
        if (isReading !== isReadingRef.current) {
          isReadingRef.current = isReading;
          if (outputRestRef.current) {
            outputRestRef.current.hidden = isReading;
          }
          if (outputReadingRef.current) {
            outputReadingRef.current.hidden = !isReading;
          }
        }
      }

      // The box from the observer, never read here: see `useCanvasSize`.
      // Nothing to draw into until it has reported one.
      const { width, height } = size.current;
      if (width < 1 || height < 1) {
        return;
      }
      const ratio = Math.max(1, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      const plotWidth = Math.max(1, width - PAD_L - PAD_R);
      const plotHeight = Math.max(1, height - PAD_T - PAD_B);
      const centreY = PAD_T + plotHeight / 2;
      const halfHeight = plotHeight / 2 - 2;
      /** Level in dB to a half-height, which is what mirrors into a wave. */
      const reach = (db: number): number =>
        ((Math.max(FLOOR_DB, Math.min(TOP_DB, db)) - FLOOR_DB) /
          (TOP_DB - FLOOR_DB)) *
        halfHeight;
      const columnX = (index: number): number =>
        PAD_L + (index / (HISTORY - 1)) * plotWidth;

      publishStagePlot(canvas, {
        left: PAD_L,
        right: width - PAD_R,
        top: PAD_T,
        floor: PAD_T + plotHeight,
        y: (db) => centreY - reach(db),
      });
      const isPlain = scaleEndInk() !== undefined;

      context.font = GRAPH_FONT;
      context.textBaseline = 'middle';

      // A low picture brings the lines nearer than a figure is tall.
      let written = -Infinity;
      GRID_DB.forEach((db) => {
        const offset = reach(db);
        [centreY - offset, centreY + offset].forEach((y, half) => {
          const line = Math.round(y) + 0.5;
          context.strokeStyle = db === 0 ? readInk(0.14) : readInk(0.06);
          context.beginPath();
          context.moveTo(PAD_L, line);
          context.lineTo(width - PAD_R, line);
          context.stroke();
          if (half === 0 && Math.abs(line - written) >= FIGURE_HEIGHT) {
            written = line;
            context.fillStyle = textInk;
            context.textAlign = 'right';
            context.fillText(`${db}`, PAD_L - 6, line);
          }
        });
      });

      // Time runs left to right and the newest column is the right edge, so
      // "now" is where the eye already is when a peak arrives.
      context.textAlign = 'center';
      context.fillStyle = textInk;
      for (let second = WINDOW_MS / 1_000; second >= 1; second -= 1) {
        const x = PAD_L + plotWidth * (1 - (second * 1_000) / WINDOW_MS);
        const line = Math.round(x) + 0.5;
        context.strokeStyle = readInk(0.05);
        context.beginPath();
        context.moveTo(line, PAD_T);
        context.lineTo(line, height - PAD_B);
        context.stroke();
        context.fillText(`-${second}s`, x, height - PAD_B / 2);
      }
      context.fillText(
        t('dsp.maximizer.graph.now'),
        width - PAD_R,
        height - PAD_B / 2,
      );

      const ceilingReach = reach(ceilingDb);

      /**
       * What was held down, between the ceiling and where the peak would have
       * landed without the limiter.
       *
       * The would-be level is the output plus the reduction that was applied
       * to reach it, which is the one honest way to draw the input of a stage
       * whose input is never metered on its own.
       */
      if (isPlain) {
        paintWaveBars(context, {
          count: HISTORY,
          columnX,
          centreY,
          reachAt: (index) => {
            const at = (writeAt.current + index) % HISTORY;
            const played = reach(levels.current[at]);
            return {
              played,
              asked: enabled
                ? reach(levels.current[at] + depths.current[at])
                : played,
            };
          },
          ceiling: enabled ? ceilingReach : halfHeight,
          ink: baseCurveInk(),
          heldInk,
        });
      } else if (enabled) {
        context.beginPath();
        for (let index = 0; index < HISTORY; index += 1) {
          const at = (writeAt.current + index) % HISTORY;
          const wouldBe = reach(levels.current[at] + depths.current[at]);
          context.lineTo(columnX(index), centreY - wouldBe);
        }
        for (let index = HISTORY - 1; index >= 0; index -= 1) {
          const at = (writeAt.current + index) % HISTORY;
          const wouldBe = reach(levels.current[at] + depths.current[at]);
          context.lineTo(
            columnX(index),
            centreY - Math.min(wouldBe, ceilingReach),
          );
        }
        context.closePath();
        context.fillStyle = `rgba(${heldInk},0.22)`;
        context.fill();
        context.strokeStyle = `rgba(${heldInk},0.5)`;
        context.lineWidth = 1;
        context.stroke();

        context.beginPath();
        for (let index = 0; index < HISTORY; index += 1) {
          const at = (writeAt.current + index) % HISTORY;
          const wouldBe = reach(levels.current[at] + depths.current[at]);
          context.lineTo(columnX(index), centreY + wouldBe);
        }
        for (let index = HISTORY - 1; index >= 0; index -= 1) {
          const at = (writeAt.current + index) % HISTORY;
          const wouldBe = reach(levels.current[at] + depths.current[at]);
          context.lineTo(
            columnX(index),
            centreY + Math.min(wouldBe, ceilingReach),
          );
        }
        context.closePath();
        context.fillStyle = `rgba(${heldInk},0.22)`;
        context.fill();
        context.strokeStyle = `rgba(${heldInk},0.5)`;
        context.stroke();
      }

      // The wave itself, mirrored about the axis. One path for both halves:
      // out along the top and back along the bottom. In its own colours
      // whether or not the stage runs: a switched-off stage dims the whole
      // picture (`.is-off`), as every DSP graph does.
      if (!isPlain) {
        const ink = baseCurveInk();
        context.beginPath();
        for (let index = 0; index < HISTORY; index += 1) {
          const at = (writeAt.current + index) % HISTORY;
          context.lineTo(columnX(index), centreY - reach(levels.current[at]));
        }
        for (let index = HISTORY - 1; index >= 0; index -= 1) {
          const at = (writeAt.current + index) % HISTORY;
          context.lineTo(columnX(index), centreY + reach(levels.current[at]));
        }
        context.closePath();
        const body = context.createLinearGradient(
          0,
          PAD_T,
          0,
          PAD_T + plotHeight,
        );
        body.addColorStop(0, `rgba(${ink},0.3)`);
        body.addColorStop(0.5, `rgba(${ink},0.16)`);
        body.addColorStop(1, `rgba(${ink},0.3)`);
        context.fillStyle = body;
        context.fill();
        context.strokeStyle = `rgba(${ink},0.9)`;
        context.lineWidth = 1.4;
        context.stroke();
      }

      // The ceiling last of the plot layers, because it is the line every
      // other layer is drawn to be read against.
      context.save();
      context.setLineDash([4, 5]);
      context.strokeStyle = `rgba(${heldInk},0.86)`;
      context.lineWidth = 1.4;
      [centreY - ceilingReach, centreY + ceilingReach].forEach((y) => {
        context.beginPath();
        context.moveTo(PAD_L, y);
        context.lineTo(width - PAD_R, y);
        context.stroke();
      });
      context.restore();
      context.textAlign = 'left';
      context.fillStyle = `rgba(${heldInk},0.9)`;
      // Under its own line rather than over it: the ceiling sits high in the
      // plot by design, and a label above it would be printed on the status
      // chips or clipped away entirely.
      context.fillText(
        `${ceilingDb.toFixed(1)} dBTP`,
        PAD_L + 6,
        centreY - ceilingReach + 10,
      );

      /**
       * The reduction meter, in the margin and hanging from the top.
       *
       * A depth, not a level: it grows downward from zero because what it
       * measures is how far the limiter is pulling the signal down. Drawn as
       * part of the same canvas so it shares the plot's own vertical space and
       * cannot drift out of step with the held band beside it.
       */
      const meterX = width - PAD_R + 14;
      const meterWidth = 16;
      context.fillStyle = readInk(0.06);
      context.fillRect(meterX, PAD_T, meterWidth, plotHeight);
      const depthHeight =
        Math.min(1, heldDepth.current / GR_FULL_SCALE_DB) * plotHeight;
      if (depthHeight > 0.5) {
        const meterInk = context.createLinearGradient(
          0,
          PAD_T,
          0,
          PAD_T + plotHeight,
        );
        meterInk.addColorStop(0, `rgba(${baseCurveInk()},0.85)`);
        meterInk.addColorStop(1, `rgba(${heldInk},0.95)`);
        context.fillStyle = meterInk;
        context.fillRect(meterX, PAD_T, meterWidth, depthHeight);
      }
      if (peakHold.current > 0.05) {
        const holdY =
          PAD_T + Math.min(1, peakHold.current / GR_FULL_SCALE_DB) * plotHeight;
        context.fillStyle = `rgba(${heldInk},0.95)`;
        context.fillRect(meterX, Math.round(holdY), meterWidth, 2);
      }
      context.textAlign = 'left';
      context.fillStyle = textInk;
      GR_TICKS_DB.forEach((db) => {
        const y = PAD_T + (db / GR_FULL_SCALE_DB) * plotHeight;
        context.fillText(db === 0 ? '0' : `-${db}`, meterX + meterWidth + 5, y);
      });
    };

    const loop = startGraphLoop(paint, {
      canvas: () => canvasRef.current,
      /**
       * The strip empties when the engine lets go.
       *
       * A column is written per sample interval, so a loop that stops and
       * resumes later would butt the moment audio returned against the moment
       * it stopped and present six unbroken seconds. The floor and a zero
       * depth are what "nothing has been measured" looks like here.
       */
      onEngineGone: () => {
        levels.current.fill(-120);
        depths.current.fill(0);
        writeAt.current = 0;
        pendingLevel.current = -120;
        pendingDepth.current = 0;
        // Restarted, not zeroed. A zero here is a sample clock that elapsed
        // long ago, so the very next frame — the one drawing the emptied strip
        // — would commit a column from the readings that were current when the
        // engine stopped, and the strip would clear to a single stale mark.
        sampledAt.current = performance.now();
        heldDepth.current = 0;
        peakHold.current = 0;
        readout.reset();
        writeLiveText(reductionRef.current, '0.0 dB');
        writeLiveText(holdRef.current, '0.0 dB');
        isReadingRef.current = false;
        if (outputRestRef.current) {
          outputRestRef.current.hidden = false;
        }
        if (outputReadingRef.current) {
          outputReadingRef.current.hidden = true;
        }
      },
    });
    redraw.current = loop.schedule;
    paintNow.current = loop.paint;
    return () => {
      redraw.current = undefined;
      paintNow.current = undefined;
      loop.stop();
    };
  }, [ceilingDb, enabled, size, t]);

  // Repaint when anything drawn changes. The loop only turns while the engine
  // is publishing, so the ceiling line reaches the canvas through here while
  // nothing is playing.
  useEffect(() => {
    redraw.current?.();
  });

  return (
    <div
      className={`dsp-eq-plot dsp-maximizer-display${enabled ? '' : ' is-off'}`}
    >
      <canvas
        ref={canvasRef}
        className="dsp-eq-graph dsp-maximizer-canvas"
        aria-hidden="true"
      />
      {/* Live numbers as text rather than as canvas glyphs: these are the
          readings somebody quotes when they report what the stage did, and
          text can be selected, translated and read aloud. Each rewritten one
          is laid out on its own (`LiveFigure`): the row they stand in is
          placed by its auto size, so new text there laid the window out. */}
      <div className="dsp-master-status dsp-maximizer-status" aria-live="off">
        <span className={enabled ? 'is-fixed' : 'is-warning'}>
          {t('dsp.maximizer.reduction')}
          <b>
            <LiveFigure
              className="dsp-status-figure"
              widest={DEPTH_WIDEST}
              textRef={reductionRef}
            >
              0.0 dB
            </LiveFigure>
          </b>
        </span>
        <span className="is-safe">
          {t('dsp.maximizer.graph.peakHold')}
          <b>
            <LiveFigure
              className="dsp-status-figure"
              widest={DEPTH_WIDEST}
              textRef={holdRef}
            >
              0.0 dB
            </LiveFigure>
          </b>
        </span>
        <span className="is-safe">
          {t('dsp.maximizer.graph.output')}
          <b>
            <span ref={outputRestRef}>—</span>
            <span ref={outputReadingRef} hidden>
              <LiveFigure
                className="dsp-status-figure"
                widest={OUTPUT_WIDEST}
                textRef={outputRef}
              />
            </span>
          </b>
        </span>
        <span className="is-safe">
          {t('dsp.maximizer.drive')}
          <b>{`${maximizer.driveDb > 0 ? '+' : ''}${maximizer.driveDb.toFixed(1)} dB`}</b>
        </span>
      </div>
      <ul className="dsp-eq-legend dsp-master-legend">
        <li className="dsp-eq-legend-item">
          <span
            className="dsp-eq-legend-mark is-filled"
            style={{
              color: `color-mix(in srgb, ${BASE_CURVE_CSS} 60%, transparent)`,
            }}
          />
          {t('dsp.maximizer.graph.output')}
          <span className="dsp-eq-legend-scale">dBFS</span>
        </li>
        <li className="dsp-eq-legend-item">
          <span
            className="dsp-eq-legend-mark is-filled"
            style={{
              color: `color-mix(in srgb, ${COUNTER_CSS} 60%, transparent)`,
            }}
          />
          {t('dsp.maximizer.graph.held')}
        </li>
        <li className="dsp-eq-legend-item">
          <span
            className="dsp-eq-legend-mark is-dashed"
            style={{ color: COUNTER_CSS }}
          />
          {t('dsp.maximizer.ceiling')}
          <span className="dsp-eq-legend-scale">dBTP</span>
        </li>
      </ul>
    </div>
  );
};

export default DspMaximizerGraph;
