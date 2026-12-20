/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TArtColour } from '../../../common/instrumentArt';
import type { IMeterDialLevel } from '../../../common/meterArt';
import { artImage } from '../../store/artImages';
import {
  drawLamp,
  HOT,
  ink,
  OVER,
  patternOf,
  roundRect,
  segmentPath,
  tileOrigin,
  yOf,
  zoneInk,
  type IMeterArtChannel,
  type IMeterArtFrame,
} from './meterArtKit';
import type { IChipPlace } from './meterPrint';
import { drawLetters, drawScale, withScaleRoom } from './meterArtScale';

export type { IMeterArtChannel, IMeterArtFrame } from './meterArtKit';

/**
 * THE OUTPUT METER IN A PACK'S OWN DRAWING (`meterArt.ts`). The box, the
 * two channels' places and the readings are the meter's own
 * (`OutputLevelMeter.tsx`); this draws them the way the pack says: a plate,
 * wells, the level as a bar, a ladder, a tube or a needle dial, the dB
 * scale in the pack's lettering, the held peak and the clip lamps.
 */

/**
 * The plate: the whole box, so the channel letters and the style's name
 * under the wells stand inside it. It stopped 14 px above the foot, and the
 * name printed below it sat half on its edge and half off (Ivan, 2026-12-16:
 * "put the name always inside the card").
 */
export const artPlateRect = (boxWidth: number, boxHeight: number) => ({
  x: 1,
  y: 1,
  width: boxWidth - 2,
  height: boxHeight - 2,
});

/**
 * A pack-drawn meter's foot under its wells: the channel letters
 * (`artLetterCentre`), then the style's name on one line or two.
 */
export const ART_FOOT_BAND = 36;

/**
 * Where a pack-drawn meter prints the style's name: a chip 11 px tall a line
 * whose foot is 3 px inside the plate's, no wider than the plate less 3 px a
 * side, under the channel letters, in `ink` on the plate's own colour.
 */
export const artChipPlace = (
  boxWidth: number,
  boxHeight: number,
  ink: string,
  ground?: string,
): IChipPlace => ({
  bottom: boxHeight - 4,
  maxWidth: boxWidth - 8,
  height: 11,
  ink,
  ...(ground === undefined ? {} : { ground }),
});

/** Where the plate's picture has a tile's corner: on the plate's foot, centred across it. */
export const plateTileOrigin = (
  boxWidth: number,
  boxHeight: number,
  tile: number,
) => {
  const rect = artPlateRect(boxWidth, boxHeight);
  return tileOrigin(rect.x, rect.width, rect.y + rect.height, tile);
};

/** The band the name takes at the foot of the box, which a dial keeps clear of. */
const ART_CHIP_ROOM = 18;

const drawPlate = (frame: IMeterArtFrame) => {
  const { plate } = frame.art;
  if (!plate) {
    return;
  }
  const { context } = frame;
  const rect = artPlateRect(frame.boxWidth, frame.boxHeight);
  roundRect(context, rect.x, rect.y, rect.width, rect.height, plate.radius);
  context.fillStyle = ink(frame, plate.fill);
  context.fill();
  const pattern = plate.picture
    ? patternOf(
        frame,
        plate.picture,
        plate.tile,
        plateTileOrigin(frame.boxWidth, frame.boxHeight, plate.tile),
      )
    : undefined;
  if (pattern) {
    context.fillStyle = pattern;
    context.fill();
  }
  if (plate.edge) {
    context.strokeStyle = ink(frame, plate.edge);
    context.lineWidth = 1;
    context.stroke();
  }
};

const drawWell = (frame: IMeterArtFrame, centre: number) => {
  const { well } = frame.art;
  const { context } = frame;
  const x = centre - well.width / 2 - 2;
  const radius = well.round === 'pill' ? (well.width + 4) / 2 : 1.5;
  roundRect(
    context,
    x,
    frame.rectY - 2,
    well.width + 4,
    frame.rectHeight + 4,
    radius,
  );
  context.fillStyle = ink(frame, well.fill);
  context.fill();
  if (well.edge && well.edgeWidth > 0) {
    context.strokeStyle = ink(frame, well.edge);
    context.lineWidth = well.edgeWidth;
    context.stroke();
  }
};

