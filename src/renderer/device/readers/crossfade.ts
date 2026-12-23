/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { CROSSFADE_CURVES } from '../../../common/dsp/chain';
import { readDspCrossfadeMeter } from '../../dsp/deckCrossfade';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Crossfade's readings for a device: how far the crossing is and what each
 * song has left of it, with the curve and the shape that crossing was begun
 * with, which are not the page's once another is picked while it runs. NaN
 * where no two songs cross.
 *
 * `since` is the seconds since the last crossing ended. The meter only says
 * that it has: a device lets its mark come back to the start by it, instead
 * of finding it there from one frame to the next.
 */
const startCrossfadeReader = (): TDeviceReader => {
  let wasCrossing = false;
  let endedAt = NaN;
  return (now) => {
    const meter = readDspCrossfadeMeter();
    if (!meter.active) {
      if (wasCrossing) {
        wasCrossing = false;
        endedAt = now;
      }
      return {
        progress: NaN,
        outgoing: NaN,
        incoming: NaN,
        kind: NaN,
        shape: new Float32Array(0),
        since: (now - endedAt) / 1000,
      };
    }
    wasCrossing = true;
    return {
      progress: meter.progress,
      outgoing: meter.outgoingGain,
      incoming: meter.incomingGain,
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
