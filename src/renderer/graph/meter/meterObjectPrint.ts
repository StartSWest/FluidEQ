/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor, type TArtColour } from '../../../common/instrumentArt';
import type {
  IMeterObjectLabel,
  IMeterObjectScale,
} from '../../../common/meterObject';
import { artStencil } from '../../store/artImages';
import { levelFraction } from '../outputLevel';
import { HOT, MINOR_MARKS, OVER } from './meterArtKit';
import { yAt, type IMeterObjectBox } from './meterObjectBox';

/**
 * What an object meter prints: its dB figures and ticks, the rule beside the
 * wells that thickens from hot to over, and the channels' letters. Printed
 * once, on the sheet that lies over the wells (`meterObjectSheets.ts`).
 */

/** The marks kept when a short window cannot hold them all, first first. */
const LABEL_ORDER = [0, -60, -12, -30, -20, -6, -40];
/** Under this much travel the lesser ticks stand too close to tell apart. */
const MINOR_TRAVEL = 140;

type TContext = CanvasRenderingContext2D;

const ink = (box: IMeterObjectBox, colour: TArtColour) =>
  artColourFor(colour, box.isLight);

const drawLabel = (
  context: TContext,
  box: IMeterObjectBox,
  label: IMeterObjectLabel,
  place: { x: number; y: number; size: number; align: string },
  colour: string,
) => {
  const stencil = artStencil(
    box.worn.pack,
    label.picture,
    box.worn.pictures[label.picture],
    colour,
  );
  if (!stencil) {
    return;
  }
  const width = place.size * label.aspect;
  const shift = { left: 0, center: 0.5, right: 1 }[place.align] ?? 0.5;
  context.drawImage(
    stencil,
    label.from * stencil.width,
    0,
    (label.to - label.from) * stencil.width,
    stencil.height,
    place.x - width * shift,
    place.y - place.size / 2,
    width,
    place.size,
  );
};

/** The labels that stand clear of one another in this travel. */
export const labelsThatFit = (
  labels: readonly IMeterObjectLabel[],
  size: number,
  travel: number,
) => {
  const rank = (db: number) => {
    const at = LABEL_ORDER.indexOf(db);
    return at === -1 ? LABEL_ORDER.length : at;
  };
  return [...labels]
    .sort((a, b) => rank(a.db) - rank(b.db))
    .reduce<IMeterObjectLabel[]>((kept, label) => {
      const isClear = kept.every(
        (other) =>
          Math.abs(levelFraction(other.db) - levelFraction(label.db)) *
            travel >=
          size + 1.5,
      );
      return isClear ? [...kept, label] : kept;
    }, []);
};

const drawZoneRules = (
  context: TContext,
  box: IMeterObjectBox,
  { zones }: IMeterObjectScale,
) => {
  if (!zones) {
    return;
  }
  const hotTop = yAt(box, OVER);
  const hotFoot = yAt(box, HOT);
  const overTop = yAt(box, 1);
  zones.runs.forEach(({ x, length }) => {
    const wide = Math.abs(length);
    const isLeft = length < 0;
    context.fillStyle = ink(box, zones.hot);
    context.fillRect(
      isLeft ? x - wide / 2 : x,
      hotTop + 0.5,
      wide / 2,
      hotFoot - hotTop - 0.5,
    );
    context.fillStyle = ink(box, zones.over);
    context.fillRect(
      isLeft ? x - wide : x,
      overTop,
      wide,
      hotTop - overTop - 0.5,
    );
  });
};

const drawTick = (
  context: TContext,
  box: IMeterObjectBox,
  db: number,
  isMajor: boolean,
) => {
  const { scale } = box.object;
  const y = yAt(box, levelFraction(db));
  scale.runs.forEach(({ x, length }) => {
    const long = isMajor ? length : length * 0.55;
    const left = Math.min(x, x + long);
    if (scale.relief) {
      context.fillStyle = ink(box, scale.relief);
      context.fillRect(left, y + 0.2, Math.abs(long), 0.7);
    }
    context.fillStyle = ink(box, scale.ticks);
    context.fillRect(left, y - 0.5, Math.abs(long), isMajor ? 1 : 0.7);
  });
};

/** A label and, under it, the relief that sets it into the case. */
export const drawInset = (
  context: TContext,
  box: IMeterObjectBox,
  label: IMeterObjectLabel,
  place: { x: number; y: number; size: number; align: string },
  colour: TArtColour,
  relief: TArtColour | undefined,
) => {
  if (relief) {
    const under = { ...place, y: place.y + 0.7 };
    drawLabel(context, box, label, under, ink(box, relief));
  }
  drawLabel(context, box, label, place, ink(box, colour));
};

export const drawObjectPrint = (context: TContext, box: IMeterObjectBox) => {
  const { scale, letters, channels, top, foot } = box.object;
  const travel = box.boxHeight - top - foot;
  const labels = labelsThatFit(scale.labels, scale.size, travel);
  drawZoneRules(context, box, scale);
  labels.forEach((label) => drawTick(context, box, label.db, true));
  if (travel > MINOR_TRAVEL) {
    MINOR_MARKS.forEach((db) => drawTick(context, box, db, false));
  }
  [scale, ...(scale.twin ? [scale.twin] : [])].forEach(({ x, align }) =>
    labels.forEach((label) =>
      drawInset(
        context,
        box,
        label,
        { x, y: yAt(box, levelFraction(label.db)), size: scale.size, align },
        label.db === 0 ? scale.zero : scale.ink,
        scale.relief,
      ),
    ),
  );
  letters?.pictures.forEach((letter, index) =>
    drawInset(
      context,
      box,
      letter,
      {
        x: channels[index] ?? 0,
        y: box.boxHeight - letters.foot - (box.letterLift ?? 0),
        size: letters.size,
        align: 'center',
      },
      letters.ink,
      letters.relief,
    ),
  );
};
