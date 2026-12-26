/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song's wave: how loud it is along its length, as the player's host wrote
 * it (`SongWaveHeader` in native/dsp-host/src/song_wave.h).
 *
 * Main keeps the bytes as they came and only asks whether they are whole; the
 * window reads the columns out of them. Both ask here, so what is stored is
 * what can be drawn.
 */

/** 'FEQW', the first word of a wave. */
const MAGIC = 0x57514546;
/** Raised with the layout below or with what a column means, and every wave
 * kept from before is read again. */
const VERSION = 2;
const HEADER_BYTES = 64;
/** What is heard, and at most a lane for each of eight channels. */
const MOST_LANES = 9;
const MOST_COLUMNS = 2048;

/** The names a listener knows the speakers by, for WAVE's speaker bits. */
const SPEAKER_NAMES: Readonly<Record<number, string>> = {
  0x1: 'L',
  0x2: 'R',
  0x4: 'C',
  0x8: 'LFE',
  0x10: 'Lb',
  0x20: 'Rb',
  0x40: 'Lc',
  0x80: 'Rc',
  0x100: 'Cs',
  0x200: 'Ls',
  0x400: 'Rs',
};
/** A 5.1 file's two surrounds are its Ls and Rs wherever its header puts them;
 * only a file with four has a back pair to tell from the side one. */
const BACK_AS_SURROUND: Readonly<Record<number, string>> = {
  0x10: 'Ls',
  0x20: 'Rs',
};
const SIDE_PAIR: readonly number[] = [0x200, 0x400];

export interface ISongWaveLane {
  /** The channel's name; none for the first lane, which is what is heard. */
  name?: string;
  /** Each column's loudest sample and its RMS, 0 to 255 of full scale. */
  peaks: Uint8Array;
  rms: Uint8Array;
}

export interface ISongWave {
  columnMs: number;
  /** What the player plays of the file. */
  heard: ISongWaveLane;
  /** Each channel, for a file with more than the two the player plays. */
  channels: readonly ISongWaveLane[];
}

/** One bar of a drawing: shares of its height, 0 to 1. */
export interface ISongWaveBar {
  peak: number;
  rms: number;
}

const viewOf = (bytes: Uint8Array): DataView | undefined => {
  if (bytes.byteLength < HEADER_BYTES) {
    return undefined;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const columns = view.getUint32(8, true);
  const lanes = view.getUint32(12, true);
  const isWhole =
    view.getUint32(0, true) === MAGIC &&
    view.getUint32(4, true) === VERSION &&
    columns > 0 &&
    columns <= MOST_COLUMNS &&
    lanes > 0 &&
    lanes <= MOST_LANES &&
    // A column's length and the rate, which a duration is worked out from.
    view.getUint32(16, true) > 0 &&
    view.getUint32(20, true) > 0 &&
    bytes.byteLength === HEADER_BYTES + lanes * 2 * columns;
  return isWhole ? view : undefined;
};

/** Whether these bytes are a whole wave this build can draw. */
export const isSongWave = (bytes: Uint8Array): boolean =>
  viewOf(bytes) !== undefined;

export const parseSongWave = (bytes: Uint8Array): ISongWave | undefined => {
  const view = viewOf(bytes);
  if (view === undefined) {
    return undefined;
  }
  const columns = view.getUint32(8, true);
  const lanes = view.getUint32(12, true);
  const speakers = Array.from({ length: lanes - 1 }, (_unused, lane) =>
    view.getUint32(32 + lane * 4, true),
  );
  const hasSidePair = speakers.some((speaker) => SIDE_PAIR.includes(speaker));
  const laneAt = (lane: number, name?: string): ISongWaveLane => {
    const at = HEADER_BYTES + lane * 2 * columns;
    return {
      name,
      peaks: bytes.subarray(at, at + columns),
      rms: bytes.subarray(at + columns, at + 2 * columns),
    };
  };
  return {
    columnMs: (view.getUint32(16, true) / view.getUint32(20, true)) * 1000,
    heard: laneAt(0),
    channels: speakers.map((speaker, index) =>
      laneAt(
        index + 1,
        (hasSidePair ? undefined : BACK_AS_SURROUND[speaker]) ??
          SPEAKER_NAMES[speaker],
      ),
    ),
  };
};

/** The loudest sample of these lanes, 0 to 255. */
export const loudestOf = (lanes: readonly ISongWaveLane[]): number =>
  lanes.reduce(
    (most, lane) =>
      lane.peaks.reduce((loudest, peak) => Math.max(loudest, peak), most),
    0,
  );

/**
 * A lane as `count` bars over `durationMs`: each the loudest sample of its
 * stretch and the RMS of it, against `loudest`.
 *
 * Laid out by time and not by column. The length on the bar is the player's,
 * and a file whose tags or header lie about theirs is not rare: a wave
 * stretched to fill it would put every passage in the wrong place.
 */
export const songWaveBars = (
  wave: Pick<ISongWave, 'columnMs'>,
  lane: ISongWaveLane,
  count: number,
  durationMs: number,
  loudest: number,
): ISongWaveBar[] => {
  const perBar = durationMs / wave.columnMs / count;
  const scale = 1 / Math.max(1, loudest);
  return Array.from({ length: count }, (_unused, bar) => {
    const from = Math.floor(bar * perBar);
    const to = Math.min(
      lane.peaks.length,
      Math.max(from + 1, Math.floor((bar + 1) * perBar)),
    );
    let peak = 0;
    let power = 0;
    for (let column = from; column < to; column += 1) {
      peak = Math.max(peak, lane.peaks[column]);
      power += lane.rms[column] ** 2;
    }
    return {
      peak: peak * scale,
      rms: to > from ? Math.sqrt(power / (to - from)) * scale : 0,
    };
  });
};
