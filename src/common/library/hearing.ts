/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * When a song has been listened to, for the Library's Plays column.
 *
 * A play is a song HEARD for half its length or four minutes, whichever comes
 * first — the rule scrobblers settled on. Heard, not reached: the time is
 * added up from the published clock's own steps while the song plays, so a
 * seek past the middle adds nothing, and a song skipped after its intro never
 * gets there. Songs under thirty seconds are never counted (a jingle, an
 * interlude). Once per hearing: only a song started again from the top — a
 * restart, a repeat — can count again.
 *
 * One rule for the page, which follows its player's clock (`usePlayCounter`),
 * and for main, which follows the host's while the Library plays on with the
 * page let go (`main/libraryPlaysOn.ts`).
 */

/** Shorter than this is never a play. */
const MIN_COUNTED_MS = 30_000;

/** Long songs count here, however much of them is left. */
const LONGEST_WAIT_MS = 240_000;

/**
 * The longest step between two ticks that is still listening. The clock
 * ticks several times a second; anything larger is a seek, a resume after
 * the window slept, or the song changing under a stale reading.
 */
const LONGEST_HEARD_STEP_MS = 1_500;

/** Back to within this of the top after a play: the song is heard again. */
const RESTART_MS = 2_000;

/** How much of a song of this length makes a play, or nothing for a short one. */
export const playThresholdMs = (durationMs: number): number | undefined =>
  Number.isFinite(durationMs) && durationMs >= MIN_COUNTED_MS
    ? Math.min(durationMs / 2, LONGEST_WAIT_MS)
    : undefined;

export interface IHearing {
  trackId: string;
  /** Where the clock stood at the last tick. */
  lastMs: number;
  /** Listened time added up from steps a listener could have heard. */
  heardMs: number;
  isCounted: boolean;
}

/** What has been heard of a song so far, and where in it that is. */
export interface IHearingNow {
  heardMs: number;
  atMs: number;
  isCounted: boolean;
}

/**
 * One more step of a hearing, and whether it just became a play.
 */
export const stepHearing = (
  hearing: IHearing | undefined,
  tick: {
    trackId: string;
    positionMs: number;
    durationMs: number;
    isPlaying: boolean;
  },
): { hearing: IHearing; isPlay: boolean } => {
  const fresh = (): IHearing => ({
    trackId: tick.trackId,
    lastMs: tick.positionMs,
    heardMs: 0,
    isCounted: false,
  });
  if (hearing === undefined || hearing.trackId !== tick.trackId) {
    return { hearing: fresh(), isPlay: false };
  }
  if (hearing.isCounted && tick.positionMs < RESTART_MS) {
    return { hearing: fresh(), isPlay: false };
  }
  const step = tick.positionMs - hearing.lastMs;
  const heard =
    tick.isPlaying && step > 0 && step <= LONGEST_HEARD_STEP_MS ? step : 0;
  const next = {
    ...hearing,
    lastMs: tick.positionMs,
    heardMs: hearing.heardMs + heard,
  };
  const threshold = playThresholdMs(tick.durationMs);
  if (next.isCounted || threshold === undefined || next.heardMs < threshold) {
    return { hearing: next, isPlay: false };
  }
  return { hearing: { ...next, isCounted: true }, isPlay: true };
};
