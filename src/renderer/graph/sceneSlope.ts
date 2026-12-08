import { TILT_PIVOT_HZ } from 'common/graphAnalysis';
import { easeFactor } from './analysis/analysisFrame';

/**
 * The graph's analyser slope, on the spectrum a scene hears.
 *
 * The slope (View menu, `graphScaleSettings.ts`) tips the analyser's line up
 * toward the treble, and a scene was handed the spectrum untipped, so with a
 * Plus scene on the row went grey: a choice that changed nothing. Scenes now
 * hear it, on the graph and in the Studio alike (Ivan, 2026-12-08: "add
 * slope and graph options like we have on the graph", and "make slope
 * available for plus scenes in graph"), by the analyser's own rule
 * (`readAnalysisView` in `drawAnalysisView.ts`) so a tower and the line beside
 * it agree:
 *
 * - each point lifted by `slope * log2(f / 1 kHz)` decibels, nothing at 1 kHz;
 * - the lift lets go of the floor over its bottom few decibels, or silence
 *   reads as a rising diagonal of lit treble with no music behind it;
 * - whatever the lift pushes past the top lets the whole spectrum down by as
 *   much at once, and gives it back slowly once the music stops needing it,
 *   so the treble is tipped up rather than flattened along the ceiling.
 *
 * Off, and with nothing left to give back, the points pass through untouched:
 * a scene hears exactly what it heard before the slope reached it.
 */

/** The bottom of the range the lift fades in over: the analyser's 6 dB. */
const FLOOR_GRIP_DB = 6;

/** How slowly room let down for the slope comes back: the analyser's. */
const ROOM_HALF_LIFE_MS = 1400;

/** Under this the room left to give back is nothing at all, in dB. */
const ROOM_SETTLED_DB = 0.01;

export interface ISpectrumPoint {
  x: number;
  y: number;
}

export interface ISceneSlope {
  /**
   * `points` (frequency, dB) as a scene hears them under `slopeDbPerOctave`,
   * on a scale from `minGain` to `maxGain`. The same array back while there
   * is nothing to do; otherwise one the slope owns, rewritten each call.
   */
  apply(
    points: readonly ISpectrumPoint[],
    slopeDbPerOctave: number,
    minGain: number,
    maxGain: number,
    deltaMs: number,
  ): readonly ISpectrumPoint[];
}

export const createSceneSlope = (): ISceneSlope => {
  /** How far the spectrum is let down to keep the tipped treble in, in dB. */
  let room = 0;
  const tipped: ISpectrumPoint[] = [];
  return {
    apply: (points, slopeDbPerOctave, minGain, maxGain, deltaMs) => {
      if (slopeDbPerOctave === 0 && room > -ROOM_SETTLED_DB) {
        room = 0;
        return points;
      }
      while (tipped.length < points.length) {
        tipped.push({ x: 0, y: 0 });
      }
      tipped.length = points.length;
      let tallest = -Infinity;
      for (let index = 0; index < points.length; index += 1) {
        const { x, y } = points[index];
        const grip = Math.min(1, Math.max(0, (y - minGain) / FLOOR_GRIP_DB));
        const lift =
          x > 0 ? slopeDbPerOctave * Math.log2(x / TILT_PIVOT_HZ) * grip : 0;
        tipped[index].x = x;
        tipped[index].y = y + lift;
        tallest = Math.max(tallest, y + lift);
      }
      const wanted = tallest > maxGain ? maxGain - tallest : 0;
      room =
        wanted < room
          ? wanted
          : room + (wanted - room) * easeFactor(deltaMs, ROOM_HALF_LIFE_MS);
      for (let index = 0; index < tipped.length; index += 1) {
        tipped[index].y += room;
      }
      return tipped;
    },
  };
};
