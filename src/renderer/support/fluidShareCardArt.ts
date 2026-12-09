/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { encodeQr } from 'common/qr';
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
  /** Beside the code, "Support the work". */
  support: string;
}

/**
 * The code at the column's foot (Ivan, 2026-12-09: "can the share card also
 * have the QR for support the work? so when it is everywhere it is simpler
 * to support"): one code, to the site's /support, which offers both ways and
 * the download. Square modules, dark on a white plate whose margin is the
 * standard's four-module quiet zone; 3.5 px a module, seven device pixels at
 * the card's 2x, so the modules land on whole pixels, and the plate a fifth
 * of the card's height, read from a phone showing the card in a feed.
 */
const CODE = { module: 3.5, quiet: 4, bottom: 36, gap: 24 };
const CODE_INK = '#03101a';

/** Where the card's code goes and what it opens; undefined for a site too long to encode. */
export const supportCodeOf = (siteUrl: string) => {
  const url = `${siteUrl.replace(/\/$/u, '')}/support`;
  const matrix = encodeQr(url);
  if (!matrix) {
    return undefined;
  }
  const side = (matrix.length + CODE.quiet * 2) * CODE.module;
  return {
    url,
    matrix,
    side,
    left: COLUMN.x,
    top: CARD_HEIGHT - CODE.bottom - side,
    /** The words beside it start here and run to the column's end. */
    wordsLeft: COLUMN.x + side + 28,
    wordsRight: COLUMN.x + COLUMN.width,
    cardHeight: CARD_HEIGHT,
    windowLeft: SHOT.left,
  };
};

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
  largest = 54,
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
    for (let size = largest; size >= Math.min(38, largest); size -= 2) {
      context.font = `700 ${size}px ${FONT_STACK}`;
      if (fits(sentences)) {
        return { lines: sentences, size };
      }
    }
  }
  let wrapped: string[] = [];
  for (let size = largest; size >= 34; size -= 2) {
    context.font = `700 ${size}px ${FONT_STACK}`;
    wrapped = wrap();
    if (wrapped.length <= 3) {
      return { lines: wrapped, size };
    }
  }
  return { lines: wrapped, size: 34 };
};

/**
 * The pills, smaller since the code took the column's foot: 36 px rather
 * than 44, so two rows of them stand where one and a half did.
 */
const CHIP = {
  height: 36,
  padding: 15,
  gap: 8,
  font: `600 19px ${FONT_STACK}`,
};

interface IChipPlace {
  text: string;
  x: number;
  y: number;
  width: number;
}

/** Where the pills stand, wrapped to the column, and where the last row ends. */
const placeChips = (
  context: CanvasRenderingContext2D,
  chips: readonly string[],
  top: number,
): { places: IChipPlace[]; bottom: number } => {
  context.save();
  context.font = CHIP.font;
  let { x } = COLUMN;
  let y = top;
  const places = chips.map((text) => {
    const width = context.measureText(text).width + CHIP.padding * 2;
    if (x > COLUMN.x && x + width > COLUMN.x + COLUMN.width) {
      x = COLUMN.x;
      y += CHIP.height + CHIP.gap;
    }
    const place = { text, x, y, width };
    x += width + CHIP.gap;
    return place;
  });
  context.restore();
  return { places, bottom: y + CHIP.height };
};

const drawChips = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
  places: IChipPlace[],
) => {
  context.save();
  context.font = CHIP.font;
  context.textBaseline = 'middle';
  places.forEach(({ text, x, y, width }, index) => {
    const lit = index === 0;
    context.beginPath();
    context.roundRect(x, y, width, CHIP.height, CHIP.height / 2);
    context.fillStyle = 'rgba(4, 24, 32, 0.55)';
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = lit ? hexOf(inks.accent) : alphaOf(inks.light, 0.35);
    context.stroke();
    context.fillStyle = lit ? hexOf(inks.light) : CHIP_INK;
    context.fillText(text, x + CHIP.padding, y + CHIP.height / 2 + 1);
  });
  context.restore();
};

/**
 * The code, on its white plate at the column's foot, ringed in the accent's
 * light as the pills are, so it reads as part of the card rather than a
 * sticker on it. Returns the plate's edge.
 */
