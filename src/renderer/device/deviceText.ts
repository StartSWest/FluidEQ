/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMarkNode } from './deviceMarkup';
import { numberOr } from './deviceNumbers';

/**
 * The words of a theme's device. They are live text in twelve languages, so
 * each says the width it has (`data-fit`), and one too long for it is brought
 * in here, by one rule for every device: its letters closer together, then a
 * second line where it may have one (`data-lines`), then smaller, never under
 * `LEAST_SIZE` of what was drawn.
 */

export type TDeviceContext =
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** The smallest a word may be made, as a share of its drawn size. */
export const LEAST_SIZE = 0.74;
/** What is left of a word's letter spacing when it has to be closer. */
const CLOSER = 0.4;

export interface ILetters {
  size: number;
  family: string;
  weight: string;
  slant: string;
  spacing: number;
  /** The paint and its strength, resolved by the painter. */
  fill: string;
  strength: number;
}

export interface IWordRun {
  words: string;
  letters: ILetters;
  dx: number;
  dy: number;
}

export interface IWordLine {
  runs: IWordRun[];
  y: number;
  width: number;
}

/** The letters an element asks for, over the ones round it. */
export const lettersOf = (
  at: Readonly<Record<string, string>>,
  round: ILetters,
): ILetters => ({
  size: numberOr(at['font-size'], round.size),
  family: at['font-family'] ?? round.family,
  weight: at['font-weight'] ?? round.weight,
  slant: at['font-style'] ?? round.slant,
  spacing: numberOr(at['letter-spacing'], round.spacing),
  fill: at.fill ?? round.fill,
  strength: numberOr(at['fill-opacity'], round.strength),
});

/** A family of more than one word is quoted, or a digit in it breaks it. */
const familyText = new Map<string, string>();
const quotedFamily = (family: string): string => {
  const known = familyText.get(family);
  if (known !== undefined) {
    return known;
  }
  const quoted = family
    .split(',')
    .map((name) => name.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean)
    .map((name) => (/^[a-z-]+$/.test(name) ? name : `"${name}"`))
    .join(', ');
  familyText.set(family, quoted);
  return quoted;
};

const wear = (context: TDeviceContext, letters: ILetters) => {
  context.font = `${letters.slant} ${letters.weight} ${letters.size}px ${quotedFamily(letters.family)}`;
  context.letterSpacing = `${letters.spacing}px`;
};

/** Widths already asked for: the same words stand on a device for minutes. */
const widths = new Map<string, number>();
const MOST_WIDTHS = 4000;

export const widthOfRun = (
  context: TDeviceContext,
  { words, letters, dx }: IWordRun,
): number => {
  const key = `${letters.slant}|${letters.weight}|${letters.size}|${letters.family}|${letters.spacing}|${words}`;
  const known = widths.get(key);
  if (known !== undefined) {
    return known + dx;
  }
  wear(context, letters);
  const { width } = context.measureText(words);
  if (widths.size >= MOST_WIDTHS) {
    widths.clear();
  }
  widths.set(key, width);
  return width + dx;
};

const widthOfRuns = (context: TDeviceContext, runs: readonly IWordRun[]) =>
  runs.reduce((sum, run) => sum + widthOfRun(context, run), 0);

/** The element's words with every part in its own letters, spaces as one. */
const runsOf = (
  node: IMarkNode,
  letters: ILetters,
  into: IWordRun[] = [],
): IWordRun[] => {
  let dx = numberOr(node.at.dx, 0);
  let dy = numberOr(node.at.dy, 0);
  node.kids.forEach((kid) => {
    if (kid.tag === '#') {
      const words = kid.words.replace(/\s+/g, ' ');
      if (words) {
        into.push({ words, letters, dx, dy });
        dx = 0;
        dy = 0;
      }
    } else if (kid.tag === 'tspan') {
      runsOf(kid, lettersOf(kid.at, letters), into);
    }
  });
  return into;
};

const trimmed = (runs: readonly IWordRun[]): IWordRun[] => {
  const kept = runs.map((run) => ({ ...run }));
  if (kept.length > 0) {
    kept[0].words = kept[0].words.trimStart();
    const last = kept[kept.length - 1];
    last.words = last.words.trimEnd();
  }
  return kept.filter(({ words }) => words.length > 0);
};

const resized = (
  runs: readonly IWordRun[],
  share: number,
  closer: number,
): IWordRun[] =>
  runs.map((run) => ({
    ...run,
    dx: run.dx * share,
    letters: {
      ...run.letters,
      size: run.letters.size * share,
      spacing: run.letters.spacing * closer,
    },
  }));

/**
 * Where a line may be broken: after a space or a hyphen, and between any two
 * signs of Chinese or Japanese but before a mark that closes. Never at a space
 * that holds two things together: a no-break one (6 dB), and in French the one
 * before : ; ! ? and » or after «, which left a colon at the head of a line.
 */
const PIECES =
  /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff][\u3001\u3002\uff01\uff09\uff0c\uff1a\uff1b\uff1f\u300d\u300f\u30fc]*|(?:«\s+|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff-]|[\u00a0\u202f]|\s+(?=[:;!?»]))+-?\s*|\s+|-/gu;

/** The signs from one place to another, each still in its own letters. */
const between = (
  runs: readonly IWordRun[],
  start: number,
  end: number,
): IWordRun[] => {
  const kept: IWordRun[] = [];
  let passed = 0;
  runs.forEach((run) => {
    const first = Math.max(start - passed, 0);
    const words = run.words.slice(first, Math.max(end - passed, 0));
    if (words) {
      kept.push({ ...run, words, dx: first > 0 ? 0 : run.dx });
    }
    passed += run.words.length;
  });
  return trimmed(kept);
};

