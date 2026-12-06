/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  WORLD_LIMITS,
  type IWorldWordsNode,
  type TWorldFont,
  type TWorldWordsAlign,
  type TWorldWordsAnchor,
} from './sceneWorld';
import {
  readBoolean,
  readChoice,
  readExpr,
  readNumber,
} from './sceneWorldValues';
import type { IExpressionScope } from './worldExpression';

/**
 * Words in a 3D world: fixed lettering that stands in the scene, lit,
 * glowing and moving by formulas like everything else in it. The text is
 * fixed: nothing a scene reads can change what it says.
 *
 * Only fonts the app ships, so a scene looks the same on every PC. Each is
 * under the SIL Open Font License 1.1 with no Reserved Font Name (a subset
 * is a modified font, which a reserved name would forbid to keep its name),
 * and comes as Google Fonts' own woff2 subsets: Latin, Latin Extended and,
 * where the font has it, Cyrillic. A character none of them has (Devanagari,
 * Chinese, Japanese, Korean) is drawn by the system's font for it: a canvas
 * always falls back so, and Windows ships one for each of the app's twelve
 * languages.
 *
 * Pure, and read in the app and on the server alike (`sceneWorldNodes.ts`).
 */

export interface IWorldFont {
  id: TWorldFont;
  /** The family the faces are registered as, and the canvas asks for. */
  family: string;
  /** What it looks like, for the scene's author. */
  look: string;
  /** What the canvas falls back to for a character the font lacks. */
  generic: 'sans-serif' | 'serif' | 'monospace';
  weights: readonly (400 | 700)[];
  italic: boolean;
  /** The scripts its files cover. */
  scripts: readonly ('latin' | 'cyrillic')[];
  /**
   * About how wide a capital is, in ems, rounded up: what the texture's size
   * is worked out from before any font is loaded (`wordsTextureSize`). Read
   * high on purpose: a texture worked out too wide is cut to the words when
   * they are drawn, and one too narrow draws them smaller.
   */
  advance: number;
  licence: 'OFL-1.1';
}

/** The first is what a scene gets when it names no font, or one unknown. */
export const WORLD_FONTS: readonly IWorldFont[] = [
  {
    id: 'montserrat',
    family: 'Montserrat',
    look: 'geometric sans, wide and round: titles, logos, posters',
    generic: 'sans-serif',
    weights: [400, 700],
    italic: true,
    scripts: ['latin', 'cyrillic'],
    advance: 0.76,
    licence: 'OFL-1.1',
  },
  {
    id: 'open-sans',
    family: 'Open Sans',
    look: 'humanist sans, plain and friendly: a line to read',
    generic: 'sans-serif',
    weights: [400, 700],
    italic: true,
    scripts: ['latin', 'cyrillic'],
    advance: 0.68,
    licence: 'OFL-1.1',
  },
  {
    id: 'eb-garamond',
    family: 'EB Garamond',
    look: 'old-style serif, elegant: a book, a film title, a poem',
    generic: 'serif',
    weights: [400, 700],
    italic: true,
    scripts: ['latin', 'cyrillic'],
    advance: 0.68,
    licence: 'OFL-1.1',
  },
  {
    id: 'rokkitt',
    family: 'Rokkitt',
    look: 'slab serif, sturdy: stamps, labels, a sign over a door',
    generic: 'serif',
    weights: [400, 700],
    italic: true,
    scripts: ['latin'],
    advance: 0.6,
    licence: 'OFL-1.1',
  },
  {
    id: 'jetbrains-mono',
    family: 'JetBrains Mono',
    look: 'monospace, technical: a terminal, a readout, code',
    generic: 'monospace',
    weights: [400, 700],
    italic: true,
    scripts: ['latin', 'cyrillic'],
    advance: 0.6,
    licence: 'OFL-1.1',
  },
  {
    id: 'oswald',
    family: 'Oswald',
    look: 'condensed display, tall and tight: gig posters, headlines',
    generic: 'sans-serif',
    weights: [400, 700],
    italic: false,
    scripts: ['latin', 'cyrillic'],
    advance: 0.52,
    licence: 'OFL-1.1',
  },
];

const FONT_IDS = WORLD_FONTS.map((font) => font.id);

/** The font `id` names, or the first. */
export const worldFont = (id: TWorldFont): IWorldFont =>
  WORLD_FONTS.find((font) => font.id === id) ?? WORLD_FONTS[0];

/** The longer side of a words texture, at most: a texture every GPU takes. */
export const WORDS_TEXTURE_SIDE = 2048;
/**
 * The most texture pixels a line of words is drawn at: a line this tall is
 * sharp up to a quarter of a 4K screen's height. More would only cost memory
 * for words a scene seldom shows so large.
 */
export const WORDS_LINE_PIXELS = 512;
/** The fewest, however much text there is: smaller is no longer letters. */
export const WORDS_MIN_LINE_PIXELS = 8;
/**
 * The room round the words, in ems, each side: for the mipmaps' blur at a
 * slant to fade into, and for the parts of a glyph that reach past its box.
 */
export const WORDS_PADDING = 0.25;
/**
 * A line's own height, in ems, round the middle of its letters: room for a
 * capital's accent above and a descender below in every shipped font (with
 * the padding, a full em each way; Oswald's accented capitals, the tallest,
 * reach about 0.7 above the middle).
 */
export const WORDS_LINE_BOX = 1.5;
/** How much wider bold is than regular, at most, in the fonts shipped. */
const BOLD = 1.08;

