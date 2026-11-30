/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { foldedCents, IN_TUNE_CENTS } from './scoring';

/**
 * How late the singer's voice reaches the pitch strip and the score, and the
 * song time a pitch read now was really sung at (Ivan, 2026-11-29: "it is
 * marking wrong pitch when reaching the note ... interpolate the lag back to
 * the note").
 *
 * THE CAUSE: the pitch read in a frame describes sound that left the singer a
 * good 150 ms earlier, and the strip and the score both compared it with the
 * note under the playhead in that same frame — so a singer who changed note
 * on the beat was drawn and judged on the old note for the first 150 ms of
 * every new one, and the old note's last 150 ms on the new pitch.
 *
 * The delay cannot be taken out of the sound, so the reading is moved back
 * instead: every pitch is stamped with the song time the singer heard when
 * they made it, which is the playhead as it was `lag` ms ago, and drawn and
 * scored there. The song's own output delay is already off the playhead (the
 * media element reports what is heard; `karaokeHostClock.ts` takes the
 * device's buffer and the rack's look-ahead off the native deck), so the lag
 * here is the capture side alone:
 *
 * - the detector's own: the middle of its analysis window, the running
 *   median's (N-1)/2 estimates, and half the interval between estimates,
 *   which is how old the one being read is on average;
 * - the microphone's path into the window: what the browser reports for the
 *   track, then what is LEARNED from the singing itself, per device — the
 *   shift that puts the most of what was sung in tune with the melody.
 */

export interface IKaraokeDetectorTiming {
  /** The analysis window, in ms. */
  windowMs: number;
  /** Between two estimates, in ms. */
  intervalMs: number;
  /** Estimates the running median spans. */
  medianCount: number;
}

/** How old the sound behind the estimate being read is, on average. */
export const karaokeDetectorDelayMs = ({
  windowMs,
  intervalMs,
  medianCount,
}: IKaraokeDetectorTiming): number => {
  const delay =
    windowMs / 2 +
    (Math.max(1, medianCount) - 1) * 0.5 * intervalMs +
    intervalMs / 2;
  return Number.isFinite(delay) && delay > 0 ? delay : 0;
};

/**
 * The most the microphone's path may add on top of the detector. A Bluetooth
 * headset's hands-free microphone is the slowest a singer will use, and none
 * measured anywhere reaches this; past it the fit is reading a singer who is
 * simply late, which is theirs to be told.
 */
export const KARAOKE_INPUT_LAG_MAX_MS = 400;
/** The fit's resolution: a tenth of the shortest note worth judging. */
export const KARAOKE_LAG_STEP_MS = 10;
/** Voiced time inside notes the fit needs before it says anything. */
const FIT_EVIDENCE_MS = 1_500;
/** Of which at least this share in tune at the best shift: a singer on the song. */
const FIT_IN_TUNE_SHARE = 0.5;
/**
 * What moving the shift has to change, in in-tune ms, between the best and
 * the worst. One held note fits every shift equally; only note changes say
 * where the singer is, and a few of them have to have been sung.
 */
const FIT_CONTRAST_MS = 150;
/** Shifts this close to the best count as the best: their middle is taken. */
const FIT_PLATEAU_MS = 20;
/** How much of a new fit is taken over the device's remembered lag. */
const LEARN_RATE = 0.35;

/**
 * What the singer was heard singing over `[fromMs, toMs)` of the playhead —
 * the playhead as it read when the pitch was read, not yet moved back.
 */
export interface IKaraokeHeardSpan {
  fromMs: number;
  toMs: number;
  midi: number | undefined;
}

export interface IKaraokeLagNote {
  startMs: number;
  endMs: number;
  targetMidi: number;
}

interface ILagFit {
  lagMs: number;
  inTuneMs: number;
  voicedMs: number;
}

/**
 * In-tune and voiced ms inside the notes, had every span been sung `lagMs`
 * before it was heard. `spans` in song order, `notes` by their start.
 */
const fitAt = (
  spans: readonly IKaraokeHeardSpan[],
  notes: readonly IKaraokeLagNote[],
  lagMs: number,
): ILagFit => {
  let inTuneMs = 0;
  let voicedMs = 0;
  let cursor = 0;
  spans.forEach(({ fromMs, toMs, midi }) => {
    if (midi === undefined || !Number.isFinite(midi)) {
      return;
    }
    const from = fromMs - lagMs;
    const to = toMs - lagMs;
    // Every note passed here ended before an earlier span began, and the
    // spans only move forward.
    while (cursor < notes.length && notes[cursor].endMs <= from) {
      cursor += 1;
    }
    for (
      let index = cursor;
      index < notes.length && notes[index].startMs < to;
      index += 1
    ) {
      const note = notes[index];
      const overlap = Math.min(to, note.endMs) - Math.max(from, note.startMs);
      if (overlap > 0) {
        voicedMs += overlap;
        if (
          Math.abs(foldedCents(midi, note.targetMidi).cents) <= IN_TUNE_CENTS
        ) {
          inTuneMs += overlap;
        }
      }
    }
  });
  return { lagMs, inTuneMs, voicedMs };
};

