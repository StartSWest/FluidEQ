/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isKaraokeHit,
  type IKaraokeScoreSheet,
  type TKaraokeVerdict,
} from '../../common/karaoke/scoring';
import {
  createKaraokeEar,
  createKaraokeScoreRun,
  finishKaraokeScore,
  hearKaraokeFrame,
} from '../../common/karaoke/scoringRun';
import {
  createKaraokeSongTimeline,
  fitKaraokeSingerLag,
  type IKaraokeHeardSpan,
  karaokeDetectorDelayMs,
  learnKaraokeInputLag,
} from '../../common/karaoke/singerLag';

/**
 * Ivan, 2026-11-29: a singer who reaches the note on time was marked on the
 * wrong pitch, because the microphone's voice arrives late and was compared
 * with the note under the playhead when it arrived.
 */

const NOTE_MS = 300;
const FIRST_NOTE_MS = 1_000;
// Every neighbour two semitones or more apart, the wrap from last to first
// included, so a note change sung on the wrong side of the beat is out of
// tune.
const MELODY = [60, 64, 67, 62, 65, 69, 64, 60, 67, 62, 65, 62];
const NOTES = Array.from({ length: 36 }, (_, index) => ({
  startMs: FIRST_NOTE_MS + index * NOTE_MS,
  endMs: FIRST_NOTE_MS + (index + 1) * NOTE_MS,
  targetMidi: MELODY[index % MELODY.length],
}));
const SONG_END_MS = FIRST_NOTE_MS + NOTES.length * NOTE_MS + 500;

const sheet: IKaraokeScoreSheet = {
  notes: NOTES.map((note, index) => ({
    ...note,
    index,
    token: { text: `n${index}`, ...note },
    weight: NOTE_MS,
    lineIndex: 0,
  })),
  lines: [
    {
      index: 0,
      startMs: FIRST_NOTE_MS,
      endMs: SONG_END_MS,
      text: '',
      noteIndexes: NOTES.map((_, index) => index),
    },
  ],
  totalWeight: NOTES.length * NOTE_MS,
  octavePolicy: 'absolute',
};

/** The melody at a song time; silence outside its notes. */
const melodyAt = (songMs: number): number | undefined =>
  NOTES.find((note) => songMs >= note.startMs && songMs < note.endMs)
    ?.targetMidi;

interface ISinging {
  /** How late the microphone's pitch arrives, in ms. */
  arrivesLateMs: number;
  /** What the run is told the lag is. */
  compensationMs: number;
  /** Semitones the singer is off the melody. */
  offSemitones?: number;
}

/**
 * The song played at one second per second with a frame every 16 ms; the
 * singer sings the melody exactly on the beat (or off it by `offSemitones`),
 * and the pitch read in a frame is what was sung `arrivesLateMs` before.
 */
const sing = ({
  arrivesLateMs,
  compensationMs,
  offSemitones = 0,
}: ISinging) => {
  let run = createKaraokeScoreRun(sheet);
  const ear = createKaraokeEar();
  const spans: IKaraokeHeardSpan[] = [];
  for (let wallMs = 0; wallMs <= SONG_END_MS; wallMs += 16) {
    const playheadMs = wallMs;
    const sung = melodyAt(playheadMs - arrivesLateMs);
    const frame = hearKaraokeFrame(
      ear,
      run,
      wallMs,
      playheadMs,
      sung === undefined ? undefined : sung + offSemitones,
      compensationMs,
    );
    run = frame.run;
    if (frame.heardSpan) {
      spans.push(frame.heardSpan);
    }
  }
  finishKaraokeScore(run);
  const verdicts = run.results.map(
    (result) => result?.verdict,
  ) as TKaraokeVerdict[];
  return { verdicts, spans, run };
};

const hits = (verdicts: readonly TKaraokeVerdict[]) =>
  verdicts.filter((verdict) => isKaraokeHit(verdict)).length;

describe('a singer on the melody whose microphone is late', () => {
  it('is scored on pitch once the lag is taken back', () => {
    const { verdicts } = sing({ arrivesLateMs: 150, compensationMs: 150 });
    expect(verdicts).toHaveLength(NOTES.length);
    expect(hits(verdicts)).toBe(NOTES.length);
  });

  it('is marked wrong at every note change without it (the control)', () => {
    const { verdicts } = sing({ arrivesLateMs: 150, compensationMs: 0 });
    // The first note follows silence, so it is only heard late, never on
    // the wrong pitch. Every other one is heard half on the note before.
    const [first, ...changes] = verdicts;
    expect(isKaraokeHit(first)).toBe(true);
    expect(hits(changes)).toBe(0);
    expect(
      changes.every((verdict) => verdict === 'low' || verdict === 'high'),
    ).toBe(true);
  });

  it('keeps a singer who really is off marked off', () => {
    const { verdicts } = sing({
      arrivesLateMs: 150,
      compensationMs: 150,
      offSemitones: 0.8,
    });
    expect(hits(verdicts)).toBe(0);
    expect(verdicts.every((verdict) => verdict === 'high')).toBe(true);
  });

  it('keeps a singer one beat behind the song marked off', () => {
    // Late by a whole note on top of the microphone: every note is sung on
    // the next note's beat, and taking the microphone's lag back must not
    // hide it.
    const { verdicts } = sing({
      arrivesLateMs: 150 + NOTE_MS,
      compensationMs: 150,
    });
    expect(hits(verdicts)).toBe(0);
  });
});

