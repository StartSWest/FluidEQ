/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { namedMarks, type IMarkNode } from './deviceMarkup';
import {
  numberOr,
  numbersIn,
  scaleOf,
  shareOr,
  times,
  transformOf,
  type TMatrix,
} from './deviceNumbers';
import type { IDeviceBox } from './devicePathBox';
import { reachOf } from './deviceReach';
import { boxOf, lineOf, SHAPES, stopColour } from './deviceShapes';
import {
  lettersOf,
  paintWords,
  setWords,
  type ILetters,
  type ISetWords,
  type TDeviceContext,
} from './deviceText';

/**
 * Paints a theme's device: the tree `deviceMarkup.ts` read, on a canvas. The
 * same code paints it in the app and in the designs' checker, so that what a
 * designer looked at is what a listener gets.
 *
 * Three rules differ from a browser's own SVG, all on purpose. A picture fills
 * the place it is given and keeps no proportions of its own; a group is a
 * sheet of its own only for a strength, a blend or a blur, never for a clip,
 * so what is inside a clipped group still blends with what lies under it; and
 * words are fitted (`deviceText.ts`).
 */

export type TDevicePictures = ReadonlyMap<string, CanvasImageSource>;

/**
 * A clean sheet for a group that is painted apart: at least so large, and as
 * large as the group, not as the device (`deviceReach.ts`). `done` once it is
 * back on what it was taken from: the next group's may be the same one.
 */
export type TDeviceSheet = (
  width: number,
  height: number,
) => {
  canvas: CanvasImageSource;
  context: TDeviceContext;
  done?: () => void;
};

export interface IDevicePaint {
  context: TDeviceContext;
  /** The canvas, in its own pixels. */
  width: number;
  height: number;
  nodes: readonly IMarkNode[];
  pictures: TDevicePictures;
  sheet: TDeviceSheet;
  /** Names given by a drawing under this one, for `url(#name)`. */
  names?: ReadonlyMap<string, IMarkNode>;
  /** Told of what could not be painted. Only the checker listens. */
  report?: (problem: string) => void;
  /** Told how each text came out, and where. Only the checker listens. */
  words?: (text: string, set: ISetWords, where: DOMMatrix) => void;
}

interface IWorn {
  fill: string;
  fillStrength: number;
  stroke: string;
  strokeStrength: number;
  strokeWidth: number;
  cap: CanvasLineCap;
  join: CanvasLineJoin;
  miter: number;
  dash: number[];
  dashFrom: number;
  rule: CanvasFillRule;
  letters: ILetters;
  anchor: string;
}

const BARE: IWorn = {
  fill: '#000000',
  fillStrength: 1,
  stroke: 'none',
  strokeStrength: 1,
  strokeWidth: 1,
  cap: 'butt',
  join: 'miter',
  miter: 4,
  dash: [],
  dashFrom: 0,
  rule: 'nonzero',
  letters: {
    size: 16,
    family: 'Segoe UI',
    weight: '400',
    slant: 'normal',
    spacing: 0,
    fill: '#000000',
    strength: 1,
  },
  anchor: 'start',
};

const BLENDS: Readonly<Record<string, GlobalCompositeOperation>> = {
  screen: 'screen',
  multiply: 'multiply',
  'plus-lighter': 'lighter',
};
const CAPS = new Set(['butt', 'round', 'square']);
const JOINS = new Set(['miter', 'round', 'bevel']);
const NAMED = /^url\(\s*['"]?#([^'")\s]+)['"]?\s*\)$/;
const ruleOf = (
  written: string | undefined,
  other: CanvasFillRule,
): CanvasFillRule => {
  if (!written) {
    return other;
  }
  return written === 'evenodd' ? 'evenodd' : 'nonzero';
};

const matrixOf = (context: TDeviceContext): TMatrix => {
  const { a, b, c, d, e, f } = context.getTransform();
  return [a, b, c, d, e, f];
};

