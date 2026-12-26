/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { nameChannels, type IChannelLevel } from '../common/channelLevels';

/** "FEQL", as `channel_packet` writes it (native/system-apo/src/channel_meter.h). */
const MAGIC = 0x4c514546;
const MOST_CHANNELS = 8;
export const ENGINE_CHANNELS_BYTES = 76;
const PEAKS_AT = 12;
const RMS_AT = PEAKS_AT + MOST_CHANNELS * 4;

/** Windows' own order for a stream that carries no mask: 5.1's and 7.1's. */
const MASK_OF_COUNT: Readonly<Record<number, number>> = { 6: 0x3f, 8: 0x63f };

/** The speakers a mask names, its lowest bit being the first channel. */
const speakersOf = (mask: number): number[] =>
  Array.from({ length: 32 }, (_unused, bit) => 2 ** bit).filter(
    (speaker) => Math.floor(mask / speaker) % 2 === 1,
  );

/**
 * One answer of the engine's: each channel of the output under its speaker.
 * None where the stream does not say which they are; nothing at all for bytes
 * that are not an answer.
 */
export const decodeEngineChannels = (
  packet: Buffer,
): IChannelLevel[] | undefined => {
  if (
    packet.length !== ENGINE_CHANNELS_BYTES ||
    packet.readUInt32LE(0) !== MAGIC
  ) {
    return undefined;
  }
  const channels = packet.readUInt32LE(4);
  if (channels > MOST_CHANNELS) {
    return undefined;
  }
  const levels = Array.from({ length: channels }, (_unused, channel) => ({
    peak: packet.readFloatLE(PEAKS_AT + channel * 4),
    rms: packet.readFloatLE(RMS_AT + channel * 4),
  }));
  if (levels.some(({ peak, rms }) => !(peak >= 0) || !(rms >= 0))) {
    return undefined;
  }
  const mask = packet.readUInt32LE(8) || (MASK_OF_COUNT[channels] ?? 0);
  return nameChannels(speakersOf(mask), levels);
};

/**
 * The same as it comes off the engine's connection, its size before it. A size
 * of 0 is an engine that has heard nothing new; no other but one answer's.
 */
export const readChannelsAnswer = (
  buffered: Buffer,
): { levels?: IChannelLevel[] } | 'partial' | 'broken' => {
  const size = buffered.readUInt32LE(0);
  if (size === 0) {
    return {};
  }
  if (size !== ENGINE_CHANNELS_BYTES) {
    return 'broken';
  }
  if (buffered.length < size + 4) {
    return 'partial';
  }
  const levels = decodeEngineChannels(buffered.subarray(4, size + 4));
  return levels ? { levels } : 'broken';
};
