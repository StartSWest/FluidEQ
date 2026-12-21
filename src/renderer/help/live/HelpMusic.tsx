/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type ReactNode, useContext, useEffect, useState } from 'react';
import { LiveAudioPicture } from '../../audio/LiveAudioContext';
import {
  createLiveFrameStore,
  type ILiveAudioFrame,
} from '../../audio/liveFrameStore';
import { SPECTRUM_END } from '../../graph/graphFrequencyRanges';
import { createGraphFrequencyAxis } from '../../graph/graphSlices';
import { HelpShowsContext } from '../HelpColumn';

/**
 * Made-up music for a figure whose parts move with the sound — the title
 * bar's meter — so the figure moves as the window does without the reader's
 * output ever being looped back for a picture (`LiveAudioPicture`).
 *
 * Shaped like music: a bass hump, a broad middle, a quiet top, a beat every
 * half second and a slow drift, on the graphs' own scale (-60..0 dB over
 * the plot's -20..+20, `liveGraphBand.ts`), as the help harness's stand-in
 * for the capture has it.
 */

/** `points`: 20 Hz to 20 kHz, the span everything but the graphs is tuned to. */
const AXIS = Array.from(
  { length: 96 },
  (_, index) => 20 * (20000 / 20) ** (index / 95),
);

/**
 * `graphPoints`: the graphs' own axis, as the app's reader lays it for the
 * main graph on a 48 kHz output (`liveFrameReader.ts`). Its scale opens at
 * 10 Hz: handed the 20 Hz axis, the EQ figure drew nothing in its first
 * octave, an empty band at the left edge that the window never shows.
 */
const GRAPH_AXIS = createGraphFrequencyAxis(48000, undefined, SPECTRUM_END);

/** Where `hz` falls on `AXIS`, counted in its points: the drift's phase. */
const axisPlace = (hz: number) => (95 * Math.log(hz / 20)) / Math.log(1000);

const shapeDb = (hz: number) => {
  const bass = 12 * Math.exp(-((Math.log10(hz / 60) / 0.5) ** 2));
  const middle = 5 * Math.exp(-((Math.log10(hz / 900) / 0.9) ** 2));
  const top = -14 * Math.min(1, Math.max(0, Math.log10(hz / 6000)));
  // Under 20 Hz a mastered record falls away: a high-pass's own bend, as a
  // straight slope from there drew a corner on the 20 Hz line.
  const rumble = -10 * Math.log10(1 + (14 / hz) ** 4);
  return -38 + bass + middle + top + rumble;
};

const frameAt = (now: number): ILiveAudioFrame => {
  const beat = (now % 500) / 500;
  const punch = 9 * (1 - beat) ** 3;
  // One sound, read on either axis: where they meet, the same height.
  const pointAt = (hz: number) => {
    const drift = 3 * Math.sin(now / 900 + axisPlace(hz) / 7);
    const low =
      punch *
      (0.12 + 0.23 / (1 + (hz / 1200) ** 3) + 0.65 / (1 + (hz / 160) ** 3));
    const db = shapeDb(hz) + drift + low;
    return {
      x: hz,
      y: Math.max(-20, Math.min(20, ((db + 60) / 60) * 40 - 20)),
    };
  };
  const waveform = Array.from({ length: 256 }, (_, index) => {
    const phase = (index / 256) * Math.PI * 2;
    return (
      (0.55 * Math.sin(phase * 2 + now / 300) +
        0.25 * Math.sin(phase * 5 + now / 170) +
        0.12 * Math.sin(phase * 11 + now / 90)) *
      (0.6 + 0.4 * (1 - beat))
    );
  });
  const peaks = [
    0.35 + 0.12 * Math.sin(now / 640) + 0.1 * (1 - beat),
    0.33 + 0.12 * Math.sin(now / 590 + 1) + 0.1 * (1 - beat),
  ];
  return {
    points: AXIS.map(pointAt),
    graphPoints: GRAPH_AXIS.map(pointAt),
    waveform,
    isClipping: false,
    outputLevels: peaks.map((peak) => ({
      levelDb: 20 * Math.log10(peak),
      peakDb: 20 * Math.log10(peak) + 2,
      isClipping: false,
    })),
  };
};

/**
 * Its children hear the made-up music, one frame per painted frame, for as
 * long as any of their figure shows: a figure is kept drawn after the reader
 * goes on (`useDrawing`), and its music playing to nobody would go on taking
 * a share of a core for as long as the guide is open.
 */
export default function HelpMusic({ children }: { children: ReactNode }) {
  const [frames] = useState(() => createLiveFrameStore(frameAt(0)));
  const isShowing = useContext(HelpShowsContext);
  useEffect(() => {
    if (!isShowing) {
      return undefined;
    }
    let painted = 0;
    const next = (now: number) => {
      frames.publish(frameAt(now));
      painted = requestAnimationFrame(next);
    };
    painted = requestAnimationFrame(next);
    return () => cancelAnimationFrame(painted);
  }, [frames, isShowing]);
  return <LiveAudioPicture frames={frames}>{children}</LiveAudioPicture>;
}
