/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { HELP_CAPTURE_SCALE, type THelpBox } from './helpGuide';
import {
  clamp,
  HELP_CALLOUT_BADGE,
  HELP_CALLOUT_PITCH,
  passesThrough,
  readingOrder,
  spreadAlong,
  type IHelpPoint,
  type IHelpRect,
} from './helpCalloutGeometry';
import { assignSides, SIDES, type THelpSide } from './helpCalloutSides';

/**
 * Numbered call-outs round a help capture, the way a printed manual does it: a
 * circle in the margin for every control, a line from the circle to the
 * control, and the numbered list under the picture.
 *
 * They replaced a crop of the capture drawn beside each line of the list. Most
 * controls have no picture worth cropping — a label, a knob, a whole panel —
 * and the crops came out as fragments of words ("EC", "De"), flat teal blocks
 * cut from a selected button, or empty squares once a capture was retaken at
 * another size. A number cannot go stale like that, and every control gets
 * one, not only the ones that happen to have an icon.
 *
 * Everything here is in CSS pixels at the size the capture is drawn, so the
 * circles stay one readable size whatever the capture's own size; the reader
 * lays it out again when its column changes width, and the exported guide
 * lays it out once for its column. The NUMBERS never depend on the width —
 * they follow the capture in reading order — so a reader who resizes the
 * window, and a reader of the printed guide, see the same number on the same
 * control.
 */

export type { THelpSide } from './helpCalloutSides';

/**
 * What the call-outs are laid out from: a picture's own size and where its
 * controls are on it. A capture is one as it is written in its chapter; a
 * live figure is one once it has been drawn and its controls measured
 * (`HelpLiveFigure`).
 */
export interface IHelpLayout {
  readonly width: number;
  readonly height: number;
  readonly controls?: readonly { readonly box: THelpBox }[];
  /**
   * The largest it is drawn, as a share of its own size. A capture's pixels
   * are the screen's two to one, and it is drawn at most `1 / 1.5` of them,
   * which is what it was on screen and a third more; a live figure is laid
   * out in CSS pixels, so it gives its own figure for the same size.
   */
  readonly maxScale?: number;
  /**
   * How its controls are numbered: across the picture in reading order, for
   * a capture whose controls are listed in any order, or in the order they
   * are listed, for a live figure — which is numbered before it is drawn and
   * in the exported guide, where nothing of it is measured.
   */
  readonly numbering?: 'reading' | 'listed';
}

export interface IHelpCallout {
  /** In the circle and beside the control's line in the list; from 1. */
  readonly number: number;
  /** Which of the figure's controls this points at. */
  readonly index: number;
  readonly side: THelpSide;
  /** The circle's centre. */
  readonly badge: IHelpPoint;
  /** Where the line leaves the circle's edge. */
  readonly start: IHelpPoint;
  /** Where the line ends: just inside the control, at its nearest point. */
  readonly anchor: IHelpPoint;
  /** Where the line's end is marked with a dot: just outside it (`DOT_CLEAR`). */
  readonly dot: IHelpPoint;
  /** The control on the frame, for the ring drawn while it is pointed at. */
  readonly box: IHelpRect;
}

export interface IHelpCalloutPlan {
  /** The whole annotated picture: the capture and its margins. */
  readonly width: number;
  readonly height: number;
  /** Where the capture sits in it. */
  readonly image: IHelpRect;
  /** In number order, which is the order of the list under the picture. */
  readonly callouts: readonly IHelpCallout[];
}

export interface IHelpCalloutRoom {
  /** The column's width. */
  readonly width: number;
  /** The tallest the capture itself may be drawn. */
  readonly maxImageHeight: number;
}

const PITCH = HELP_CALLOUT_PITCH;
/** The clear run of line between a circle and the capture's edge. */
const LEAD = 16;
/** A margin with circles in it. */
const GUTTER = HELP_CALLOUT_BADGE + LEAD;
/** How far from either end of a control's edge its line may meet it. */
const INSET = 4;

/**
 * How far outside a control's edge its line's dot stands: the dot's radius
 * and its outline, so the dot touches the control and covers none of it. It
 * stood a pixel inside, and a control's edge is where its words start: "0 dB"
 * read "•) dB" on the bands' scale, "Music" lost its M in the profiles' list,
 * and the Tone tab's names had a dot on their capitals (2026-12-11).
 */