/**
 * The lag, between `minLagMs` and `maxLagMs`, that puts the most of what was
 * heard in tune with the notes; undefined when the singing does not say.
 *
 * It says only when there was enough singing inside notes, mostly in tune at
 * the best shift, with note changes that make one shift clearly better than
 * another. Among shifts as good as the best, the middle of the run around
 * the best is the answer: a note change sung a little smoothly is in tune
 * over a few neighbouring shifts, and its centre is where it was.
 */
export const fitKaraokeSingerLag = (
  spans: readonly IKaraokeHeardSpan[],
  notes: readonly IKaraokeLagNote[],
  minLagMs: number,
  maxLagMs: number,
): number | undefined => {
  if (!spans.length || !notes.length || !(maxLagMs >= minLagMs)) {
    return undefined;
  }
  const fits: ILagFit[] = [];
  for (let lag = minLagMs; lag <= maxLagMs + 1e-6; lag += KARAOKE_LAG_STEP_MS) {
    fits.push(fitAt(spans, notes, lag));
  }
  let bestIndex = 0;
  let worst = Number.POSITIVE_INFINITY;
  fits.forEach((fit, index) => {
    if (fit.inTuneMs > fits[bestIndex].inTuneMs) {
      bestIndex = index;
    }
    worst = Math.min(worst, fit.inTuneMs);
  });
  const best = fits[bestIndex];
  if (
    best.voicedMs < FIT_EVIDENCE_MS ||
    best.inTuneMs < best.voicedMs * FIT_IN_TUNE_SHARE ||
    best.inTuneMs - worst < FIT_CONTRAST_MS
  ) {
    return undefined;
  }
  const isBest = (fit: ILagFit) =>
    fit.inTuneMs >= best.inTuneMs - FIT_PLATEAU_MS;
  let first = bestIndex;
  while (first > 0 && isBest(fits[first - 1])) {
    first -= 1;
  }
  let last = bestIndex;
  while (last < fits.length - 1 && isBest(fits[last + 1])) {
    last += 1;
  }
  return (fits[first].lagMs + fits[last].lagMs) / 2;
};

/**
 * The microphone's own lag after a fit: the fitted whole less the detector's
 * share, held to the path's range, and only part of the way from what the
 * device had — one song's few seconds never replace everything learned
 * before. With nothing learned yet, the fit is taken as it is.
 */
export const learnKaraokeInputLag = (
  previousInputMs: number | undefined,
  fittedLagMs: number,
  detectorMs: number,
): number => {
  const fitted = Math.min(
    KARAOKE_INPUT_LAG_MAX_MS,
    Math.max(0, fittedLagMs - detectorMs),
  );
  if (previousInputMs === undefined || !Number.isFinite(previousInputMs)) {
    return fitted;
  }
  return previousInputMs + (fitted - previousInputMs) * LEARN_RATE;
};

/**
 * Where the song was at a past moment, from the playhead as it was read
 * frame by frame: the song time a singer heard when they made the sound that
 * is only being read now.
 *
 * Between two readings it moves at the pace the song did; across a seek, a
 * rewind or a pause it holds the earlier reading, so a jump lands exactly
 * `lag` after it happened — when the first sound sung to the new place
 * arrives — and never sweeps through the song in between.
 */
export interface IKaraokeSongTimeline {
  push: (wallMs: number, songMs: number) => void;
  /** Undefined before the first reading it still holds. */
  at: (wallMs: number) => number | undefined;
}

/** Readings kept: more than the most the lag can be. */
const TIMELINE_KEEP_MS = 2_000;
/**
 * How much faster than the wall clock the song may move between two readings
 * and still be playing rather than jumping. A clock read forward from
 * telemetry corrects itself by a frame's worth now and then.
 */
const TIMELINE_STEADY_RATE = 2;
const TIMELINE_STEADY_SLACK_MS = 40;

export const createKaraokeSongTimeline = (): IKaraokeSongTimeline => {
  const readings: { wallMs: number; songMs: number }[] = [];
  return {
    push: (wallMs, songMs) => {
      if (!Number.isFinite(wallMs) || !Number.isFinite(songMs)) {
        return;
      }
      const newest = readings[readings.length - 1];
      if (newest && wallMs < newest.wallMs) {
        return;
      }
      readings.push({ wallMs, songMs });
      // One reading older than the window stays, to answer its first moment.
      while (
        readings.length > 2 &&
        readings[1].wallMs < wallMs - TIMELINE_KEEP_MS
      ) {
        readings.shift();
      }
    },
    at: (wallMs) => {
      if (!readings.length || wallMs < readings[0].wallMs) {
        return undefined;
      }
      let index = readings.length - 1;
      while (index > 0 && readings[index].wallMs > wallMs) {
        index -= 1;
      }
      const reading = readings[index];
      const next = readings[index + 1];
      if (!next) {
        return reading.songMs;
      }
      const wallStep = next.wallMs - reading.wallMs;
      const songStep = next.songMs - reading.songMs;
      const isSteady =
        wallStep > 0 &&
        songStep >= 0 &&
        songStep <= wallStep * TIMELINE_STEADY_RATE + TIMELINE_STEADY_SLACK_MS;
      return isSteady
        ? reading.songMs + (songStep * (wallMs - reading.wallMs)) / wallStep
        : reading.songMs;
    },
  };
};
