/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Reads the drawing a theme's device answers with: a small part of SVG, as
 * text, painted on a canvas by `devicePaint.ts`. Read in a worker sixty times
 * a second, where there is no DOM and no `DOMParser`, so it is read by hand in
 * one pass. What is not in the two lists below is left out of the picture; the
 * designs' checker names it.
 */

export interface IMarkNode {
  /** The element's name, or '#' for a run of words between two tags. */
  tag: string;
  at: Readonly<Record<string, string>>;
  kids: IMarkNode[];
  words: string;
}

export const MARK_TAGS: ReadonlySet<string> = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'text',
  'tspan',
  'image',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'filter',
  'feGaussianBlur',
]);

export const MARK_ATTRIBUTES: ReadonlySet<string> = new Set([
  'id',
  'x',
  'y',
  'width',
  'height',
  'rx',
  'ry',
  'cx',
  'cy',
  'r',
  'd',
  'x1',
  'y1',
  'x2',
  'y2',
  'dx',
  'dy',
  'fx',
  'fy',
  'href',
  'viewBox',
  'transform',
  'opacity',
  'fill',
  'fill-opacity',
  'fill-rule',
  'clip-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'clip-path',
  'filter',
  'mix-blend-mode',
  'font-size',
  'font-family',
  'font-weight',
  'font-style',
  'letter-spacing',
  'text-anchor',
  'data-fit',
  'data-lines',
  'data-high',
  'data-grow',
  'gradientUnits',
  'gradientTransform',
  'offset',
  'stop-color',
  'stop-opacity',
  'stdDeviation',
  // Written by some pieces, and of no effect here: a picture always fills the
  // place it is given, and the other two are for other viewers.
  'preserveAspectRatio',
  'xmlns',
  'data-size',
]);

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** The words as they are read, their five named and any numbered marks undone. */
export const readable = (written: string): string =>
  written.includes('&')
    ? written.replace(
        /&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,
        (all, decimal: string, hex: string, name: string) => {
          if (name) {
            return ENTITIES[name] ?? all;
          }
          const code = decimal ? Number(decimal) : parseInt(hex, 16);
          return code > 0 && code <= 0x10ffff
            ? String.fromCodePoint(code)
            : all;
        },
      )
    : written;

const NO_ATTRIBUTES: Readonly<Record<string, string>> = {};
const TAG_NAME = /[a-zA-Z][\w:-]*/y;
const ATTRIBUTE = /\s*([a-zA-Z_][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;

const wordsNode = (words: string): IMarkNode => ({
  tag: '#',
  at: NO_ATTRIBUTES,
  kids: [],
  words,
});

/**
 * The drawing as a tree. A tag left open is closed where its parent ends, and
 * a mark that starts nothing is passed over: a design with a slip in it still
 * draws the rest of itself.
 */
export const readMarkup = (source: string): IMarkNode[] => {
  const top: IMarkNode[] = [];
  const open: IMarkNode[] = [];
  let kids = top;
  let from = 0;
  while (from < source.length) {
    const start = source.indexOf('<', from);
    const end = start < 0 ? source.length : start;
    // Only a text holds words; between other tags there is nothing but space.
    const holder = open[open.length - 1]?.tag;
    if (end > from && (holder === 'text' || holder === 'tspan')) {
      kids.push(wordsNode(readable(source.slice(from, end))));
    }
    if (start < 0) {
      break;
    }
    if (source.startsWith('<!--', start)) {
      const over = source.indexOf('-->', start + 4);
      from = over < 0 ? source.length : over + 3;
    } else if (source[start + 1] === '/') {
      const close = source.indexOf('>', start);
      const name = source
        .slice(start + 2, close < 0 ? source.length : close)
        .trim();
      let at = open.length - 1;
      while (at >= 0 && open[at].tag !== name) {
        at -= 1;
      }
      if (at >= 0) {
        open.length = at;
        kids = open[at - 1]?.kids ?? top;
      }
      from = close < 0 ? source.length : close + 1;
    } else {
      TAG_NAME.lastIndex = start + 1;
      const name = TAG_NAME.exec(source)?.[0];
      if (!name) {
        from = start + 1;
      } else {
        const at: Record<string, string> = {};
        let next = start + 1 + name.length;
        for (;;) {
          ATTRIBUTE.lastIndex = next;
          const found = ATTRIBUTE.exec(source);
          if (!found) {
            break;
          }
          at[found[1]] = found[2] ?? found[3] ?? '';
          next = ATTRIBUTE.lastIndex;
        }
        const close = source.indexOf('>', next);
        const node: IMarkNode = { tag: name, at, kids: [], words: '' };
        kids.push(node);
        if (close >= 0 && source[close - 1] !== '/') {
          open.push(node);
          kids = node.kids;
        }
        from = close < 0 ? source.length : close + 1;
      }
    }
  }
  return top;
};

/** Every element that carries a name, for `url(#name)`. The first one wins. */
export const namedMarks = (
  nodes: readonly IMarkNode[],
  into: Map<string, IMarkNode> = new Map(),
): Map<string, IMarkNode> => {
  nodes.forEach((node) => {
    if (node.at.id && !into.has(node.at.id)) {
      into.set(node.at.id, node);
    }
    if (node.kids.length > 0 && node.tag !== 'text') {
      namedMarks(node.kids, into);
    }
  });
  return into;
};