const DOT_CLEAR = 3.5;

const captureSize = (
  figure: IHelpLayout,
  room: IHelpCalloutRoom,
  margins: number,
) => {
  const scale = Math.min(
    figure.maxScale ?? 1 / HELP_CAPTURE_SCALE,
    Math.max(1, room.width - margins) / figure.width,
    Math.max(1, room.maxImageHeight) / figure.height,
  );
  return {
    scale,
    width: figure.width * scale,
    height: figure.height * scale,
  };
};

/**
 * The call-out whose line crosses the most other controls, if any does.
 *
 * A panel a control sits inside does not count — its line has to leave
 * through that border whichever way it goes.
 */
const worstCrossing = (plan: IHelpCalloutPlan): IHelpCallout | undefined => {
  let worst: IHelpCallout | undefined;
  let most = 0;
  plan.callouts.forEach((callout) => {
    const centre = {
      x: callout.box.left + callout.box.width / 2,
      y: callout.box.top + callout.box.height / 2,
    };
    const crossed = plan.callouts.filter((other) => {
      if (other.index === callout.index) {
        return false;
      }
      const { box } = other;
      const holds =
        centre.x > box.left &&
        centre.x < box.left + box.width &&
        centre.y > box.top &&
        centre.y < box.top + box.height;
      return !holds && passesThrough(callout.start, callout.anchor, box);
    }).length;
    if (crossed > most) {
      most = crossed;
      worst = callout;
    }
  });
  return worst;
};

/**
 * The capture, its margins, and a numbered circle and line for every control.
 *
 * Laid out, then checked: a side's circles are spread so none overlaps
 * another, and on a crowded side that can push a circle far enough along it
 * that its line has to cross a neighbouring control to reach its own — the
 * header of the gallery at a narrow width sent Categories' line through the
 * search box. The worst such line's circle is then barred from that side and
 * everything is laid out again, one circle at a time, until no line crosses
 * anything or the offender has no side left to try.
 */
export const planHelpCallouts = (
  figure: IHelpLayout,
  room: IHelpCalloutRoom,
): IHelpCalloutPlan => {
  const controls = figure.controls ?? [];
  if (controls.length === 0) {
    const size = captureSize(figure, room, 0);
    return {
      width: size.width,
      height: size.height,
      image: { left: 0, top: 0, width: size.width, height: size.height },
      callouts: [],
    };
  }
  const banned = controls.map(() => new Set<THelpSide>());
  let plan = layOut(figure, room, banned);
  for (let round = 0; round < controls.length * SIDES.length; round += 1) {
    const offender = worstCrossing(plan);
    if (!offender || banned[offender.index].size >= SIDES.length - 1) {
      break;
    }
    banned[offender.index].add(offender.side);
    plan = layOut(figure, room, banned);
  }
  return plan;
};

/**
 * One layout with the sides a circle may not use.
 *
 * Twice over: once with a margin kept on both sides to decide which margin
 * each circle goes in, then again with only the margins that are used, so a
 * capture with nothing on its right is drawn wider rather than beside an empty
 * gutter. A wider capture only makes every side longer, so the first pass's
 * choices still fit.
 */
