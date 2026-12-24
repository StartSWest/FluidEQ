/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { CROSSFADE_CURVES } from '../../../common/dsp/chain';
import { crossfadeGain, readDspCrossfadeMeter } from '../../dsp/deckCrossfade';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { TDeviceReader } from '../deviceDesk';

/**
 * How much of what the mark is off by a frame puts right, at sixty a second.
 * Low enough that a buffer's step does not show, high enough that a mark set
 * off wrong is on its place in a third of a second.
 */
const PUT_RIGHT = 0.12;
const FRAME_MS = 1000 / 60;
/** A frame that took longer than this is a window that was away. */
const AWAY_MS = 100;

/**
 * How far the crossing is, even from frame to frame. The meter reads the audio
 * clock, which moves a whole buffer at a time (about 10 ms): drawn as it
 * comes, the mark stands for a frame and then skips two steps. A crossing runs
 * at one speed from end to end, so the mark is carried on at the speed the
 * crossing has had so far, and drawn towards the clock a little each frame.
 */
const createEvenRun = () => {
  let begunAt = NaN;
  let begunFrom = 0;
  let before = NaN;
  let shown = 0;
  return {
    step(now: number, heard: number): number {
      const elapsed = now - before;
      before = now;
      if (!(elapsed < AWAY_MS)) {
        begunAt = now;
        begunFrom = heard;
        shown = heard;
        return shown;
      }
      const speed = (heard - begunFrom) / Math.max(FRAME_MS, now - begunAt);
      const due = shown + speed * elapsed;
      const pull = 1 - (1 - PUT_RIGHT) ** (elapsed / FRAME_MS);
      // Never backwards: a crossing only goes on.
      shown = Math.min(1, Math.max(shown, due + (heard - due) * pull));
      return shown;
    },
    reset() {
      before = NaN;
    },
  };
};

/** A figure that keeps what it said until its next quarter of a second. */
const createFigure = () => {
  const reading = createSteadyReading('mean');
  let said = NaN;
  return {
    say(now: number, value: number): number {
      said = reading.sample(now, value) ?? said;
      return said;
    },
    reset() {
      reading.reset();
      said = NaN;
    },
  };
};

/**
 * The Crossfade's readings for a device: how far the crossing is and what each
 * song has left of it, with the curve and the shape that crossing was begun
 * with, which are not the page's once another is picked while it runs. NaN
 * where no two songs cross.
 *
 * `outgoing` and `incoming` are what a needle or a lamp follows;
 * `said.outgoing` and `said.incoming` are the same two as figures, one every
 * quarter of a second, so that a device can write them and they can be read.
 *
 * `since` is the seconds since the last crossing ended. The meter only says
 * that it has: a device lets its mark come back to the start by it, instead
 * of finding it there from one frame to the next.
 */
const startCrossfadeReader = (): TDeviceReader => {
  const run = createEvenRun();
  const outgoingFigure = createFigure();
  const incomingFigure = createFigure();
  let heardBefore = NaN;
  let endedAt = NaN;
  const rest = () => {
    heardBefore = NaN;
    run.reset();
    outgoingFigure.reset();
    incomingFigure.reset();
  };
  return (now) => {
    const meter = readDspCrossfadeMeter();
    if (!meter.active) {
      if (!Number.isNaN(heardBefore)) {
        endedAt = now;
        rest();
      }
      return {
        progress: NaN,
        outgoing: NaN,
        incoming: NaN,
        'said.outgoing': NaN,
        'said.incoming': NaN,
        kind: NaN,
        shape: new Float32Array(0),
        since: (now - endedAt) / 1000,
      };
    }
    if (meter.progress < heardBefore) {
      // Another crossing, begun before the last one was over.
      rest();
    }
    heardBefore = meter.progress;
    const progress = run.step(now, meter.progress);
    const outgoing = crossfadeGain(meter.curve, progress, false, meter.shape);
    const incoming = crossfadeGain(meter.curve, progress, true, meter.shape);
    return {
      progress,
      outgoing,
      incoming,
      'said.outgoing': outgoingFigure.say(now, outgoing),
      'said.incoming': incomingFigure.say(now, incoming),
      kind: CROSSFADE_CURVES.indexOf(meter.curve),
      shape: Float32Array.from(
        [...meter.shape.outgoing, ...meter.shape.incoming].flatMap((point) => [
          point.at,
          point.gain,
        ]),
      ),
      since: NaN,
    };
  };
};

export default startCrossfadeReader;
