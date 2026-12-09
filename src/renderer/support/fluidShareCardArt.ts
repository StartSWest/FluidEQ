/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { drawBrand, tailStartFor } from '../components/shareCardBrand';
import {
  alphaOf,
  hexOf,
  type IShareCardInks,
  readShareCardInks,
} from '../components/shareCardInks';

/**
 * FLUIDEQ'S OWN SHARE CARD, DRAWN: "Ventana" (Ivan picked it on 2026-12-08
 * from three, "La A"), for whoever cannot give money and shares the app
 * instead. Its own card, not the game's score card (Ivan: "is not that card
 * for the game, i want there to share and have a nice card for fluideq").
 *
 * The brand, the app's line and what it costs on the left; on the right the
 * real window, turned toward the reader and running off the card's edge, so
 * the first thing somebody scrolling past sees is the app itself. The window
 * is the capture the tour already ships (`assets/tour/window-dark.jpg`), so
 * the card adds nothing to the download and shows what anyone who installs
 * it will see.
 *
 * Canvas, like the score card, and always dark: it is a picture for somebody
 * else's feed. No shadow anywhere; depth is light and the turn.
 */

/**
 * 1200×630 is the preview box every one of the three networks crops to. Any
 * other ratio gets cut somewhere, and it is never cut the same way twice.
 */
const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630;

/** Drawn at 2x and scaled down, so the words are not soft on a HiDPI screen. */
const CARD_SCALE = 2;

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

const INK = '#ffffff';
const CHIP_INK = '#d6f3ff';

/** The words' column: its left edge, its top and how wide it may run. */
const COLUMN = { x: 72, top: 74, width: 500 };

/**
 * The window as the mockup Ivan picked placed it: 760 px wide flat, its left
 * edge 600 px in and 70 px down, turned 16 degrees about that edge toward
 * the reader under a 1400 px perspective. Its right side runs off the card.
 */
const SHOT = {
  left: 600,
  top: 70,
  width: 760,
  turn: (16 * Math.PI) / 180,
  perspective: 1400,
  radius: 16,
};

/** The words the card carries, in the reader's language. */
export interface IFluidCardWords {
  /** The app's own line, "Your sound. Every device. Automatically." */
  tagline: string;
  /** What it costs and where it runs, one pill each, the first lit. */
  chips: readonly string[];
}

/**
 * The window's turn, as the browser's own `perspective() rotateY()` draws it:
 * a column `x` px into the flat window lands `projectedX(x)` px right of the
 * hinge, at `scaleAt(x)` times its height. And back: the flat column under a
 * column of the card.
 */
const turn = (() => {
  const cos = Math.cos(SHOT.turn);
  const sin = Math.sin(SHOT.turn);
  const d = SHOT.perspective;
  const scaleAt = (x: number) => d / (d - x * sin);
  return {
    scaleAt,
    projectedX: (x: number) => x * cos * scaleAt(x),
    flatX: (projected: number) => (projected * d) / (cos * d + projected * sin),
  };
})();

/** The turned window's outline, its left corners rounded. */
const shotOutline = (height: number): Path2D => {
  const middle = SHOT.top + height / 2;
  const rightX = SHOT.left + turn.projectedX(SHOT.width);
  const rightHalf = (height * turn.scaleAt(SHOT.width)) / 2;
  const r = SHOT.radius;
  const outline = new Path2D();
  outline.moveTo(SHOT.left + r, SHOT.top);
  outline.lineTo(rightX, middle - rightHalf);
  outline.lineTo(rightX, middle + rightHalf);
  outline.lineTo(SHOT.left + r, SHOT.top + height);
  outline.arcTo(SHOT.left, SHOT.top + height, SHOT.left, SHOT.top, r);
  outline.arcTo(SHOT.left, SHOT.top, SHOT.left + r, SHOT.top, r);
  outline.closePath();
  return outline;
};

