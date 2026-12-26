/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** A wave as the player's host writes it, for the tests of what reads one. */

export interface IWaveBytes {
  /** Each lane's columns, as `[peak, rms]` in 0 to 255. */
  lanes: readonly (readonly (readonly [number, number])[])[];
  speakers?: readonly number[];
  columnFrames?: number;
  sampleRate?: number;
  version?: number;
}

const waveBytes = ({
  lanes,
  speakers = [],
  columnFrames = 480,
  sampleRate = 48_000,
  version = 2,
}: IWaveBytes): Uint8Array => {
  const columns = lanes[0].length;
  const bytes = new Uint8Array(64 + lanes.length * 2 * columns);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x57514546, true);
  view.setUint32(4, version, true);
  view.setUint32(8, columns, true);
  view.setUint32(12, lanes.length, true);
  view.setUint32(16, columnFrames, true);
  view.setUint32(20, sampleRate, true);
  view.setBigUint64(24, BigInt(columns * columnFrames), true);
  speakers.forEach((speaker, index) =>
    view.setUint32(32 + index * 4, speaker, true),
  );
  lanes.forEach((lane, index) => {
    const at = 64 + index * 2 * columns;
    lane.forEach(([peak, rms], column) => {
      bytes[at + column] = peak;
      bytes[at + columns + column] = rms;
    });
  });
  return bytes;
};

export default waveBytes;