export const paintDevice = ({
  context: ground,
  width,
  height,
  nodes,
  pictures,
  sheet,
  names,
  report,
  words,
}: IDevicePaint): Map<string, IMarkNode> => {
  const own = namedMarks(nodes);
  const named = (written: string, tag: string): IMarkNode | null => {
    const name = NAMED.exec(written.trim())?.[1];
    if (!name) {
      return null;
    }
    const found = own.get(name) ?? names?.get(name);
    if (!found || !found.tag.endsWith(tag)) {
      report?.(`nothing here is called #${name}`);
      return null;
    }
    return found;
  };

  /** A colour as it is written, or the gradient it names. */
  const paintOf = (
    context: TDeviceContext,
    written: string,
    box: () => IDeviceBox | null,
  ): string | CanvasGradient | null => {
    if (written === 'none' || written === 'transparent') {
      return null;
    }
    if (!written.startsWith('url(')) {
      return written;
    }
    const node = named(written, 'Gradient');
    if (!node) {
      return null;
    }
    const { at, tag } = node;
    if (at.gradientTransform) {
      report?.('a gradientTransform is not painted');
    }
    const plain = at.gradientUnits === 'userSpaceOnUse';
    const round = plain ? null : box();
    if (!plain && (!round || round.width <= 0 || round.height <= 0)) {
      return null;
    }
    const across = (value: string | undefined, share: number) =>
      round
        ? round.x + shareOr(value, share) * round.width
        : numberOr(value, share * width);
    const down = (value: string | undefined, share: number) =>
      round
        ? round.y + shareOr(value, share) * round.height
        : numberOr(value, share * height);
    let gradient: CanvasGradient;
    if (tag === 'linearGradient') {
      gradient = context.createLinearGradient(
        across(at.x1, 0),
        down(at.y1, 0),
        across(at.x2, 1),
        down(at.y2, 0),
      );
    } else {
      // In shares of a box that is not square it is an oval, and a canvas has
      // only circles: `fillOval` paints those, and a line drawn in one takes
      // the mean of the box's sides.
      const reach = round
        ? shareOr(at.r, 0.5) * Math.sqrt(round.width * round.height)
        : numberOr(at.r, 0);
      const [cx, cy] = [across(at.cx, 0.5), down(at.cy, 0.5)];
      gradient = context.createRadialGradient(
        at.fx === undefined ? cx : across(at.fx, 0.5),
        at.fy === undefined ? cy : down(at.fy, 0.5),
        0,
        cx,
        cy,
        Math.max(0, reach),
      );
    }
    let last = 0;
    node.kids.forEach((stop) => {
      if (stop.tag === 'stop') {
        last = Math.min(1, Math.max(last, shareOr(stop.at.offset, 0)));
        gradient.addColorStop(
          last,
          stopColour(
            stop.at['stop-color'] ?? '#000000',
            numberOr(stop.at['stop-opacity'], 1),
          ),
        );
      }
    });
    return gradient;
  };

  const clipTo = (context: TDeviceContext, written: string) => {
    const node = named(written, 'clipPath');
    if (!node) {
      return;
    }
    const whole = new Path2D();
    let rule: CanvasFillRule = 'nonzero';
    const add = (kids: readonly IMarkNode[], round: TMatrix) => {
      kids.forEach((kid) => {
        const move = times(round, transformOf(kid.at.transform));
        if (kid.tag === 'g') {
          add(kid.kids, move);
          return;
        }
        const line = SHAPES.has(kid.tag) ? lineOf(kid) : null;
        if (line) {
          whole.addPath(line, new DOMMatrix(move));
          if (kid.at['clip-rule'] === 'evenodd') {
            rule = 'evenodd';
          }
        }
      });
    };
    add(node.kids, transformOf(node.at.transform));
    context.clip(whole, rule);
  };

  const wornBy = (at: IMarkNode['at'], worn: IWorn): IWorn => ({
    fill: at.fill ?? worn.fill,
    fillStrength: numberOr(at['fill-opacity'], worn.fillStrength),
    stroke: at.stroke ?? worn.stroke,
    strokeStrength: numberOr(at['stroke-opacity'], worn.strokeStrength),
    strokeWidth: numberOr(at['stroke-width'], worn.strokeWidth),
    cap: CAPS.has(at['stroke-linecap'])
      ? (at['stroke-linecap'] as CanvasLineCap)
      : worn.cap,
    join: JOINS.has(at['stroke-linejoin'])
      ? (at['stroke-linejoin'] as CanvasLineJoin)
      : worn.join,
    miter: numberOr(at['stroke-miterlimit'], worn.miter),
    dash:
      at['stroke-dasharray'] === undefined
        ? worn.dash
        : numbersIn(at['stroke-dasharray']),
    dashFrom: numberOr(at['stroke-dashoffset'], worn.dashFrom),
    rule: ruleOf(at['fill-rule'], worn.rule),
    letters: worn.letters,
    anchor: at['text-anchor'] ?? worn.anchor,
  });

  /** A named blur's deviation, in the drawing's units. */
  const spreadOf = (written: string): number =>
    numberOr(
      named(written, 'filter')?.kids.find((kid) => kid.tag === 'feGaussianBlur')
        ?.at.stdDeviation,
      0,
    );
  const blurOf = (context: TDeviceContext, written: string) => {
    const spread = spreadOf(written);
    // A canvas blurs in its own pixels, whatever its transform says.
    return spread > 0
      ? `blur(${spread * scaleOf(matrixOf(context))}px)`
      : 'none';
  };

  /**
   * Fills a shape with a round gradient given in shares of its box, when that
   * box is not square: the gradient is painted in a square one unit wide,
   * stretched over the box and cut to the shape. False: it is none of that.
   */
  const fillOval = (
    context: TDeviceContext,
    line: Path2D,
    worn: IWorn,
    box: () => IDeviceBox | null,
  ): boolean => {
    if (!worn.fill.startsWith('url(')) {
      return false;
    }
    const node = named(worn.fill, 'Gradient');
    const round =
      node?.tag === 'radialGradient' &&
      node.at.gradientUnits !== 'userSpaceOnUse'
        ? box()
        : null;
    if (!round || !(round.width > 0) || !(round.height > 0)) {
      return false;
    }
    if (Math.abs(round.width / round.height - 1) < 0.02) {
      return false;
    }
    context.save();
    context.clip(line, worn.rule);
    context.translate(round.x, round.y);
    context.scale(round.width, round.height);
    const unit = { x: 0, y: 0, width: 1, height: 1 };
    const gradient = paintOf(context, worn.fill, () => unit);
    if (gradient) {
      context.fillStyle = gradient;
      context.fillRect(0, 0, 1, 1);
    }
    context.restore();
    return true;
  };

  const paintShape = (
    context: TDeviceContext,
    node: IMarkNode,
    worn: IWorn,
  ) => {
    const line = lineOf(node);
    if (!line) {
      return;
    }
    const alpha = context.globalAlpha;
    let box: IDeviceBox | null | undefined;
    const itsBox = () => {
      box = box === undefined ? boxOf(node) : box;
      return box;
    };
    context.globalAlpha = alpha * worn.fillStrength;
    if (
      node.tag !== 'line' &&
      worn.fillStrength > 0 &&
      !fillOval(context, line, worn, itsBox)
    ) {
      const fill = paintOf(context, worn.fill, itsBox);
      if (fill) {
        context.fillStyle = fill;
        context.fill(line, worn.rule);
      }
    }
    const stroke =
      worn.strokeWidth > 0 ? paintOf(context, worn.stroke, itsBox) : null;
    if (stroke && worn.strokeStrength > 0) {
      context.globalAlpha = alpha * worn.strokeStrength;
      context.strokeStyle = stroke;
      context.lineWidth = worn.strokeWidth;
      context.lineCap = worn.cap;
      context.lineJoin = worn.join;
      context.miterLimit = worn.miter;
      context.setLineDash(worn.dash);
      context.lineDashOffset = worn.dashFrom;
      context.stroke(line);
    }
    context.globalAlpha = alpha;
  };

  const paintPicture = (context: TDeviceContext, { at }: IMarkNode) => {
    const picture = pictures.get(at.href);
    const [wide, high] = [numberOr(at.width, 0), numberOr(at.height, 0)];
    if (!picture) {
      report?.(`no picture ${at.href}`);
    } else if (wide > 0 && high > 0) {
      context.drawImage(
        picture,
        numberOr(at.x, 0),
        numberOr(at.y, 0),
        wide,
        high,
      );
    }
  };

  const paintText = (
    context: TDeviceContext,
    node: IMarkNode,
    worn: IWorn,
    round: IWorn,
  ) => {
    const set = setWords(
      context,
      node.at['text-anchor'] === undefined && worn.anchor !== 'start'
        ? { ...node, at: { ...node.at, 'text-anchor': worn.anchor } }
        : node,
      { ...round.letters, fill: round.fill, strength: round.fillStrength },
    );
    words?.(
      set.lines
        .map((line) => line.runs.map((run) => run.words).join(''))
        .join(' '),
      set,
      context.getTransform(),
    );
    paintWords(context, set, (letters) =>
      paintOf(context, letters.fill, () => null),
    );
  };

  const paint = (context: TDeviceContext, node: IMarkNode, round: IWorn) => {
    const { tag, at } = node;
    const isShape = SHAPES.has(tag);
    const holds = tag === 'g' || tag === 'svg';
    if (!isShape && !holds && tag !== 'text' && tag !== 'image') {
      return;
    }
    const strength = Math.min(1, numberOr(at.opacity, 1));
    if (strength <= 0) {
      return;
    }
    const worn = wornBy(at, round);
    worn.letters = holds ? lettersOf(at, round.letters) : round.letters;
    context.save();
    if (at.transform) {
      context.transform(...transformOf(at.transform));
    }
    if (at['clip-path'] && at['clip-path'] !== 'none') {
      clipTo(context, at['clip-path']);
    }
    const blend = at['mix-blend-mode'];
    if (blend && blend !== 'normal' && !BLENDS[blend]) {
      report?.(`mix-blend-mode ${blend} is not painted`);
    }
    const blur = at.filter ? blurOf(context, at.filter) : 'none';
    const mixed = BLENDS[blend ?? ''];
    // One shape alone needs no sheet, unless its line lies over its filling.
    const apart =
      (strength < 1 || mixed || blur !== 'none') &&
      (holds || (isShape && worn.fill !== 'none' && worn.stroke !== 'none'));
    let on = context;
    let own: ReturnType<TDeviceSheet> | null = null;
    const reached = apart
      ? reachOf(
          // Its own place and blur are the context's already.
          tag === 'g'
            ? node.kids
            : [{ ...node, at: { ...at, transform: '', filter: '' } }],
          {
            isStroked: worn.stroke !== 'none',
            strokeWidth: worn.strokeWidth,
            miter: worn.miter,
            size: worn.letters.size,
            spacing: worn.letters.spacing,
          },
          matrixOf(context),
          context.canvas,
          spreadOf,
        )
      : null;
    if (reached) {
      own = sheet(reached.width, reached.height);
      const [a, b, c, d, e, f] = matrixOf(context);
      own.context.setTransform(a, b, c, d, e - reached.x, f - reached.y);
      on = own.context;
    } else if (apart) {
      // None of it is on the canvas.
      context.restore();
      return;
    } else {
      context.globalAlpha *= strength;
      if (mixed) {
        context.globalCompositeOperation = mixed;
      }
      if (blur !== 'none') {
        context.filter = blur;
      }
    }
    if (holds) {
      if (tag === 'svg') {
        const [x, y, wide, high] = numbersIn(at.viewBox);
        const across = numberOr(at.width, wide || width);
        const down = numberOr(at.height, high || height);
        on.translate(numberOr(at.x, 0), numberOr(at.y, 0));
        if (wide > 0 && high > 0) {
          const share = Math.min(across / wide, down / high);
          on.translate(
            (across - wide * share) / 2 - x * share,
            (down - high * share) / 2 - y * share,
          );
          on.scale(share, share);
        }
      }
      node.kids.forEach((kid) => paint(on, kid, worn));
    } else if (isShape) {
      paintShape(on, node, worn);
    } else if (tag === 'image') {
      paintPicture(on, node);
    } else {
      paintText(on, node, worn, round);
    }
    if (own && reached) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha *= strength;
      if (mixed) {
        context.globalCompositeOperation = mixed;
      }
      if (blur !== 'none') {
        context.filter = blur;
      }
      const { x, y, width: wide, height: high } = reached;
      context.drawImage(own.canvas, 0, 0, wide, high, x, y, wide, high);
      own.done?.();
    }
    context.restore();
  };

  nodes.forEach((node) => paint(ground, node, BARE));
  return own;
};
