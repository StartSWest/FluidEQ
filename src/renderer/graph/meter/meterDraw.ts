/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { IMeterInksRecipe } from 'common/instrumentPack';
import type { MeterStyle } from 'common/meterStyles';
import {
  drawBar,
  drawCenter,
  drawFlow,
  drawFluid,
  drawMercury,
} from './meterColumns';
import drawPulse from './meterGauges';
import { drawLeds, drawSegments, drawStack } from './meterLadders';
import {
  type IChannelLevel,
  type IChannelRect,
  type IMeterPen,
  bodyStops,
  fillBetween,
  innerOf,
  lampStops,
  levelRamp,
  litStops,
  ownBodyStops,
  ownLampStops,
  travellingStops,
} from './meterPaint';
import { drawLighter, tellsHeard } from './meterLoudness';
import { edgeInk, type IStrip, SLOT_ALPHA, UNLIT_ALPHA } from './meterStrip';
import { drawVu } from './meterVu';
import { luminance, toLinear } from '../../utils/oklab';
import { readSurface } from '../../utils/theme';

const DRAW: Record<MeterStyle, (strip: IStrip) => void> = {
  bar: drawBar,
  segments: drawSegments,
  leds: drawLeds,
  fluid: drawFluid,
  mercury: drawMercury,
  needle: drawVu,
  pulse: drawPulse,
  stack: drawStack,
  flow: drawFlow,
  center: drawCenter,
};

/**
 * A theme colour laid down at part strength. `color-mix` because the token
 * can arrive as anything CSS writes — a hex, or a mix of its own under a
 * scene's cover — and a canvas takes the same syntax the stylesheet does.
 */
const faded = (colour: string, alpha: number) =>
  `color-mix(in srgb, ${colour} ${Math.round(alpha * 100)}%, transparent)`;

/** The last unlit lamp worked out, by the colours it was laid down from. */
let unlitSample: { key: string; luminance: number | undefined } | undefined;
let sampleCanvas: HTMLCanvasElement | undefined;

/**
 * An unlit lamp's relative luminance as the meter paints it on `floor`: the
 * slot's well at `SLOT_ALPHA` (`drawSlot`), the unlit colour over it at
 * `UNLIT_ALPHA` (`drawChannel`). Laid down on a one-pixel canvas and read
 * back, because the tokens arrive as anything CSS writes - the unlit colour
 * is a `color-mix` - and a canvas composites them exactly as the meter's
 * own does. Worked out again only when one of the three changes.
 * Undefined where no canvas can be read back.
 */
export const unlitLuminance = (
  floor: string,
  well: string,
  unlit: string,
): number | undefined => {
  const key = `${floor} ${well} ${unlit}`;
  if (unlitSample?.key === key) {
    return unlitSample.luminance;
  }
  if (!sampleCanvas) {
    sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 1;
    sampleCanvas.height = 1;
  }
  const context = sampleCanvas.getContext('2d', { willReadFrequently: true });
  let sampled: number | undefined;
  if (context) {
    [floor, faded(well, SLOT_ALPHA), faded(unlit, UNLIT_ALPHA)].forEach(
      (paint) => {
        context.fillStyle = paint;
        context.fillRect(0, 0, 1, 1);
      },
    );
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    sampled = luminance([red, green, blue].map((byte) => toLinear(byte / 255)));
  }
  unlitSample = { key, luminance: sampled };
  return sampled;
};

/** A one-device-pixel frame just inside a box, drawn as four fills. */
const frame = (pen: IMeterPen, box: IChannelRect) => {
  const left = pen.px(box.x);
  const top = pen.px(box.y);
  const right = pen.px(box.x + box.width);
  const bottom = pen.px(box.y + box.height);
  const { context, hair } = pen;
  context.fillRect(left, top, right - left, hair);
  context.fillRect(left, bottom - hair, right - left, hair);
  context.fillRect(left, top + hair, hair, bottom - top - 2 * hair);
  context.fillRect(right - hair, top + hair, hair, bottom - top - 2 * hair);
};

/**
 * The slot every style stands in: one well, one crisp border, square.
 *
 * Five styles used to draw a container of their own and five stood in a
 * slot whose edge faded out toward the foot, so cycling changed the
 * instrument as well as the reading. One slot with ten readings in it is a
 * meter with ten looks. The border takes the clip warning's red while a
 * channel is clipped, fading with the warning; it used to heat the whole
 * well in a red wash, a glow by another name.
 *
 * Except the leaning pile, whose slabs slide past any box they stand in
 * (`drawStack`); switched off, it is the slot like the rest.
 */
