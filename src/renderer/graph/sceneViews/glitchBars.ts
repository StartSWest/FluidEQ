/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAnalysisBand } from '../analysis/analysisFrame';
import {
  HEAT_STEPS,
  figureInk,
  hash01,
  heatInk,
  heatStep,
  glowComposite,
  type ISceneDrawn,
  type ISceneFrame,
  type ISceneMusic,
  type ISceneSpan,
  type ISceneStand,
} from './sceneFrame';
import {
  createPeakHold,
  createPieceRow,
  holdPeaks,
  layPieces,
  type IPeakHold,
  type IPieceRow,
} from './scenePieces';

/**
 * GLITCH BARS: a spectrum coming through a broken signal.
 *
 * The bars are drawn three times — a cyan ghost to one side, a magenta one
 * to the other, the true bars over both — and the split widens on the kick
 * and shivers with the treble. Every beat tears a couple of strips of the
 * picture, which slide sideways and back, and scanlines run across every
 * bar. With Lit peaks a split cap is held over each bar and falls back.
 *
 * NOTHING HERE JUMPS IN A FRAME (Ivan, 2026-12-16, of the Arcade theme's
 * graph: "too flashy ... not good for people"). The split used to follow the
 * beat's pulse, which is 1 the frame a beat lands, so both ghosts leapt 7 px
 * across every bar at once, and a torn strip appeared pushed and vanished
 * 170 ms later: the whole graph strobed on the beat, 43 % of it at once by
 * the scenes' flash meter (WCAG's line is 25 %). The split now eases towards
 * the beat and back, and a tear slides out and returns over half a second.
 *
 * Pieces is how many bars and Gap the space between them; Colour by colours
 * the true bars across the row, up their height, in one colour, or each by
 * its loudness (the ghosts stay the signal's own cyan and magenta); Outline
 * draws the bars as lines at the line width; Opacity is how solid they are;
 * Glow how bright the ghosts burn.
 */

/**
 * A bar never on a pitch smaller than this, in CSS pixels. Exported with the
 * functions below for the look's GPU painting (`engineLooks/glitchBarsLook.ts`).
 */
export const MIN_PITCH = 4;
/**
 * How long a torn strip stays torn, and how many a beat tears: long enough
 * that its slide out and back is a movement, not a flicker.
 */
const TEAR_MS = 520;
const TEARS_PER_BEAT = 2;
/** The farthest a strip is pushed, in CSS pixels, before the bass widens it. */
const TEAR_REACH = 36;
/**
 * How fast the ghosts' split follows the beat, as time constants: up within
 * about a tenth of a second, back over a third, so a kick opens it without a
 * leap.
 */
const SPLIT_RISE_MS = 110;
const SPLIT_FALL_MS = 340;

export interface ITear {
  /** Where the strip is, as shares of the band. */
  from: number;
  depth: number;
  /** How far it is pushed at the height of its slide, and now. */
  reach: number;
  shift: number;
  age: number;
}

export interface IGlitchBarsState {
  row: IPieceRow;
  peaks: IPeakHold;
  tears: ITear[];
  seed: number;
  /** How far the ghosts stand apart now, eased (`stepGlitchSplit`). */
  split: number;
  scanlines?: CanvasPattern | null;
}

/** The ghosts' split with no beat and no treble. */
const SPLIT_REST = 1.5;

export const createGlitchBarsState = (): IGlitchBarsState => ({
  row: createPieceRow(),
  peaks: createPeakHold(),
  tears: [],
  seed: 0,
  split: SPLIT_REST,
});

/** One dark line every three pixels, as a pattern to fill bars with. */
const scanlinePattern = (
  context: CanvasRenderingContext2D,
): CanvasPattern | null => {
  const tile = document.createElement('canvas');
  tile.width = 1;
  tile.height = 3;
  const tileContext = tile.getContext('2d');
  if (!tileContext) {
    return null;
  }
  tileContext.fillStyle = 'rgba(0, 0, 0, 0.42)';
  tileContext.fillRect(0, 2, 1, 1);
  return context.createPattern(tile, 'repeat');
};

/** Where one copy's row stands: its floor, which way up, how far a bar reaches. */
export const glitchStand = (band: IAnalysisBand): ISceneStand => ({
  floor: band.flipped ? band.top : band.bottom,
  up: band.flipped ? 1 : -1,
  reach: (band.bottom - band.top) * 0.9,
});

/** How far the ghosts would split now: wider on the kick, with the treble. */
export const glitchSplitTarget = (
  music: Pick<ISceneMusic, 'pulse' | 'treble'>,
) => SPLIT_REST + music.pulse * 5 + music.treble * 2;

/**
 * The ghosts' split this frame, eased towards `glitchSplitTarget` so the
 * beat's pulse, which is 1 the frame it lands, opens it without a leap.
 */
export const stepGlitchSplit = (
  state: IGlitchBarsState,
  music: Pick<ISceneMusic, 'pulse' | 'treble'>,
  deltaMs: number,
): number => {
  const target = glitchSplitTarget(music);
  const time = target > state.split ? SPLIT_RISE_MS : SPLIT_FALL_MS;
  state.split += (target - state.split) * (1 - Math.exp(-deltaMs / time));
  return state.split;
};

/** How bright the ghosts burn. */
export const ghostLight = (glow: number): number => 0.5 + glow * 0.35;

/** The signal's own ghost colours, the cyan one to the left. */
export const GHOST_LEFT: readonly [number, number, number] = [0, 240, 255];
export const GHOST_RIGHT: readonly [number, number, number] = [255, 0, 200];