const drawCode = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
  matrix: boolean[][],
  top: number,
): number => {
  const side = (matrix.length + CODE.quiet * 2) * CODE.module;
  const { x } = COLUMN;
  context.save();
  context.beginPath();
  context.roundRect(x - 5, top - 5, side + 10, side + 10, 16);
  context.lineWidth = 1.5;
  context.strokeStyle = alphaOf(inks.light, 0.35);
  context.stroke();
  context.beginPath();
  context.roundRect(x, top, side, side, 11);
  context.fillStyle = '#ffffff';
  context.fill();
  context.fillStyle = CODE_INK;
  const origin = CODE.quiet * CODE.module;
  matrix.forEach((row, y) => {
    row.forEach((dark, column) => {
      if (dark) {
        context.fillRect(
          x + origin + column * CODE.module,
          top + origin + y * CODE.module,
          CODE.module,
          CODE.module,
        );
      }
    });
  });
  context.restore();
  return side;
};

/**
 * The words beside the code: "Support the work" over the site's address, as
 * large as fits the room the code leaves, on two lines where one is too long.
 */
const drawCodeWords = (
  context: CanvasRenderingContext2D,
  inks: IShareCardInks,
  support: string,
  site: string,
  left: number,
  top: number,
  side: number,
) => {
  const room = COLUMN.x + COLUMN.width - left;
  context.save();
  context.textBaseline = 'alphabetic';
  let size = 28;
  let lines = [support];
  for (; size >= 20; size -= 2) {
    context.font = `700 ${size}px ${FONT_STACK}`;
    if (context.measureText(support).width <= room) {
      break;
    }
  }
  if (context.measureText(support).width > room) {
    size = 22;
    context.font = `700 ${size}px ${FONT_STACK}`;
    const spaced = /\s/u.test(support);
    const units = spaced ? support.split(/(\s+)/u) : Array.from(support);
    lines = [''];
    units.forEach((unit) => {
      const last = lines.length - 1;
      if (lines[last] && context.measureText(lines[last] + unit).width > room) {
        lines.push(unit.trimStart());
      } else {
        lines[last] += unit;
      }
    });
  }
  const siteSize = 30;
  const block = lines.length * size * 1.15 + 12 + siteSize;
  let baseline = top + (side - block) / 2 + size;
  context.fillStyle = INK;
  lines.forEach((line) => {
    context.fillText(line.trim(), left, baseline);
    baseline += size * 1.15;
  });
  context.font = `700 ${siteSize}px ${FONT_STACK}`;
  context.fillStyle = hexOf(inks.light);
  context.fillText(site, left, baseline - size * 1.15 + 12 + siteSize);
  context.restore();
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

  // The code's place is fixed at the column's foot; the line and the pills
  // take what is above it, the line stepping down a size at a time until the
  // pills end clear of the code.
  const site = siteUrl.replace(/\/$/u, '');
  const code = supportCodeOf(site);
  const room = code ? code.top - CODE.gap - 5 : CARD_HEIGHT - 52 - 30 - 24;
  const brandBottom = COLUMN.top + BRAND_WORD * (44 / 36);
  const layoutFor = (largest: number) => {
    const { lines, size } = taglineLines(context, words.tagline, largest);
    const lineHeight = size * 1.1;
    const firstBaseline = brandBottom + 40 + size * 0.8;
    const taglineBottom =
      firstBaseline + (lines.length - 1) * lineHeight + size * 0.25;
    const chips = placeChips(context, words.chips, taglineBottom + 24);
    return { lines, size, lineHeight, firstBaseline, chips };
  };
  let layout = layoutFor(54);
  for (let largest = 52; largest >= 34 && layout.chips.bottom > room;) {
    layout = layoutFor(largest);
    largest -= 2;
  }
  const { lines, size, lineHeight, firstBaseline, chips } = layout;
  context.save();
  context.font = `700 ${size}px ${FONT_STACK}`;
  context.letterSpacing = `${-0.015 * size}px`;
  context.fillStyle = INK;
  context.textBaseline = 'alphabetic';
  lines.forEach((line, index) => {
    context.fillText(line, COLUMN.x, firstBaseline + index * lineHeight);
  });
  context.restore();
  drawChips(context, inks, chips.places);

  // Where to get it, the one thing on the card still read at a chat's 300px,
  // beside the code that opens the page to support the work. A site too long
  // to encode (a fork's) keeps the address alone, where it always stood.
  const address = site.replace(/^https?:\/\//u, '');
  if (!code) {
    context.save();
    context.font = `700 30px ${FONT_STACK}`;
    context.fillStyle = hexOf(inks.light);
    context.fillText(address, COLUMN.x, CARD_HEIGHT - 52);
    context.restore();
    return;
  }
  drawCode(context, inks, code.matrix, code.top);
  drawCodeWords(
    context,
    inks,
    words.support,
    address,
    code.wordsLeft,
    code.top,
    code.side,
  );
};
