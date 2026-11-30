/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  fitKaraokeSingerLag,
  type IKaraokeHeardSpan,
  type IKaraokeLagNote,
  KARAOKE_INPUT_LAG_MAX_MS,
  learnKaraokeInputLag,
} from '../../common/karaoke/singerLag';

/**
 * The microphone's lag as the pitch strip and the score read it: how many ms
 * before it is read a pitch was sung (`singerLag.ts` for what goes into it).
 *
 * The microphone sets the detector's share and the device; the score hands
 * it what it hears and asks it to learn when notes end; the strip only
 * reads. What is learned is kept per microphone, because it belongs to the
 * device's path and not to a song.
 */
export interface IKaraokeSingerLag {
  /** The whole lag, in ms. */
  read: () => number;
  /** A stretch the score heard while the song played steadily. */
  hear: (span: IKaraokeHeardSpan) => void;
  /** The song jumped: what was heard before says nothing about what follows. */
  forget: () => void;
  /** Fit what was heard to the song's notes, and keep it for the device. */
  learn: (notes: readonly IKaraokeLagNote[]) => void;
}

export interface IKaraokeSingerLagControl extends IKaraokeSingerLag {
  /** The detector's share, from the analysis that is running. */
  setDetectorMs: (ms: number) => void;
  /**
   * The microphone in use and what the browser says its path takes, read
   * when asked: a track's statistics move while it captures.
   */
  setDevice: (
    deviceId: string,
    reportedInputMs: () => number | undefined,
  ) => void;
}

/** Each microphone's learned path, in ms, by device id. */
const LAG_STORAGE_KEY = 'fluideq.karaoke.microphoneLag';
/** Song time of singing the fit looks at: the last few lines. */
const HEARD_KEEP_MS = 12_000;

const isFiniteLag = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= KARAOKE_INPUT_LAG_MAX_MS;

const readLearnedLags = (): Record<string, number> => {
  try {
    const raw = window.localStorage.getItem(LAG_STORAGE_KEY);
    const parsed: unknown = raw === null ? undefined : JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, number] =>
        isFiniteLag(entry[1]),
      ),
    );
  } catch {
    return {};
  }
};

const rememberLearnedLag = (deviceId: string, inputMs: number) => {
  try {
    window.localStorage.setItem(
      LAG_STORAGE_KEY,
      JSON.stringify({ ...readLearnedLags(), [deviceId]: Math.round(inputMs) }),
    );
  } catch {
    // Learned again from the next song when it cannot be kept.
  }
};

/** A strip with no microphone behind it reads the pitch where it lands. */
export const KARAOKE_NO_SINGER_LAG: IKaraokeSingerLag = {
  read: () => 0,
  hear: () => undefined,
  forget: () => undefined,
  learn: () => undefined,
};

export const createKaraokeSingerLag = (): IKaraokeSingerLagControl => {
  let detectorMs = 0;
  let deviceId: string | undefined;
  let learnedInputMs: number | undefined;
  let reportedInputMs: () => number | undefined = () => undefined;
  let heard: IKaraokeHeardSpan[] = [];

  const reported = (): number | undefined => {
    const value = reportedInputMs();
    return isFiniteLag(value) ? value : undefined;
  };
  const inputMs = (): number => learnedInputMs ?? reported() ?? 0;

  return {
    read: () => detectorMs + inputMs(),
    hear: (span) => {
      const last = heard[heard.length - 1];
      if (last && span.fromMs < last.toMs - 1) {
        // Spans only move forward; one that does not is a rewind not
        // reported as one.
        heard = [];
      }
      heard.push(span);
      while (heard.length > 1 && heard[0].toMs < span.toMs - HEARD_KEEP_MS) {
        heard.shift();
      }
    },
    forget: () => {
      heard = [];
    },
    learn: (notes) => {
      const fitted = fitKaraokeSingerLag(
        heard,
        notes,
        detectorMs,
        detectorMs + KARAOKE_INPUT_LAG_MAX_MS,
      );
      if (fitted === undefined || deviceId === undefined) {
        return;
      }
      learnedInputMs = learnKaraokeInputLag(
        learnedInputMs ?? reported(),
        fitted,
        detectorMs,
      );
      rememberLearnedLag(deviceId, learnedInputMs);
    },
    setDetectorMs: (ms) => {
      detectorMs = Number.isFinite(ms) && ms > 0 ? ms : 0;
    },
    setDevice: (nextDeviceId, reported) => {
      reportedInputMs = reported;
      if (nextDeviceId !== deviceId) {
        deviceId = nextDeviceId;
        learnedInputMs = readLearnedLags()[nextDeviceId];
        heard = [];
      }
    },
  };
};
