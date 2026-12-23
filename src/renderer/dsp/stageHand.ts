/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LAYOUT_HANDS, type TLayoutHand } from '../../common/lookPackLayout';
import { subscribeRoot } from '../utils/theme';

/**
 * HOW A SKIN'S DEVICE DRAWS ITS PICTURES (Ivan, 2026-12-22: "con el graph
 * ese ... cada cosa tiene que ser única"). A desk's display is a panel of
 * lights, not a line on a grid; the same figures, drawn by another hand.
 */
export interface IStageHand {
  hand: TLayoutHand;
  /** Each group's own colour, in the page's order, as canvas channels. */
  groups: readonly string[];
  /** What the device's glass is written on in, where its skin says. */
  ink?: string;
}

/** One light and the room round it, in CSS pixels. */
export const LED = { width: 8, height: 5, gap: 2 } as const;

const MAX_GROUPS = 6;

const channelsOf = (hex: string): string | undefined => {
  const digits = /^#([0-9a-f]{6})/i.exec(hex.trim())?.[1];
  return digits === undefined
    ? undefined
    : [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16)).join(', ');
};

let version = 0;
let isWatching = false;
const held = new WeakMap<Element, { at: number; hand?: IStageHand }>();

/**
 * The hand of the card a picture is on, or none. Read from the page once and
 * kept until the worn theme changes: a style read on every frame made the
 * browser work the page out each time.
 */
export const stageHandOf = (
  canvas: HTMLCanvasElement,
): IStageHand | undefined => {
  if (!isWatching) {
    isWatching = true;
    subscribeRoot(() => {
      version += 1;
    });
  }
  const card = canvas.closest<HTMLElement>('[data-plan-hand]');
  if (!card) {
    return undefined;
  }
  const kept = held.get(card);
  if (kept && kept.at === version) {
    return kept.hand;
  }
  const style = getComputedStyle(card);
  const groups = Array.from({ length: MAX_GROUPS }, (_, index) =>
    channelsOf(style.getPropertyValue(`--rack-group-ink-${index}`)),
  ).filter((ink): ink is string => ink !== undefined);
  const name = LAYOUT_HANDS.find((one) => one === card.dataset.planHand);
  const ink = style.getPropertyValue('--stage-screen-ink').trim();
  const hand = name && {
    hand: name,
    groups,
    ...(/^#[0-9a-f]{6}$/i.test(ink) ? { ink } : {}),
  };
  held.set(card, { at: version, hand });
  return hand;
};

/** The same, for the one picture that draws a panel of lights itself. */
export const ledHandOf = (
  canvas: HTMLCanvasElement,
): IStageHand | undefined => {
  const hand = stageHandOf(canvas);
  return hand?.hand === 'led' ? hand : undefined;
};

const patterns = new Map<string, CanvasPattern | null>();

/** The panel's lights in one colour, as a pattern: a fill, not a thousand squares. */
export const ledPattern = (
  context: CanvasRenderingContext2D,
  colour: string,
  origin: { x: number; y: number },
): CanvasPattern | string => {
  const ratio = context.getTransform?.().a ?? 1;
  const key = `${colour}|${ratio}`;
  let pattern = patterns.get(key);
  if (pattern === undefined) {
    const tile = document.createElement('canvas');
    tile.width = Math.max(1, Math.round(LED.width * ratio));
    tile.height = Math.max(1, Math.round(LED.height * ratio));
    const draw = tile.getContext('2d');
    if (draw) {
      draw.scale(tile.width / LED.width, tile.height / LED.height);
      draw.fillStyle = colour;
      draw.fillRect(0, 0, LED.width - LED.gap, LED.height - LED.gap * 0.8);
    }
    pattern = context.createPattern?.(tile, 'repeat') ?? null;
    patterns.set(key, pattern);
  }
  if (!pattern) {
    return colour;
  }
  pattern.setTransform?.(
    new DOMMatrix([1 / ratio, 0, 0, 1 / ratio, origin.x, origin.y]),
  );
  return pattern;
};

interface ILedField {
  left: number;
  right: number;
  /** The panel's own left edge and floor: every colour stands on one set of lights. */
  origin: { x: number; y: number };
  top: number;
  /** How far up the panel the light at `x` goes, 0 to 1. */
  level: (x: number) => number;
  colour: string;
}

/** Lights, lit from the floor up as far as `level` says, a whole light at a time. */
export const paintLights = (
  context: CanvasRenderingContext2D,
  { left, right, origin, top, level, colour }: ILedField,
): void => {
  const rows = Math.floor((origin.y - top) / LED.height);
  context.fillStyle = ledPattern(context, colour, {
    x: origin.x,
    y: origin.y - rows * LED.height,
  });
  const first = Math.ceil((left - origin.x) / LED.width);
  const last = Math.floor((right - origin.x) / LED.width);
  for (let column = first; column < last; column += 1) {
    const x = origin.x + column * LED.width;
    const lit = Math.round(
      Math.max(0, Math.min(1, level(x + LED.width / 2))) * rows,
    );
    if (lit > 0) {
      context.fillRect(
        x,
        origin.y - lit * LED.height,
        LED.width,
        lit * LED.height,
      );
    }
  }
};
