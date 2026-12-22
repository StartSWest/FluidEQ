/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IStripBars } from '../common/waveStrip';
import { stripPicture } from './waveStripPictures';
import { snapTo, type IStage } from './waveStripKit';

/**
 * A STRIP'S BARS (`waveStrip.ts`). The picture is one whole bar at full
 * level; a bar shows as much of it as it reads. Its tip rides on top, so a
 * rounded end or a cap of snow keeps its shape at every height, and what is
 * under it stays still, so the grain never slides.
 */
const paintBars = (stage: IStage, bars: IStripBars) => {
  const { context, width, pixel, gone } = stage;
  const { least, reach, cap, segment, frames, group } = bars;
  const isMirrored = bars.anchor === 'middle';
  const longest = least + reach;
  const tall = isMirrored ? longest * 2 : longest;
  const picture = stripPicture(
    stage.pictures,
    bars.picture,
    bars.width * frames,
    tall,
  );
  if (!picture) {
    return;
  }
  const room = width - bars.inset * 2;
  if (room <= 0) {
    return;
  }
  // Never closer than two device pixels, where bars are a grey and no bars.
  const count = Math.max(1, Math.round(room / Math.max(bars.pitch, pixel * 2)));
  const pitch = room / count;
  const across = picture.width / frames;
  const perUnit = picture.height / tall;
  // The song's bars go by whole: the one leaving hands its place to the next.
  const passed = Math.floor(gone / pitch);
  const slid = gone - passed * pitch;
  const foot = snapTo(stage, bars.y);
  /** `shown` units of the picture from `from`, laid with their top at `at`. */
  const lay = (
    frame: number,
    x: number,
    from: number,
    at: number,
    shown: number,
  ) => {
    if (shown > pixel / 4) {
      context.drawImage(
        picture,
        frame * across,
        from * perUnit,
        across,
        shown * perUnit,
        x,
        at,
        bars.width,
        shown,
      );
    }
  };
  /** One bar `high` units each way it goes. */
  const draw = (frame: number, x: number, high: number) => {
    const tip = Math.min(cap, high);
    if (bars.anchor === 'top') {
      const under = high - tip;
      if (!bars.isMark) {
        lay(frame, x, 0, foot, under);
      }
      lay(frame, x, tall - tip, foot + under, tip);
      return;
    }
    const top = foot - high;
    lay(frame, x, 0, top, tip);
    if (isMirrored) {
      lay(frame, x, tall - tip, foot + high - tip, tip);
      if (!bars.isMark) {
        lay(frame, x, longest - high + tip, top + tip, (high - tip) * 2);
      }
    } else if (!bars.isMark) {
      lay(frame, x, tall - high + tip, top + tip, high - tip);
    }
  };
  for (let index = 0; index <= count; index += 1) {
    const at = bars.inset + (index + 0.5) * pitch - slid;
    const isInside = at > bars.inset - pitch / 2 && at < width - bars.inset;
    if (isInside) {
      const x =
        gone > 0 ? at - bars.width / 2 : snapTo(stage, at - bars.width / 2);
      const high = least + reach * stage.level(at);
      const frame = Math.floor((index + passed) / group) % frames;
      if (segment > 0) {
        // Whole LEDs, and the one being reached lit by as much as it is.
        const lit = Math.floor(high / segment + 0.001);
        const next = Math.min(longest, (lit + 1) * segment);
        const share = high / segment - lit;
        if (bars.isMark) {
          const place = Math.ceil(high / segment - 0.05) * segment;
          lay(frame, x, longest - place, foot - place, place > 0 ? segment : 0);
          if (isMirrored) {
            const under = place - segment;
            lay(
              frame,
              x,
              longest + under,
              foot + under,
              place > 0 ? segment : 0,
            );
          }
        } else {
          draw(frame, x, lit * segment);
          if (share > 0.02 && next > lit * segment) {
            const whole = context.globalAlpha;
            context.globalAlpha = whole * share;
            lay(frame, x, longest - next, foot - next, segment);
            if (isMirrored) {
              lay(
                frame,
                x,
                longest + lit * segment,
                foot + lit * segment,
                segment,
              );
            }
            context.globalAlpha = whole;
          }
        }
      } else {
        draw(frame, x, high);
      }
    }
  }
};

export default paintBars;