const drawLevel = (
  frame: IMeterArtFrame,
  centre: number,
  channel: IMeterArtChannel,
) => {
  const { level } = frame.art;
  const { context } = frame;
  const { width } = frame.art.well;
  const left = centre - width / 2;
  const bottom = frame.rectY + frame.rectHeight;
  if (level.kind === 'ladder') {
    // As many cells as the height holds at a size that keeps their shape: a
    // short window's meter drew 34 cells two pixels tall, and a hex or a pill
    // that small is a smudge.
    const smallest =
      level.shape === 'rect' ? 3 + level.gap : width * 0.55 + level.gap;
    const segments = Math.max(
      6,
      Math.min(level.segments, Math.floor(frame.rectHeight / smallest)),
    );
    const pitch = frame.rectHeight / segments;
    const height = Math.max(1, pitch - level.gap);
    for (let segment = 0; segment < segments; segment += 1) {
      const at = (segment + 0.5) / segments;
      const y = bottom - (segment + 1) * pitch + level.gap / 2;
      const isLit = at <= channel.level;
      segmentPath(context, level.shape, left, y, width, height);
      context.fillStyle = isLit
        ? zoneInk(frame, at)
        : ink(frame, frame.art.zones.unlit);
      context.fill();
      if (isLit && level.sheen > 0) {
        context.save();
        context.clip();
        context.globalAlpha = level.sheen;
        context.fillStyle = '#ffffff';
        context.fillRect(left, y, width, height * 0.4);
        context.restore();
      }
    }
    return;
  }
  const top = yOf(frame, channel.level);
  if (level.kind === 'tube') {
    const column = width * 0.44;
    const gradient = context.createLinearGradient(0, bottom, 0, frame.rectY);
    gradient.addColorStop(0, ink(frame, frame.art.zones.safe));
    gradient.addColorStop(HOT, ink(frame, frame.art.zones.safe));
    gradient.addColorStop(
      Math.min(1, HOT + 0.03),
      ink(frame, frame.art.zones.hot),
    );
    gradient.addColorStop(OVER, ink(frame, frame.art.zones.hot));
    gradient.addColorStop(
      Math.min(1, OVER + 0.02),
      ink(frame, frame.art.zones.over),
    );
    // The bulb sits in the foot of the well, as a thermometer's does: hung
    // below it, it covered the channel letters.
    const bulb = bottom - width / 2;
    context.fillStyle = gradient;
    roundRect(
      context,
      centre - column / 2,
      Math.min(top, bulb),
      column,
      bulb - Math.min(top, bulb),
      column / 2,
    );
    context.fill();
    context.beginPath();
    context.arc(centre, bulb, width * 0.4, 0, Math.PI * 2);
    context.fill();
    return;
  }
  if (level.kind !== 'bar' || top >= bottom) {
    return;
  }
  // From the foot of the well, as the reading rises from it.
  const pattern = level.texture
    ? patternOf(
        frame,
        level.texture,
        level.tile,
        tileOrigin(left, width, bottom, level.tile),
      )
    : undefined;
  if (pattern) {
    context.fillStyle = pattern;
    context.fillRect(left, top, width, bottom - top);
  } else {
    // The zones as crisp bands, where the reading reaches them.
    const bands: [number, number, TArtColour][] = [
      [0, HOT, frame.art.zones.safe],
      [HOT, OVER, frame.art.zones.hot],
      [OVER, 1, frame.art.zones.over],
    ];
    bands.forEach(([from, to, colour]) => {
      const reach = Math.min(to, channel.level);
      if (reach > from) {
        context.fillStyle = ink(frame, colour);
        context.fillRect(
          left,
          yOf(frame, reach),
          width,
          yOf(frame, from) - yOf(frame, reach),
        );
      }
    });
  }
  if (level.cap) {
    context.fillStyle = ink(frame, level.cap);
    context.fillRect(left, top, width, 1.5);
  }
};

