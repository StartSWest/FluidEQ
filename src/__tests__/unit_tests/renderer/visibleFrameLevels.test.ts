/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The meter reads this computer's final output, after the engine, its preamp
 * and every stage, sharing audio or not (Ivan, 2026-12-14: "meter needs to
 * show the final output after everything so is real"). The shared sound is
 * measured before the engine, and laid over the levels it pinned the meter at
 * the top while the preamp stood at -31.6 dB. The sender still lends its
 * spectrum and waveform, as it did.
 */

import {
  createLiveFrameStore,
  createVisibleFrameStore,
  type ILiveAudioFrame,
} from 'renderer/audio/liveFrameStore';

const level = (db: number) => ({
  levelDb: db,
  peakDb: db,
  isClipping: db >= 0,
  averageDb: db,
});

const LOCAL: ILiveAudioFrame = {
  graphPoints: [],
  isClipping: false,
  outputLevels: [level(-42), level(-43)],
  points: [{ x: 1000, y: -30 }],
  waveform: [0.01, -0.01],
};

const SENT: Partial<ILiveAudioFrame> = {
  isClipping: true,
  outputLevels: [level(0), level(0)],
  points: [{ x: 1000, y: 0 }],
  waveform: [1, -1],
};

describe('the window’s frames while this computer shares its sound', () => {
  it('keep the final output’s levels and take the shared sound’s picture', () => {
    const visible = createVisibleFrameStore(createLiveFrameStore(LOCAL));
    visible.setSender(SENT);
    const frame = visible.read();
    expect(frame.outputLevels).toBe(LOCAL.outputLevels);
    expect(frame.isClipping).toBe(false);
    expect(frame.points).toBe(SENT.points);
    expect(frame.waveform).toBe(SENT.waveform);
  });

  it('follow the final output as it changes, and hand one object between frames', () => {
    const local = createLiveFrameStore(LOCAL);
    const visible = createVisibleFrameStore(local);
    visible.setSender(SENT);
    const first = visible.read();
    expect(visible.read()).toBe(first);
    local.publish({ outputLevels: [level(-12), level(-11)] });
    expect(visible.read().outputLevels[0].levelDb).toBe(-12);
  });

  // The control: with nothing shared, the frame is the local one itself.
  it('is the local frame when nothing is shared', () => {
    const local = createLiveFrameStore(LOCAL);
    expect(createVisibleFrameStore(local).read()).toBe(local.read());
  });
});