describe('learning the lag from the singing', () => {
  it('finds how late the microphone is from a singer on the melody', () => {
    const { spans } = sing({ arrivesLateMs: 170, compensationMs: 0 });
    const fitted = fitKaraokeSingerLag(spans, NOTES, 0, 400);
    expect(fitted).toBeDefined();
    expect(Math.abs((fitted ?? 0) - 170)).toBeLessThanOrEqual(10);
  });

  it('finds the same lag whatever lag the run was told', () => {
    // The spans are the unmoved playhead's, so a compensation already in
    // place does not move what is learned.
    const { spans } = sing({ arrivesLateMs: 170, compensationMs: 140 });
    expect(
      Math.abs((fitKaraokeSingerLag(spans, NOTES, 0, 400) ?? 0) - 170),
    ).toBeLessThanOrEqual(10);
  });

  it('says nothing about a singer who is off the melody', () => {
    const { spans } = sing({
      arrivesLateMs: 170,
      compensationMs: 0,
      offSemitones: 0.8,
    });
    expect(fitKaraokeSingerLag(spans, NOTES, 0, 400)).toBeUndefined();
  });

  it('says nothing from the middle of a held note, which fits every shift', () => {
    // The microphone came on two seconds into a long note and went off
    // before it ended: no onset, release or change says where the singer is.
    const held = [{ startMs: 1_000, endMs: 8_000, targetMidi: 64 }];
    const spans: IKaraokeHeardSpan[] = [];
    for (let at = 3_000; at < 6_000; at += 16) {
      spans.push({ fromMs: at, toMs: at + 16, midi: 64 });
    }
    expect(fitKaraokeSingerLag(spans, held, 0, 400)).toBeUndefined();
  });

  it('reads the lag from where a held note starts and stops', () => {
    // The positive control beside it: the same note sung whole, arriving
    // 150 ms late at both ends.
    const held = [{ startMs: 1_000, endMs: 6_000, targetMidi: 64 }];
    const spans: IKaraokeHeardSpan[] = [];
    for (let at = 1_150; at < 6_150; at += 16) {
      spans.push({ fromMs: at, toMs: at + 16, midi: 64 });
    }
    expect(
      Math.abs((fitKaraokeSingerLag(spans, held, 0, 400) ?? 0) - 150),
    ).toBeLessThanOrEqual(10);
  });

  it('moves the remembered lag part of the way, inside its range', () => {
    expect(learnKaraokeInputLag(undefined, 190, 140)).toBe(50);
    expect(learnKaraokeInputLag(20, 190, 140)).toBeCloseTo(20 + 30 * 0.35);
    expect(learnKaraokeInputLag(undefined, 100, 140)).toBe(0);
    expect(learnKaraokeInputLag(undefined, 2_000, 140)).toBe(400);
  });
});

describe('the detector delay', () => {
  it('counts the window middle, the median and the read interval', () => {
    const frameMs = 1_000 / 48_000;
    // The worklet at 48 kHz: 2048 frames of window, a hop of 2304, a
    // median of five.
    expect(
      karaokeDetectorDelayMs({
        windowMs: 2_048 * frameMs,
        intervalMs: 2_304 * frameMs,
        medianCount: 5,
      }),
    ).toBeCloseTo(1_024 * frameMs + 2 * 48 + 24);
  });
});

describe('the song timeline', () => {
  it('reads the song as it was at a past moment', () => {
    const timeline = createKaraokeSongTimeline();
    expect(timeline.at(0)).toBeUndefined();
    timeline.push(0, 5_000);
    timeline.push(100, 5_100);
    timeline.push(200, 5_200);
    expect(timeline.at(-1)).toBeUndefined();
    expect(timeline.at(150)).toBeCloseTo(5_150);
    expect(timeline.at(200)).toBe(5_200);
  });

  it('holds across a seek, so the jump lands a lag after it happened', () => {
    const timeline = createKaraokeSongTimeline();
    timeline.push(0, 5_000);
    timeline.push(16, 20_000);
    expect(timeline.at(8)).toBe(5_000);
    expect(timeline.at(16)).toBe(20_000);
  });

  it('holds while paused', () => {
    const timeline = createKaraokeSongTimeline();
    timeline.push(0, 5_000);
    timeline.push(500, 5_000);
    expect(timeline.at(250)).toBe(5_000);
  });
});
