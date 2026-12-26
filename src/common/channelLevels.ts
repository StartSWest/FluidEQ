/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The channels of 5.1 and 7.1 sound, each measured where it is still apart
 * from the others, for the meter under the outputs. Stereo has none of this:
 * its meter reads the two channels it always has.
 */

/** Asked with an output's id for its channels, and with null to let them go. */
export const ENGINE_CHANNELS_CHANNEL = 'engine-channels';
/** Hands main a port the levels are told by, with an output's id, or null for a song's. */
export const CHANNEL_LINE_CHANNEL = 'channel-line';

export interface IChannelLevel {
  /** As the Room names its speakers: FL, FR, C, LFE, SL, SR, RL, RR. */
  name: string;
  /** Its highest sample and its RMS, 1 being full scale. */
  peak: number;
  rms: number;
}

/** The channels of the song the Library's player holds. */
export interface ISongChannels {
  /** None for a song with only the two every other reading is of. */
  levels: IChannelLevel[];
  /** False once it has stopped: what sounds then is something else. */
  isPlaying: boolean;
}

/** WAVE's speaker bits, in the order a listener reads them: front to back. */
const SPEAKERS: readonly (readonly [bit: number, name: string])[] = [
  [0x1, 'FL'],
  [0x40, 'FLC'],
  [0x4, 'C'],
  [0x80, 'FRC'],
  [0x2, 'FR'],
  [0x8, 'LFE'],
  [0x200, 'SL'],
  [0x400, 'SR'],
  [0x10, 'RL'],
  [0x100, 'RC'],
  [0x20, 'RR'],
];
const ORDER = new Map(SPEAKERS.map(([bit], index) => [bit, index]));
const NAMES = new Map(SPEAKERS);

/** 5.1's two surrounds stand at the sides, whichever of its pairs a file or an
 * output names them by; only with four are two of them the rear ones. */
const REAR_AS_SIDE = new Map([
  [0x10, 'SL'],
  [0x20, 'SR'],
]);
const SIDE_PAIR: readonly number[] = [0x200, 0x400];

/**
 * Each level under its speaker's name, front to back; none where a speaker is
 * not one of these or is there twice. A channel is measured and named, or it
 * is not shown.
 */
export const nameChannels = (
  speakers: readonly number[],
  levels: readonly Omit<IChannelLevel, 'name'>[],
): IChannelLevel[] => {
  if (
    speakers.length !== levels.length ||
    new Set(speakers).size !== speakers.length ||
    speakers.some((speaker) => !ORDER.has(speaker))
  ) {
    return [];
  }
  const hasSidePair = speakers.some((speaker) => SIDE_PAIR.includes(speaker));
  return speakers
    .map((speaker, channel) => ({
      at: ORDER.get(speaker) ?? 0,
      level: {
        name:
          (hasSidePair ? undefined : REAR_AS_SIDE.get(speaker)) ??
          NAMES.get(speaker) ??
          '',
        ...levels[channel],
      },
    }))
    .sort((one, other) => one.at - other.at)
    .map(({ level }) => level);
};