/** Night, the accent's light behind the window and the green's at the foot. */
const drawGround = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
) => {
  const ground = context.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ground.addColorStop(0, '#03101a');
  ground.addColorStop(1, '#05202b');
  context.fillStyle = ground;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.save();
  context.globalCompositeOperation = 'lighter';
  [
    { x: 840, y: 285, rx: 720, ry: 440, colour: inks.accent, alpha: 0.2 },
    { x: 144, y: 567, rx: 480, ry: 315, colour: inks.start, alpha: 0.13 },
    // The window's light on the floor under it.
    { x: 900, y: 610, rx: 380, ry: 110, colour: inks.accent, alpha: 0.3 },
  ].forEach(({ x, y, rx, ry, colour, alpha }) => {
    context.save();
    context.translate(x, y);
    context.scale(1, ry / rx);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, rx);
    light.addColorStop(0, alphaOf(colour, alpha));
    light.addColorStop(1, alphaOf(colour, 0));
    context.fillStyle = light;
    context.fillRect(-rx, -rx, rx * 2, rx * 2);
    context.restore();
  });
  context.restore();
};

/**
 * The window, turned. Canvas has no perspective of its own, so the capture
 * is laid down one card column at a time, each column of it as tall as the
 * turn makes it there: a column is half a device pixel at the card's 2x, so
 * no step is visible. Clipped to the outline, lit across its face and edged
 * in the accent's light.
 */
const drawShot = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
  picture: ImageBitmap,
) => {
  const height = (SHOT.width * picture.height) / picture.width;
  const middle = SHOT.top + height / 2;
  const outline = shotOutline(height);
  const visible = CARD_WIDTH - SHOT.left;
  const sourcePerFlat = picture.width / SHOT.width;
  context.save();
  context.clip(outline);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  for (let column = 0; column < visible; column += 1) {
    const from = turn.flatX(column);
    const to = turn.flatX(column + 1);
    const tall = height * turn.scaleAt((from + to) / 2);
    // A hair wider than the column, so neighbouring columns overlap and no
    // seam of the ground shows between them.
    context.drawImage(
      picture,
      from * sourcePerFlat,
      0,
      (to - from) * sourcePerFlat,
      picture.height,
      SHOT.left + column,
      middle - tall / 2,
      1.25,
      tall,
    );
  }
  // The light across the glass, from the hinge.
  const sheen = context.createLinearGradient(
    SHOT.left,
    SHOT.top,
    SHOT.left + visible * 0.45,
    SHOT.top + height * 0.2,
  );
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = sheen;
  context.fillRect(SHOT.left, 0, visible, CARD_HEIGHT);
  context.restore();
  context.strokeStyle = alphaOf(inks.light, 0.35);
  context.lineWidth = 2;
  context.stroke(outline);
};

/**
 * The line in as few lines as it will go, at the largest size that keeps
 * them inside the column: one sentence a line where each fits ("Your
 * sound. / Every device. / Automatically."), otherwise wrapped at its spaces,
 * or between any two characters in a language written without them.
 */
