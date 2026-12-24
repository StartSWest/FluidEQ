/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song with more than two channels, as the player plays it.
 *
 * The player's host folds such a file into two (ITU-R BS.775, scaled so that it
 * cannot clip: native/dsp-host/src/decoders/source_layout.h), and a song is
 * levelled by what was measured of it. Measured on its front pair alone, a 5.1
 * song was judged some 7 dB louder than it plays, and turned down for it.
 *
 * The decoder here says how many channels there are and not which, so the
 * layout is the usual one for the count, in the order it delivers them. The
 * host reads the file's own header, and the few files that mean something else
 * by the same count are measured a little off, never louder than they are.
 */
const PART = Math.SQRT1_2;

type TSide = readonly number[];

/** What each channel gives the left and the right, by how many there are. */
const LAYOUTS: Readonly<Record<number, readonly [TSide, TSide]>> = {
  // L R C
  3: [
    [1, 0, PART],
    [0, 1, PART],
  ],
  // L R Ls Rs
  4: [
    [1, 0, PART, 0],
    [0, 1, 0, PART],
  ],
  // L R C Ls Rs
  5: [
    [1, 0, PART, PART, 0],
    [0, 1, PART, 0, PART],
  ],
  // L R C LFE Ls Rs
  6: [
    [1, 0, PART, 0, PART, 0],
    [0, 1, PART, 0, 0, PART],
  ],
  // L R C LFE Cs Ls Rs
  7: [
    [1, 0, PART, 0, 0.5, PART, 0],
    [0, 1, PART, 0, 0.5, 0, PART],
  ],
  // L R C LFE Lb Rb Ls Rs
  8: [
    [1, 0, PART, 0, PART, 0, PART, 0],
    [0, 1, PART, 0, 0, PART, 0, PART],
  ],
};

export interface IPlayedStretch {
  channels: readonly Float32Array[];
  from: number;
  to: number;
}

/**
 * A reader of `source` in stretches of at most `most` frames, as played.
 *
 * One and two channels are read where they are. More are folded a stretch at a
 * time into the same two arrays: a whole song folded at once would be as much
 * memory again as the decoded song, for a pass that reads it once.
 */
const createPlayedReader = (
  source: Pick<AudioBuffer, 'numberOfChannels' | 'getChannelData'>,
  most: number,
): {
  channelCount: number;
  read: (from: number, to: number) => IPlayedStretch;
} => {
  const layout = LAYOUTS[source.numberOfChannels];
  const channels = Array.from(
    {
      length: layout
        ? source.numberOfChannels
        : Math.min(2, source.numberOfChannels),
    },
    (_unused, channel) => source.getChannelData(channel),
  );
  if (!layout) {
    return {
      channelCount: channels.length,
      read: (from, to) => ({ channels, from, to }),
    };
  }
  const scale =
    1 /
    Math.max(...layout.map((side) => side.reduce((sum, part) => sum + part)));
  const folded = [new Float32Array(most), new Float32Array(most)];
  return {
    channelCount: 2,
    read: (from, to) => {
      folded.forEach((side, index) => {
        side.fill(0, 0, to - from);
        layout[index].forEach((part, channel) => {
          if (part === 0) {
            return;
          }
          const samples = channels[channel];
          for (let frame = from; frame < to; frame += 1) {
            side[frame - from] += samples[frame] * part * scale;
          }
        });
      });
      return { channels: folded, from: 0, to: to - from };
    },
  };
};

export default createPlayedReader;