const drawPeak = (frame: IMeterArtFrame, centre: number, peak: number) => {
  if (peak <= 0) {
    return;
  }
  const { context } = frame;
  const y = yOf(frame, peak);
  const { width } = frame.art.well;
  context.fillStyle = ink(frame, frame.art.peak.colour);
  if (frame.art.peak.shape === 'diamond') {
    context.beginPath();
    context.moveTo(centre, y - 3);
    context.lineTo(centre + 3, y);
    context.lineTo(centre, y + 3);
    context.lineTo(centre - 3, y);
    context.closePath();
    context.fill();
    return;
  }
  context.fillRect(
    centre - width / 2 - 1,
    Math.round(y) - 0.75,
    width + 2,
    1.5,
  );
};

/** One dial: its face, its needle at the reading, its lamp. */
const drawDial = (
  frame: IMeterArtFrame,
  dial: IMeterDialLevel,
  box: { x: number; y: number; width: number; height: number },
  channel: IMeterArtChannel,
) => {
  const { context } = frame;
  const width = Math.min(box.width, box.height * dial.aspect);
  const height = width / dial.aspect;
  const x = box.x + (box.width - width) / 2;
  const y = box.y + (box.height - height) / 2;
  const face = artImage(
    frame.worn.pack,
    dial.face,
    frame.worn.pictures[dial.face],
  );
  if (face) {
    context.drawImage(face, x, y, width, height);
  }
  const angle =
    ((dial.from + (dial.to - dial.from) * (frame.isOff ? 0 : channel.level)) *
      Math.PI) /
    180;
  const pivotX = x + dial.pivotX * width;
  const pivotY = y + dial.pivotY * height;
  const reach = dial.reach * width;
  context.strokeStyle = ink(frame, dial.needle);
  context.lineWidth = dial.needleWidth;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(pivotX, pivotY);
  context.lineTo(
    pivotX + reach * Math.cos(angle),
    pivotY + reach * Math.sin(angle),
  );
  context.stroke();
  drawLamp(
    frame,
    x + dial.lampX * width,
    y + dial.lampY * height,
    channel.warn,
  );
};

/** One frame of the meter in the pack's own drawing. */
export const drawMeterArt = (given: IMeterArtFrame) => {
  const { level } = given.art;
  if (level.kind === 'dial') {
    // The dials stand together in the middle of the box, one over the other,
    // as wide as the box lets them: a share of the height each left two
    // small dials a long way apart in a tall side bar.
    // The name's band at the foot is left to the name.
    const count = Math.max(1, given.channels.length);
    const gap = 6;
    const room = given.boxHeight - ART_CHIP_ROOM;
    const width = Math.max(
      1,
      Math.min(
        given.boxWidth - 4,
        ((room - 4 - gap * (count - 1)) / count) * level.aspect,
      ),
    );
    const height = width / level.aspect;
    const top = (room - (height * count + gap * (count - 1))) / 2;
    given.channels.forEach((channel, index) => {
      drawDial(
        given,
        level,
        {
          x: (given.boxWidth - width) / 2,
          y: top + index * (height + gap),
          width,
          height,
        },
        channel,
      );
    });
    return;
  }
  const frame = withScaleRoom(given);
  drawPlate(frame);
  drawScale(frame);
  frame.centres.forEach((centre, index) => {
    const channel = frame.channels[index];
    drawWell(frame, centre);
    if (!frame.isOff && channel) {
      drawLevel(frame, centre, channel);
      drawPeak(frame, centre, channel.peak);
    }
    drawLamp(
      frame,
      centre,
      frame.rectY - 7,
      frame.isOff ? 0 : (channel?.warn ?? 0),
    );
  });
  drawLetters(frame);
};
