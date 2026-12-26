/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which speaker and which ear each channel of somebody's room is.
 *
 * Nobody writes it in the file. HeSuVi has an order of its own for fourteen
 * channels, Impulcifer writes the same fourteen in another, a true-stereo file
 * has four, and a folder has one two-channel file a speaker with the angle in
 * its name, where -30 is the left speaker for one author and the right one for
 * another. The recording itself settles most of it: a speaker on the left is
 * louder in the left ear. So a name only says how far round a speaker stands,
 * and the ears say on which side.
 */

import {
  IRoomRecording,
  ROOM_SPEAKER_NAMES,
  TEarPair,
  TRoomSpeaker,
} from '../../common/dsp/roomRecording';
import type { IWavChannels } from './wavChannels';

export interface IRoomFile {
  name: string;
  wav: IWavChannels;
}

export type TRoomLayoutRefusal =
  /** One channel, or an odd number: a speaker needs two ears. */
  | 'one-ear'
  /** A count of channels no format of rooms has. */
  | 'unknown-channels'
  /** Files at different rates or that cannot be told apart. */
  | 'mixed-files'
  /** Speakers, but not the pair in front. */
  | 'no-front-pair';

export interface IRoomLayout extends IRoomRecording {
  /** The file each speaker came from, to show what was understood. */
  sources: ReadonlyMap<TRoomSpeaker, string>;
  /** Speakers made from their opposite, with the ears exchanged. */
  mirrored: readonly TRoomSpeaker[];
}

type TPath = `${TRoomSpeaker}-${'left' | 'right'}`;

/** HeSuVi's own order, as Impulcifer writes it for HeSuVi. */
const HESUVI: readonly TPath[] = [
  'FL-left',
  'FL-right',
  'SL-left',
  'SL-right',
  'RL-left',
  'RL-right',
  'C-left',
  'FR-right',
  'FR-left',
  'SR-right',
  'SR-left',
  'RR-right',
  'RR-left',
  'C-right',
];

const inPairs = (...speakers: TRoomSpeaker[]): readonly TPath[] =>
  speakers.flatMap((speaker): TPath[] => [
    `${speaker}-left`,
    `${speaker}-right`,
  ]);

/** What Impulcifer's `hrir.wav` holds, and the four of a true-stereo file. */
const ORDERS: Readonly<Record<number, readonly (readonly TPath[])[]>> = {
  4: [inPairs('FL', 'FR')],
  10: [inPairs('FL', 'FR', 'C', 'RL', 'RR')],
  14: [HESUVI, inPairs('FL', 'FR', 'C', 'RL', 'RR', 'SL', 'SR')],
};

const energy = (samples: Float32Array): number =>
  samples.reduce((sum, sample) => sum + sample * sample, 0);

/** Above 0 the left ear hears it louder; in decibels. */
const leaning = ([left, right]: TEarPair): number =>
  10 * Math.log10((energy(left) + 1e-20) / (energy(right) + 1e-20));

const sideOf = (speaker: TRoomSpeaker): number => {
  if (speaker === 'C') {
    return 0;
  }
  return speaker.endsWith('L') ? 1 : -1;
};

/** How well the ears agree with an order: each speaker loud on its own side. */
const earsAgree = (speakers: ReadonlyMap<TRoomSpeaker, TEarPair>): number =>
  [...speakers].reduce((sum, [speaker, ears]) => {
    const side = sideOf(speaker);
    const lean = leaning(ears);
    return sum + (side === 0 ? -Math.abs(lean) : side * lean);
  }, 0);

const inOrder = (
  channels: readonly Float32Array[],
  order: readonly TPath[],
): Map<TRoomSpeaker, TEarPair> => {
  const speakers = new Map<TRoomSpeaker, TEarPair>();
  ROOM_SPEAKER_NAMES.forEach((speaker) => {
    const left = order.indexOf(`${speaker}-left`);
    const right = order.indexOf(`${speaker}-right`);
    if (left >= 0 && right >= 0) {
      speakers.set(speaker, [channels[left], channels[right]]);
    }
  });
  return speakers;
};

const fromOneFile = (file: IRoomFile): IRoomLayout | TRoomLayoutRefusal => {
  const { channels, sampleRate } = file.wav;
  // Sixteen is the same as fourteen with a subwoofer's two after the centre.
  const heard =
    channels.length === 16
      ? channels.filter((_, index) => index !== 6 && index !== 7)
      : channels;
  const orders = ORDERS[heard.length];
  if (orders === undefined) {
    return heard.length % 2 === 1 ? 'one-ear' : 'unknown-channels';
  }
  const speakers = orders
    .map((order) => inOrder(heard, order))
    .reduce((best, next) => (earsAgree(next) > earsAgree(best) ? next : best));
  return {
    sampleRate,
    speakers,
    sources: new Map([...speakers.keys()].map((one) => [one, file.name])),
    mirrored: [],
  };
};

/** How far round from straight ahead a name says its speaker stands, 0-180. */
const angleInName = (name: string): number | undefined => {
  const bare = name.replace(/\.[^.]+$/, '');
  // `_A-30`, `_M+030`, `azi_330`, `30deg`: the last one is the azimuth.
  const all = [
    ...bare.matchAll(
      /(?:^|[_\s-])(?:A|M|az|azi|azimuth)[_\s]?([+-]?\d{1,3})(?!\d)|([+-]?\d{1,3})\s?(?:deg|°)/gi,
    ),
  ];
  const found = all[all.length - 1];
  if (all.length === 0) {
    return undefined;
  }
  const turned = Math.abs(Number(found[1] ?? found[2])) % 360;
  return turned > 180 ? 360 - turned : turned;
};