const taglineLines = (
  context: CanvasRenderingContext2D,
  text: string,
): { lines: string[]; size: number } => {
  const sentences = text
    .split(/(?<=[.。，、।!?！？])\s*/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const wrap = (): string[] => {
    const spaced = /\s/u.test(text.trim());
    const units = spaced ? text.trim().split(/(\s+)/u) : Array.from(text);
    const lines: string[] = [];
    let line = '';
    units.forEach((unit) => {
      const tried = line + unit;
      if (line && context.measureText(tried.trim()).width > COLUMN.width) {
        lines.push(line.trim());
        line = unit.trimStart();
      } else {
        line = tried;
      }
    });
    if (line.trim()) {
      lines.push(line.trim());
    }
    return lines;
  };
  const fits = (lines: string[]) =>
    lines.every((line) => context.measureText(line).width <= COLUMN.width);
  // A sentence a line is worth a few pixels of size: "En cada / dispositivo."
  // broken at 54 px read worse than "En cada dispositivo." whole at 46.
  if (sentences.length <= 3) {
    for (let size = 54; size >= 38; size -= 2) {
      context.font = `700 ${size}px ${FONT_STACK}`;
      if (fits(sentences)) {
        return { lines: sentences, size };
      }
    }
  }
  let wrapped: string[] = [];
  for (let size = 54; size >= 34; size -= 2) {
    context.font = `700 ${size}px ${FONT_STACK}`;
    wrapped = wrap();
    if (wrapped.length <= 3) {
      return { lines: wrapped, size };
    }
  }
  return { lines: wrapped, size: 34 };
};

/** The pills, wrapped to the column; returns where the last row ends. */
const drawChips = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
  chips: readonly string[],
  top: number,
): number => {
  const height = 44;
  const padding = 18;
  const gap = 10;
  context.save();
  context.font = `600 22px ${FONT_STACK}`;
  context.textBaseline = 'middle';
  let { x } = COLUMN;
  let y = top;
  chips.forEach((chip, index) => {
    const width = context.measureText(chip).width + padding * 2;
    if (x > COLUMN.x && x + width > COLUMN.x + COLUMN.width) {
      x = COLUMN.x;
      y += height + gap;
    }
    const lit = index === 0;
    context.beginPath();
    context.roundRect(x, y, width, height, height / 2);
    context.fillStyle = 'rgba(4, 24, 32, 0.55)';
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = lit ? hexOf(inks.accent) : alphaOf(inks.light, 0.35);
    context.stroke();
    context.fillStyle = lit ? hexOf(inks.light) : CHIP_INK;
    context.fillText(chip, x + padding, y + height / 2 + 1);
    x += width + gap;
  });
  context.restore();
  return y + height;
};

/** The brand's word height; the logo and its gap follow the title bar's. */
const BRAND_WORD = 62;

/** Paint the card. */
export const drawFluidShareCard = (
  canvas: HTMLCanvasElement,
  picture: ImageBitmap,
  words: IFluidCardWords,
  siteUrl: string,
) => {
  const context = canvas.getContext('2d');
  if (!context) {
    return;
  }
  canvas.width = CARD_WIDTH * CARD_SCALE;
  canvas.height = CARD_HEIGHT * CARD_SCALE;
  context.scale(CARD_SCALE, CARD_SCALE);
  // Read on the card's first pixel, which the ground then paints over.
  const inks = readShareCardInks(context, false);

  drawGround(context, inks);
  drawShot(context, inks, picture);

  // The brand, its Q's tail running on as the sound and fading out before
  // the window.
  const tailStart = tailStartFor(COLUMN.x, BRAND_WORD);
  drawBrand(context, inks, {
    x: COLUMN.x,
    y: COLUMN.top,
    wordHeight: BRAND_WORD,
    tailLength: Math.max(0, SHOT.left - 36 - tailStart),
    sway: 10,
    seed: 7,
  });

  const { lines, size } = taglineLines(context, words.tagline);
  const lineHeight = size * 1.1;
  context.save();
  context.font = `700 ${size}px ${FONT_STACK}`;
  context.letterSpacing = `${-0.015 * size}px`;
  context.fillStyle = INK;
  context.textBaseline = 'alphabetic';
  const brandBottom = COLUMN.top + BRAND_WORD * (44 / 36);
  const firstBaseline = brandBottom + 40 + size * 0.8;
  lines.forEach((line, index) => {
    context.fillText(line, COLUMN.x, firstBaseline + index * lineHeight);
  });
  context.restore();
  const taglineBottom =
    firstBaseline + (lines.length - 1) * lineHeight + size * 0.25;
  drawChips(context, inks, words.chips, taglineBottom + 28);

  // Where to get it, the one thing on the card still read at a chat's 300px.
  context.save();
  context.font = `700 30px ${FONT_STACK}`;
  context.fillStyle = hexOf(inks.light);
  context.textBaseline = 'alphabetic';
  context.fillText(
    siteUrl.replace(/^https?:\/\//u, '').replace(/\/$/u, ''),
    COLUMN.x,
    CARD_HEIGHT - 52,
  );
  context.restore();
};