/** The same with one line more: each end tries every place to start it. */
const oneLineMore = (
  before: readonly number[],
  reach: readonly number[],
  line: number,
) => {
  const starts: number[] = reach.map(() => 0);
  const least = reach.map((_, end) => {
    let best = Infinity;
    for (let start = line - 1; start < end; start += 1) {
      const longest = Math.max(before[start], reach[end] - reach[start]);
      if (longest < best) {
        best = longest;
        starts[end] = start;
      }
    }
    return best;
  });
  return { starts, least };
};

/** The runs in so many lines, broken where the longest of them is shortest. */
const inLines = (
  context: TDeviceContext,
  runs: readonly IWordRun[],
  count: number,
): IWordRun[][] | null => {
  const pieces =
    runs
      .map((run) => run.words)
      .join('')
      .match(PIECES) ?? [];
  if (pieces.length < count) {
    return null;
  }
  const places = [0];
  pieces.forEach((piece) => {
    places.push(places[places.length - 1] + piece.length);
  });
  const reach = places.map((place) =>
    widthOfRuns(context, between(runs, 0, place)),
  );
  // least[i]: how long the longest line has to be with the first i pieces in
  // as many lines as have been counted. from[lines][i]: where its last starts.
  let least = reach.slice();
  const from: number[][] = [];
  for (let line = 2; line <= count; line += 1) {
    const step = oneLineMore(least, reach, line);
    from.push(step.starts);
    least = step.least;
  }
  const lines: IWordRun[][] = [];
  let end = pieces.length;
  for (let line = count - 2; line >= 0; line -= 1) {
    const start = from[line][end];
    lines.unshift(between(runs, places[start], places[end]));
    end = start;
  }
  lines.unshift(between(runs, 0, places[end]));
  return lines.every((line) => line.length > 0) ? lines : null;
};

export interface ISetWords {
  lines: IWordLine[];
  anchor: string;
  x: number;
  /** The size it is painted at, as a share of the size drawn. */
  share: number;
  /** How far past its place it still reaches, in the device's own units. */
  over: number;
}

/**
 * A text laid out: its lines, each at its height. Several lines stand about
 * the place of one, half above and half below; with `data-grow="down"` the
 * first keeps that place and the others go under it.
 */
export const setWords = (
  context: TDeviceContext,
  node: IMarkNode,
  round: ILetters,
): ISetWords => {
  const { at } = node;
  const x = numberOr(at.x, 0);
  const y = numberOr(at.y, 0);
  const anchor = at['text-anchor'] ?? 'start';
  const runs = trimmed(runsOf(node, lettersOf(at, round)));
  const width = widthOfRuns(context, runs);
  const most = numberOr(at['data-fit'], Infinity);
  const one = (line: IWordRun[], share: number): ISetWords => {
    const wide = widthOfRuns(context, line);
    return {
      lines: [{ runs: line, y, width: wide }],
      anchor,
      x,
      share,
      over: Math.max(0, wide - most),
    };
  };
  if (width <= most) {
    return one(runs, 1);
  }
  const close = resized(runs, 1, CLOSER);
  const closeWidth = widthOfRuns(context, close);
  if (closeWidth <= most) {
    return one(close, 1);
  }
  const allowed = numberOr(at['data-lines'], 1);
  let broken: IWordRun[][] | null = null;
  for (let count = 2; count <= allowed; count += 1) {
    const lines = inLines(context, close, count);
    if (!lines) {
      break;
    }
    broken = lines;
    if (lines.every((line) => widthOfRuns(context, line) <= most)) {
      break;
    }
  }
  if (broken) {
    const longest = Math.max(
      ...broken.map((line) => widthOfRuns(context, line)),
    );
    const share = Math.min(1, Math.max(LEAST_SIZE, most / longest));
    const high = numberOr(
      at['data-high'],
      numberOr(at['font-size'], round.size) * 1.2,
    );
    const above =
      at['data-grow'] === 'down' ? 0 : ((broken.length - 1) * high) / 2;
    const lines = broken.map((line, index) => {
      const small = resized(line, share, 1);
      return {
        runs: small,
        y: y - above + index * high,
        width: widthOfRuns(context, small),
      };
    });
    const wide = Math.max(...lines.map((line) => line.width));
    return { lines, anchor, x, share, over: Math.max(0, wide - most) };
  }
  // Rounded down, so that the last hair of a width does not count as over.
  const share = Math.max(
    LEAST_SIZE,
    Math.floor((most / closeWidth) * 1000) / 1000,
  );
  return one(resized(close, share, 1), share);
};

/** The lines painted, each run's paint found by the painter. */
export const paintWords = (
  context: TDeviceContext,
  { lines, anchor, x }: ISetWords,
  paintOf: (letters: ILetters) => string | CanvasGradient | null,
) => {
  const alpha = context.globalAlpha;
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  lines.forEach(({ runs, y, width }) => {
    let from = x;
    if (anchor === 'middle') {
      from -= width / 2;
    } else if (anchor === 'end') {
      from -= width;
    }
    let down = y;
    runs.forEach((run) => {
      const paint = paintOf(run.letters);
      down += run.dy;
      if (paint) {
        wear(context, run.letters);
        context.globalAlpha = alpha * run.letters.strength;
        context.fillStyle = paint;
        context.fillText(run.words, from + run.dx, down);
      }
      from += widthOfRun(context, run);
    });
  });
  context.globalAlpha = alpha;
};