type TPlace = 'front' | 'centre' | 'side' | 'rear';

const MADE_FOR: Readonly<Record<TPlace, number>> = {
  centre: 0,
  front: 30,
  side: 90,
  rear: 135,
};

/** Degrees from straight ahead, either way round, to a place in the Room. */
export const placeOfAngle = (angle: number): TPlace => {
  if (angle < 15) {
    return 'centre';
  }
  if (angle < 70) {
    return 'front';
  }
  return angle <= 115 ? 'side' : 'rear';
};

/** How far a speaker stands from where music and films are made for it. */
export const strayFromPlace = (degrees: number): number => {
  const angle = Math.abs(degrees);
  return Math.abs(angle - MADE_FOR[placeOfAngle(angle)]);
};

const placeInName = (name: string): TPlace | undefined => {
  const angle = angleInName(name);
  if (angle !== undefined) {
    return placeOfAngle(angle);
  }
  const words = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .split(/[^a-z]+/);
  const has = (...any: string[]) => any.some((word) => words.includes(word));
  if (has('fc', 'c', 'center', 'centre')) {
    return 'centre';
  }
  if (has('bl', 'br', 'rl', 'rr', 'rear', 'back')) {
    return 'rear';
  }
  if (has('sl', 'sr', 'ls', 'rs', 'side', 'surround')) {
    return 'side';
  }
  return has('fl', 'fr', 'l', 'r', 'left', 'right', 'front')
    ? 'front'
    : undefined;
};

export const speakerAt = (place: TPlace, onLeft: boolean): TRoomSpeaker => {
  if (place === 'centre') {
    return 'C';
  }
  if (place === 'front') {
    return onLeft ? 'FL' : 'FR';
  }
  if (place === 'side') {
    return onLeft ? 'SL' : 'SR';
  }
  return onLeft ? 'RL' : 'RR';
};

const OPPOSITE: Partial<Record<TRoomSpeaker, TRoomSpeaker>> = {
  FL: 'FR',
  FR: 'FL',
  SL: 'SR',
  SR: 'SL',
  RL: 'RR',
  RR: 'RL',
};

const fromManyFiles = (
  files: readonly IRoomFile[],
): IRoomLayout | TRoomLayoutRefusal => {
  if (files.some(({ wav }) => wav.channels.length !== 2)) {
    return files.some(({ wav }) => wav.channels.length === 1)
      ? 'one-ear'
      : 'mixed-files';
  }
  const { sampleRate } = files[0].wav;
  const speakers = new Map<TRoomSpeaker, TEarPair>();
  const sources = new Map<TRoomSpeaker, string>();
  // A folder may hold every ten degrees: the speaker nearest to where music
  // and films are made for is the one that plays each place.
  const strayOf = ({ name }: IRoomFile): number => {
    const angle = angleInName(name);
    return angle === undefined ? 0 : strayFromPlace(angle);
  };
  const byFit = [...files].sort((a, b) => strayOf(a) - strayOf(b));
  byFit.forEach(({ name, wav }) => {
    const ears: TEarPair = [wav.channels[0], wav.channels[1]];
    const place =
      placeInName(name) ?? (files.length <= 2 ? 'front' : undefined);
    if (place === undefined) {
      return;
    }
    const speaker = speakerAt(place, leaning(ears) > 0);
    if (!speakers.has(speaker)) {
      speakers.set(speaker, ears);
      sources.set(speaker, name);
    }
  });
  if (files.some(({ wav }) => wav.sampleRate !== sampleRate)) {
    return 'mixed-files';
  }
  const mirrored: TRoomSpeaker[] = [];
  [...speakers].forEach(([speaker, [left, right]]) => {
    const other = OPPOSITE[speaker];
    if (other !== undefined && !speakers.has(other)) {
      speakers.set(other, [right, left]);
      sources.set(other, sources.get(speaker) ?? '');
      mirrored.push(other);
    }
  });
  return speakers.has('FL')
    ? { sampleRate, speakers, sources, mirrored }
    : 'no-front-pair';
};

/** Every path as long as the longest, which is how the app keeps a room. */
export const evened = (layout: IRoomLayout): IRoomLayout => {
  const pairs = [...layout.speakers];
  const taps = Math.max(
    ...pairs.flatMap(([, ears]) => ears.map((ear) => ear.length)),
  );
  const long = (ear: Float32Array): Float32Array => {
    if (ear.length === taps) {
      return ear;
    }
    const out = new Float32Array(taps);
    out.set(ear);
    return out;
  };
  return {
    ...layout,
    speakers: new Map(
      pairs.map(([speaker, [left, right]]) => [
        speaker,
        [long(left), long(right)],
      ]),
    ),
  };
};

export const readRoomLayout = (
  files: readonly IRoomFile[],
): IRoomLayout | TRoomLayoutRefusal => {
  if (files.length === 0) {
    return 'no-front-pair';
  }
  const layout =
    files.length === 1 && files[0].wav.channels.length !== 2
      ? fromOneFile(files[0])
      : fromManyFiles(files);
  return typeof layout === 'string' ? layout : evened(layout);
};