function layOut(
  figure: IHelpLayout,
  room: IHelpCalloutRoom,
  banned: readonly ReadonlySet<THelpSide>[],
): IHelpCalloutPlan {
  const controls = figure.controls ?? [];
  const draft = captureSize(figure, room, 2 * GUTTER);
  const sides = assignSides(
    controls.map(({ box: [x, y, width, height] }) => ({
      left: x * draft.scale,
      top: y * draft.scale,
      right: (x + width) * draft.scale,
      bottom: (y + height) * draft.scale,
    })),
    draft.width,
    draft.height,
    banned,
  );
  const uses = (side: THelpSide) => sides.includes(side);
  const count = (side: THelpSide) =>
    sides.filter((each) => each === side).length;
  const margin = {
    left: uses('left') ? GUTTER : 0,
    right: uses('right') ? GUTTER : 0,
    top: uses('top') ? GUTTER : 0,
    bottom: uses('bottom') ? GUTTER : 0,
  };

  const size = captureSize(figure, room, margin.left + margin.right);
  // A side column holds every circle given to it: when it needs more height
  // than the capture and its header and footer offer, the frame grows by the
  // difference, half above and half below.
  const column = Math.max(count('left'), count('right'));
  const columnSpan = column > 0 ? (column - 1) * PITCH + HELP_CALLOUT_BADGE : 0;
  const offered = margin.top + size.height + margin.bottom;
  if (columnSpan > offered) {
    margin.top += (columnSpan - offered) / 2;
    margin.bottom += (columnSpan - offered) / 2;
  }
  const image: IHelpRect = {
    left: margin.left,
    top: margin.top,
    width: size.width,
    height: size.height,
  };
  const frameWidth = margin.left + size.width + margin.right;
  const frameHeight = margin.top + size.height + margin.bottom;
  const boxes = controls.map(({ box: [x, y, width, height] }) => ({
    left: image.left + x * size.scale,
    top: image.top + y * size.scale,
    width: width * size.scale,
    height: height * size.scale,
  }));
  const centres = boxes.map((box) => ({
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
  }));

  // Where each circle stands along its side.
  const along = new Array<number>(controls.length);
  SIDES.forEach((side) => {
    const members = controls
      .map((_, index) => index)
      .filter((index) => sides[index] === side);
    if (members.length === 0) {
      return;
    }
    const horizontal = side === 'top' || side === 'bottom';
    const half = HELP_CALLOUT_BADGE / 2;
    // A header or footer runs the capture's width; a side column runs the
    // whole frame's height, corners included.
    const placed = spreadAlong(
      members.map((index) =>
        horizontal ? centres[index].x : centres[index].y,
      ),
      horizontal ? image.left + half : half,
      horizontal ? image.left + image.width - half : frameHeight - half,
    );
    members.forEach((index, step) => {
      along[index] = placed[step];
    });
  });

  // A header or footer circle stands just off the capture, whatever height
  // the side columns gave the frame, so its line stays short.
  const badgeOf = (index: number): IHelpPoint => {
    const half = HELP_CALLOUT_BADGE / 2;
    switch (sides[index]) {
      case 'top':
        return { x: along[index], y: image.top - LEAD - half };
      case 'bottom':
        return {
          x: along[index],
          y: image.top + image.height + LEAD + half,
        };
      case 'left':
        return { x: half, y: along[index] };
      default:
        return { x: frameWidth - half, y: along[index] };
    }
  };

  const numbers = new Array<number>(controls.length);
  (figure.numbering === 'listed'
    ? controls.map((_, index) => index)
    : readingOrder(controls.map((control) => control.box))
  ).forEach((index, position) => {
    numbers[index] = position + 1;
  });

  return {
    width: frameWidth,
    height: frameHeight,
    image,
    callouts: controls
      .map((_, index): IHelpCallout => {
        const box = boxes[index];
        const badge = badgeOf(index);
        // The line enters through the edge that faces its circle and stops
        // on it, at least `INSET` from either end of that edge, so it never
        // meets the control at a corner. Coming in from a side column at a
        // slant, a line that went four pixels in could clip the corner of the
        // row above or below — on the rack's list at a narrow width those
        // rows touch.
        const across = sides[index] === 'left' || sides[index] === 'right';
        const insetX = across ? 0 : Math.min(INSET, box.width / 2);
        const insetY = across ? Math.min(INSET, box.height / 2) : 0;
        const anchor = {
          x: clamp(badge.x, box.left + insetX, box.left + box.width - insetX),
          y: clamp(badge.y, box.top + insetY, box.top + box.height - insetY),
        };
        const dx = anchor.x - badge.x;
        const dy = anchor.y - badge.y;
        const length = Math.hypot(dx, dy) || 1;
        const reach = HELP_CALLOUT_BADGE / 2;
        const outward: Record<THelpSide, IHelpPoint> = {
          left: { x: -DOT_CLEAR, y: 0 },
          right: { x: DOT_CLEAR, y: 0 },
          top: { x: 0, y: -DOT_CLEAR },
          bottom: { x: 0, y: DOT_CLEAR },
        };
        const away = outward[sides[index]];
        return {
          number: numbers[index],
          index,
          side: sides[index],
          badge,
          start: {
            x: badge.x + (dx / length) * reach,
            y: badge.y + (dy / length) * reach,
          },
          anchor,
          dot: { x: anchor.x + away.x, y: anchor.y + away.y },
          box,
        };
      })
      .sort((left, right) => left.number - right.number),
  };
}
