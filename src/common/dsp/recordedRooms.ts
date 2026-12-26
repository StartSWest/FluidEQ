/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The rooms of the Room library: real ones, recorded by others and shipped
 * with the app (`assets/room/recorded/`, built by
 * `build-recorded-rooms.ts`).
 *
 * Every one allows it. A room is only added here after reading its licence at
 * its author's own page: many good collections forbid commercial use, ASH
 * among them, and a listener who has one opens it from their own disk. The
 * names, places and people are proper names, and no language translates them.
 */

import type { TRoomSpeaker } from './roomRecording';

export interface ILibraryRoom {
  id: string;
  /** Its recording's own (`roomRecording.ts`), and its file's name. */
  key: number;
  name: string;
  place: string;
  /** Degrees from ahead, to the right, as the Room's picture counts them. */
  speakers: Readonly<Partial<Record<TRoomSpeaker, number>>>;
  /** Seconds its sound takes to fall 60 dB, measured from the recording. */
  decayS: number;
  /** The head that listened. */
  head: string;
  credit: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

const CC_BY = {
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
} as const;

const WDR = {
  ...CC_BY,
  place: 'WDR, Cologne',
  head: 'Neumann KU100',
  credit: 'P. Stade, B. Bernschütz, M. Rühl (TH Köln)',
  sourceUrl: 'https://zenodo.org/records/3930833',
} as const;

const RING = { FL: -30, FR: 30, C: 0, SL: -90, SR: 90, RL: -135, RR: 135 };

export const LIBRARY_ROOMS: readonly ILibraryRoom[] = [
  {
    id: 'bbc-listening-room',
    key: 643981682,
    name: 'BBC Listening Room',
    place: 'BBC R&D, Salford',
    speakers: RING,
    decayS: 0.17,
    head: 'Neumann KU100',
    credit: 'Chris Pike (BBC R&D)',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://github.com/bbc/bbcrd-brirs',
  },
  {
    ...WDR,
    id: 'wdr-control-room-1',
    key: 361899759,
    name: 'Control Room 1',
    speakers: { FL: -36, FR: 36 },
    decayS: 0.22,
  },
  {
    ...WDR,
    id: 'wdr-control-room-7',
    key: 963384156,
    name: 'Control Room 7',
    speakers: { FL: -28, FR: 28 },
    decayS: 0.28,
  },
  {
    id: 'york-audio-lab',
    key: 124309763,
    name: 'York Audio Lab',
    place: 'University of York',
    speakers: { ...RING, FL: -45, FR: 45 },
    decayS: 0.08,
    head: 'Neumann KU100',
    credit: 'C. Armstrong, L. Thresh, G. Kearney (University of York)',
    licence: 'Apache 2.0',
    licenceUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
    sourceUrl: 'https://zenodo.org/records/10886409',
  },
];

export const libraryRoomOf = (key: number): ILibraryRoom | undefined =>
  LIBRARY_ROOMS.find((room) => room.key === key);