/**
 * A beat tears a couple of strips; each slides sideways and back, its push
 * following a sine's square from nothing to `reach` and back to nothing
 * over `TEAR_MS`, so no frame moves it much further than the last.
 */
export const tearSignal = (
  state: IGlitchBarsState,
  music: Pick<ISceneMusic, 'onBeat' | 'bass'>,
  deltaMs: number,
): void => {
  if (music.onBeat) {
    for (let tear = 0; tear < TEARS_PER_BEAT; tear += 1) {
      state.seed += 1;
      state.tears.push({
        from: hash01(state.seed * 1.9) * 0.9,
        depth: 0.015 + 0.05 * hash01(state.seed * 3.3),
        reach:
          (hash01(state.seed * 5.1) - 0.5) * TEAR_REACH * (0.4 + music.bass),
        shift: 0,
        age: 0,
      });
    }
  }
  state.tears = state.tears.filter((tear) => {
    tear.age += deltaMs;
    tear.shift = tear.reach * Math.sin((Math.PI * tear.age) / TEAR_MS) ** 2;
    return tear.age < TEAR_MS;
  });
};

const drawCopy = (
  frame: ISceneFrame,
  band: IAnalysisBand,
  state: IGlitchBarsState,
  body: Path2D | undefined,
): void => {
  const { context, plot, colours, look } = frame;
  const { row } = state;
  const depth = band.bottom - band.top;
  const { floor, up, reach } = glitchStand(band);
  const span: ISceneSpan = {
    left: plot.left,
    right: plot.right,
    floor,
    head: floor + up * reach,
  };
  const groups = look.ink === 'heat' ? HEAT_STEPS : 1;
  const bars: Path2D[] = [];
  for (let group = 0; group < groups; group += 1) {
    bars.push(new Path2D());
  }
  const all = new Path2D();
  const caps = new Path2D();
  for (let piece = 0; piece < row.count; piece += 1) {
    const level = row.levels[piece];
    const height = Math.max(2, level * reach);
    const bar = new Path2D();
    bar.rect(
      row.lefts[piece],
      up < 0 ? floor - height : floor,
      row.body,
      height,
    );
    bars[look.ink === 'heat' ? heatStep(level) : 0].addPath(bar);
    all.addPath(bar);
    const held = state.peaks.held[piece] * reach;
    if (look.accents && held - height > 3) {
      caps.rect(row.lefts[piece], floor + up * held - 1.5, row.body, 3);
    }
  }
  const whole = figureInk(context, frame, span, 1);
  const { split } = state;
  const ghost = ghostLight(frame.glow);

  /** The whole picture once, pushed `shift` pixels sideways. */
  const paint = (shift: number) => {
    context.save();
    context.translate(shift, 0);
    context.globalCompositeOperation = glowComposite();
    context.globalAlpha = look.opacity * ghost;
    const drawGhost = (x: number, colour: string, shape: Path2D) => {
      context.save();
      context.translate(x, 0);
      if (look.filled) {
        context.fillStyle = colour;
        context.fill(shape);
      } else {
        context.strokeStyle = colour;
        context.lineWidth = look.lineWidth;
        context.stroke(shape);
      }
      context.restore();
    };
    const left = `rgb(${GHOST_LEFT.join(', ')})`;
    const right = `rgb(${GHOST_RIGHT.join(', ')})`;
    drawGhost(-split, left, all);
    drawGhost(split, right, all);
    drawGhost(-split, left, caps);
    drawGhost(split, right, caps);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = look.opacity;
    bars.forEach((path, group) => {
      const fill = look.ink === 'heat' ? heatInk(colours, group, 1) : whole;
      if (look.filled) {
        context.fillStyle = fill;
        context.fill(path);
      } else {
        context.strokeStyle = fill;
        context.lineWidth = look.lineWidth;
        context.stroke(path);
      }
    });
    context.fillStyle = figureInk(context, frame, span, 1, 0.55);
    context.fill(caps);
    if (look.filled && state.scanlines) {
      context.fillStyle = state.scanlines;
      context.fill(all);
    }
    context.restore();
  };

  paint(0);
  if (look.filled) {
    body?.addPath(all);
  }
  // The torn strips: cut out and put back pushed sideways.
  state.tears.forEach((tear) => {
    const top = band.top + tear.from * depth;
    const strip = tear.depth * depth;
    context.save();
    context.beginPath();
    context.rect(plot.left - 40, top, plot.right - plot.left + 80, strip);
    context.clip();
    context.clearRect(plot.left - 40, top, plot.right - plot.left + 80, strip);
    paint(tear.shift);
    context.restore();
  });
};

export const drawGlitchBars = (
  frame: ISceneFrame,
  state: IGlitchBarsState,
): ISceneDrawn => {
  const { music, context } = frame;
  if (state.scanlines === undefined) {
    state.scanlines = scanlinePattern(context);
  }
  const row = layPieces(frame, state.row, MIN_PITCH);
  const falling = holdPeaks(state.peaks, row.levels, row.count, frame.deltaMs);
  tearSignal(state, music, frame.deltaMs);
  stepGlitchSplit(state, music, frame.deltaMs);
  const body = frame.look.textured ? new Path2D() : undefined;
  frame.bands.forEach((band) => drawCopy(frame, band, state, body));
  return {
    moving: state.tears.length > 0 || (falling && frame.look.accents),
    body,
  };
};
