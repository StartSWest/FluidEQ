/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { decodeTelemetry, MAGIC_TELEMETRY } from 'main/dspHost/wire';

it('decodes processing buffers separately from the output device buffer', () => {
  const bytes = Buffer.alloc(192);
  bytes.writeUInt32LE(MAGIC_TELEMETRY, 0);
  bytes.writeUInt32LE(1440, 24);
  bytes.writeUInt32LE(48000, 80);
  bytes.writeUInt32LE(336, 112);
  // linear EQ, restoration, leveler, room, bass punch, maximizer, headroom,
  // then the word the final guard used to write, a zero since it was removed.
  bytes.writeUInt32LE(240, 136);
  bytes.writeUInt32LE(96, 140);
  bytes.write('{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}', 152, 'ascii');
  const result = decodeTelemetry(bytes);
  expect(result?.latencyFrames).toBe(1440);
  expect(result).toMatchObject({
    processingEndpoint: '{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}',
    processingLatency: {
      rate: 48000,
      frames: 336,
      parts: [
        { stage: 'maximizer', frames: 240 },
        { stage: 'headroom', frames: 96 },
      ],
    },
  });
});

it('refuses unavailable or inconsistent processing snapshots without discarding transport', () => {
  const bytes = Buffer.alloc(192);
  bytes.writeUInt32LE(MAGIC_TELEMETRY, 0);
  bytes.writeUInt32LE(48000, 80);
  bytes.writeDoubleLE(12.5, 96);
  bytes.writeUInt32LE(0xffffffff, 112);
  expect(decodeTelemetry(bytes)).toMatchObject({
    deckPositionSeconds: 12.5,
    processingLatency: undefined,
  });
  bytes.writeUInt32LE(100, 112);
  expect(decodeTelemetry(bytes)?.processingLatency).toBeUndefined();
  bytes.writeUInt32LE(0, 112);
  expect(decodeTelemetry(bytes)?.processingLatency).toEqual({
    rate: 48000,
    frames: 0,
    parts: [],
  });
});

/**
 * Dialogue's voice model holds the sound for 90 ms, and the frame has no word
 * left for it: it rides over the stages' bits. Left out, the parts did not
 * add up and the whole reading was thrown away.
 */
it('reads Dialogue’s delay from the upper half of the stages’ word', () => {
  const bytes = Buffer.alloc(192);
  bytes.writeUInt32LE(MAGIC_TELEMETRY, 0);
  bytes.writeUInt32LE(48000, 80);
  bytes.writeUInt32LE(240 + 4320, 112);
  bytes.writeUInt32LE(240, 136);
  bytes.writeUInt32LE((1 << 8) + (1 << 15) + 4320 * 0x10000, 148); // eslint-disable-line no-bitwise -- the native active-stage bitmask
  expect(decodeTelemetry(bytes)?.processingLatency).toEqual({
    rate: 48000,
    frames: 4560,
    parts: [
      { stage: 'maximizer', frames: 240, active: true },
      { stage: 'dialogue', frames: 4320, active: true },
    ],
  });
});

/**
 * A filter that is on is in the list, with what it adds, nothing included
 * (Ivan, 2026-12-17: "knob eq still not counted in the lag"). The Knob EQ
 * and Dynamics add no delay; the host says they are on in bits 13 and 14 of
 * its mask, and they are listed at 0 in the order the sound meets them.
 */
it('lists the Knob EQ and Dynamics at 0 while they are on', () => {
  const bytes = Buffer.alloc(192);
  bytes.writeUInt32LE(MAGIC_TELEMETRY, 0);
  bytes.writeUInt32LE(48000, 80);
  bytes.writeUInt32LE(240, 112);
  bytes.writeUInt32LE(240, 136);
  // The Maximizer, the Knob EQ and Dynamics.
  // eslint-disable-next-line no-bitwise -- the native active-stage bitmask
  bytes.writeUInt32LE((1 << 8) | (1 << 13) | (1 << 14), 148);
  expect(decodeTelemetry(bytes)?.processingLatency?.parts).toEqual([
    { stage: 'maximizer', frames: 240, active: true },
    { stage: 'knobEq', frames: 0, active: true },
    { stage: 'dynamics', frames: 0, active: true },
  ]);
  // CONTROL: with their bits clear they are off, and not in the list.
  // eslint-disable-next-line no-bitwise -- the native active-stage bitmask
  bytes.writeUInt32LE(1 << 8, 148);
  expect(decodeTelemetry(bytes)?.processingLatency?.parts).toEqual([
    { stage: 'maximizer', frames: 240, active: true },
  ]);
});