export const standsInSlot = (style: MeterStyle) => style !== 'stack';

export const drawSlot = (
  pen: IMeterPen,
  rect: IChannelRect,
  well: string,
  warnLevel: number,
) => {
  pen.context.fillStyle = faded(well, SLOT_ALPHA);
  fillBetween(pen, rect.x, rect.y, rect.x + rect.width, rect.y + rect.height);
  pen.context.fillStyle =
    warnLevel > 0.001
      ? faded(pen.inks.zones.clip, 0.3 + 0.7 * warnLevel)
      : edgeInk();
  frame(pen, rect);
};

/**
 * The clip lamp: a three-pixel cap across the top of the slot, over the
 * reading, lit while samples reach the rail and fading after. The one place
 * the warning is said, where the trouble is.
 */
export const drawClipCap = (
  pen: IMeterPen,
  rect: IChannelRect,
  warnLevel: number,
) => {
  if (warnLevel <= 0.001) {
    return;
  }
  const inner = innerOf(pen, rect);
  pen.context.fillStyle = pen.inks.zones.clip;
  pen.context.globalAlpha = warnLevel;
  fillBetween(pen, inner.x, inner.y, inner.x + inner.width, inner.y + 3);
  pen.context.globalAlpha = 1;
};

/**
 * A worn meter pack (`wornInstruments.ts`): its inks, and how far its
 * reading glows, in CSS pixels.
 */
export interface IMeterOwn {
  inks: IMeterInksRecipe;
  glow: number;
}

/**
 * One channel's reading in one of the ten styles, inside its slot; in a worn
 * meter pack's colours (`own`) instead of the window's, Rainbow mode
 * included, since the pack is the colour that was chosen.
 */
export const drawChannel = (
  pen: IMeterPen,
  rect: IChannelRect,
  reading: IChannelLevel,
  style: MeterStyle,
  isRainbow: boolean,
  unlit: string,
  own?: IMeterOwn,
) => {
  const rms = tellsHeard(style) ? reading.rms : undefined;
  // Between two hits the peak falls faster than the RMS, and the reading is
  // never drawn under how loud it is heard.
  const channel = {
    ...reading,
    rms,
    level: Math.max(reading.level, rms ?? 0),
  };
  const inner = innerOf(pen, rect);
  const rainbow = isRainbow && own === undefined;
  const stops = litStops(
    pen.inks,
    own ? ownBodyStops(own.inks) : bodyStops(rainbow),
  );
  // The two ladders carry one travelling colour in Rainbow mode rather than
  // the whole rainbow up an eighteen-pixel strip.
  const travels = rainbow && (style === 'segments' || style === 'leds');
  let lampSource = travels ? travellingStops(pen.now) : lampStops(rainbow);
  if (own) {
    lampSource = ownLampStops(own.inks);
  }
  pen.context.save();
  if (own && own.glow > 0) {
    // The reading's own light, on the reading alone: the slot and its frame
    // are drawn before, outside this save, and each style paints its unlit
    // lamps out of it (`withoutGlow`). A shadow's blur is in device pixels,
    // untouched by the context's scale.
    pen.context.shadowColor = pen.inks.safe;
    pen.context.shadowBlur = own.glow / pen.hair;
  }
  const strip: IStrip = {
    pen,
    rect,
    inner,
    channel,
    isRainbow: rainbow,
    unlit: faded(unlit, UNLIT_ALPHA),
    body: levelRamp(pen, inner, stops),
    bodyStops: stops,
    lamps: levelRamp(pen, inner, litStops(pen.inks, lampSource)),
  };
  DRAW[style](strip);
  pen.context.restore();
  if (style !== 'needle') {
    drawLighter(
      strip,
      style,
      own?.inks.well ?? readSurface('--meter-well', '#2e4f63'),
    );
  }
};

/**
 * Whether a style's drawing moves between readings — the liquid's surface,
 * the current, the pulse, the pile's lean, and the ladders' travelling
 * colour in Rainbow mode — so the frame loop stays awake for it through a
 * steady passage.
 */
export const meterStyleMoves = (style: MeterStyle, isRainbow: boolean) =>
  style === 'fluid' ||
  style === 'flow' ||
  style === 'pulse' ||
  style === 'stack' ||
  (isRainbow && (style === 'segments' || style === 'leds'));
