/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MutableRefObject } from 'react';
import type { IMicLevel } from '../../mic/useMicLevels';
import type { TDeviceReader } from '../deviceDesk';
import { createEase, createElapsed, createFigure, createRoll } from './easing';
import { createPlaces, HZ, SILENT_DB } from './spectrumPlaces';

/**
 * The Mic's Noise cancelling for a device: what `MicNoiseLive` draws, the
 * voice and the room before the cleaner and after it, at thirty-six places
 * even in octaves, and one thing the page has nowhere: the voice's band over
 * the last seconds, before and after, for the devices that let it run by.
 */

/** The last seconds: this many tenths of one. */
const COLUMNS = 48;
const COLUMN_MS = 100;
/** The page's own band for "the voice" (`micRoomFloor`). */
const VOICE_LOW_HZ = 150;
const VOICE_HIGH_HZ = 6000;
/** Quieter than music's: a clean room under a voice lies near -100. */
const FAINTEST_DB = -110;
const ROOM_S = 0.35;

const VOICE_PLACES = HZ.flatMap((hz, at) =>
  hz >= VOICE_LOW_HZ && hz <= VOICE_HIGH_HZ ? [at] : [],
);

/** The mean power across the voice's band, as dB. */
const voiceLevel = (level: Float32Array): number =>
  10 *
  Math.log10(
    VOICE_PLACES.reduce((sum, at) => sum + 10 ** (level[at] / 10), 0) /
      VOICE_PLACES.length,
  );

/** One side of the cleaner: its spectrum now, and its voice's last seconds. */
const createSide = (stage: 'cleanerIn' | 'denoise') => {
  const places = createPlaces(stage, FAINTEST_DB);
  const roll = createRoll(COLUMNS, COLUMN_MS, 1, SILENT_DB);
  let sum = 0;
  let counted = 0;
  return {
    clear: () => {
      places.clear();
      roll.clear();
    },
    read: (now: number, elapsed: number, isHeard: boolean) => {
      const { isNew, step } = roll.advance(now);
      if (isNew) {
        sum = 0;
        counted = 0;
      }
      if (isHeard && places.read(now, elapsed)) {
        sum += voiceLevel(places.level);
        counted += 1;
        roll.kept[roll.newest] = sum / counted;
      }
      return { level: places.level.slice(), past: roll.kept.slice(), step };
    },
  };
};

const startMicCleanerReader = (
  latest: MutableRefObject<IMicLevel | undefined>,
  /** The engine answering on this mic, with the cleaner on. */
  readIsLive: () => boolean,
): TDeviceReader => {
  const heard = createSide('cleanerIn');
  const left = createSide('denoise');
  const roomBefore = createEase(ROOM_S);
  const roomAfter = createEase(ROOM_S);
  const before = createFigure('mean');
  const after = createFigure('mean');
  const taken = createFigure('mean');
  const over = createFigure('mean');
  const elapsedAt = createElapsed();
  return (now, isPlaying) => {
    const isHeard = isPlaying && readIsLive();
    const room = isHeard ? latest.current?.room : undefined;
    if (!isHeard) {
      [heard, left].forEach((side) => side.clear());
    }
    if (!room) {
      [roomBefore, roomAfter, before, after, taken, over].forEach((each) =>
        each.reset(),
      );
    }
    const elapsed = elapsedAt(now);
    const input = heard.read(now, elapsed, isHeard);
    const output = left.read(now, elapsed, isHeard);
    return {
      before: input.level,
      after: output.level,
      heard: input.past,
      left: output.past,
      pastStep: output.step,
      roomBefore: room ? roomBefore.step(room.beforeDb, elapsed) : NaN,
      roomAfter: room ? roomAfter.step(room.afterDb, elapsed) : NaN,
      'said.before': before.say(now, room?.beforeDb ?? NaN),
      'said.after': after.say(now, room?.afterDb ?? NaN),
      'said.taken': taken.say(now, room ? room.afterDb - room.beforeDb : NaN),
      'said.over': over.say(
        now,
        room ? Math.max(0, room.voiceDb - room.afterDb) : NaN,
      ),
    };
  };
};

export default startMicCleanerReader;