/**
 * A words node's texture: its pixels, and the pixels of the letters' em
 * (their font size, which `height` gives in the world's units).
 */
export interface IWordsTexture {
  width: number;
  height: number;
  linePixels: number;
}

/** The lines of `text`. */
export const wordsLines = (text: string): string[] => text.split('\n');

type TWordsShape = Pick<
  IWorldWordsNode,
  'text' | 'font' | 'weight' | 'italic' | 'lineSpacing' | 'letterSpacing'
>;

/**
 * The texture `words` are drawn into, worked out from the words alone, so
 * the reader can count it in a world's budget before anything is drawn,
 * here and on the server alike: every line as sharp as it may be, and the
 * longer side never past `WORDS_TEXTURE_SIDE`. The drawing measures the
 * words and is never larger (`worldWords.ts`).
 *
 * The plan's first sketch also took the screen's height, to draw words only
 * as large as they would show. A world's size on screen is a formula of its
 * camera and the music, and the server has no screen: the same words must
 * cost the same everywhere.
 */
export const wordsTextureSize = (words: TWordsShape): IWordsTexture => {
  const lines = wordsLines(words.text);
  const longest = Math.max(1, ...lines.map((line) => Array.from(line).length));
  const font = worldFont(words.font);
  const perCharacter = Math.max(
    0.2,
    font.advance * (words.weight === 700 ? BOLD : 1) + words.letterSpacing,
  );
  const widthEm = longest * perCharacter + 2 * WORDS_PADDING;
  const heightEm =
    (lines.length - 1) * words.lineSpacing + WORDS_LINE_BOX + 2 * WORDS_PADDING;
  // Not rounded: a font is drawn at any size, and the longer side then
  // meets the cap exactly rather than a few pixels short of it.
  const linePixels = Math.max(
    WORDS_MIN_LINE_PIXELS,
    Math.min(
      WORDS_LINE_PIXELS,
      WORDS_TEXTURE_SIDE / Math.max(widthEm, heightEm),
    ),
  );
  // A hair under, so a product that floats a millionth past a whole pixel
  // is not given one more.
  const pixels = (ems: number) =>
    Math.min(WORDS_TEXTURE_SIDE, Math.ceil(ems * linePixels - 1e-6));
  return {
    width: pixels(widthEm),
    height: pixels(heightEm),
    linePixels,
  };
};

/**
 * Characters that draw nothing, or something no one meant: control
 * characters, the zero-width space, directional marks, the byte-order mark.
 * A line break is kept; a tab becomes a space before this. The zero-width
 * joiner and non-joiner (U+200D, U+200C) are kept too: they draw no mark of
 * their own but choose how Devanagari letters join, and build emoji.
 */
const SILENT =
  // eslint-disable-next-line no-control-regex -- control characters are what it finds
  /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

/**
 * The text as it is drawn: every line break `\n`, a tab a space, nothing
 * that draws nothing, and at most `WORLD_LIMITS.wordsCharacters`
 * characters, never one cut in half. No markup: what is written is drawn.
 */
export const readWordsText = (value: unknown): string => {
  if (typeof value !== 'string') {
    return '';
  }
  const text = value
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(SILENT, '');
  return Array.from(text).slice(0, WORLD_LIMITS.wordsCharacters).join('');
};

const ALIGNS: readonly TWorldWordsAlign[] = ['start', 'centre', 'end'];
const ANCHORS: readonly TWorldWordsAnchor[] = ['top', 'middle', 'bottom'];

/** A words node's own fields, without its material or what every node has. */
export type TWordsFields = Omit<
  IWorldWordsNode,
  | 'type'
  | 'material'
  | 'name'
  | 'position'
  | 'rotation'
  | 'scale'
  | 'visible'
  | 'castShadow'
  | 'receiveShadow'
  | 'children'
>;

/**
 * A words node's own fields as `raw` writes them, or null when it has
 * nothing to draw. A font it does not have is the first font; a weight or
 * an italic its font does not have is its font's first weight, upright:
 * never a browser's guess at a bold or a slant.
 */
export const readWords = (
  raw: Record<string, unknown>,
  scope: IExpressionScope,
): TWordsFields | null => {
  const text = readWordsText(raw.text);
  if (text.trim() === '') {
    return null;
  }
  const font = worldFont(readChoice(raw.font, FONT_IDS, FONT_IDS[0]));
  const asked = raw.weight === 700 ? 700 : 400;
  return {
    text,
    font: font.id,
    weight: font.weights.includes(asked) ? asked : font.weights[0],
    italic: font.italic && readBoolean(raw.italic, false),
    height: readExpr(raw.height, scope, 1),
    align: readChoice(raw.align, ALIGNS, 'centre'),
    anchor: readChoice(raw.anchor, ANCHORS, 'middle'),
    lineSpacing: readNumber(raw.lineSpacing, 1.2, 0.6, 4),
    letterSpacing: readNumber(raw.letterSpacing, 0, -0.2, 1),
    faceCamera: readBoolean(raw.faceCamera, false),
  };
};

/** The fonts a world's words use, each once, in the order first used. */
export const worldWordsFonts = (
  nodes: readonly {
    type: string;
    font?: TWorldFont;
    children: readonly unknown[];
  }[],
): TWorldFont[] => {
  const found = new Set<TWorldFont>();
  const walk = (list: typeof nodes) =>
    list.forEach((node) => {
      if (node.type === 'words' && node.font) {
        found.add(node.font);
      }
      walk(node.children as typeof nodes);
    });
  walk(nodes);
  return [...found];
};
