/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The drawings of one screen frame share one read of the music. The pet, the
 * trace, the side meter, the titlebar wave and a scene each ask inside a
 * frame, a millisecond or two apart, while the audio clock steps every
 * 2.7 ms: keyed to that clock alone each read every analyser again, 11% of
 * the window's main thread with music on the EQ page (2026-11-26).
 */

import {
  FRESH_READ_AUDIO_MS,
  SHARED_READ_AUDIO_MS,
  animationFrameStamp,
  sharesFrameRead,
} from 'renderer/graph/frameStamp';

describe('whether two reads are one', () => {
  it('is never, before anything has been read', () => {
    expect(sharesFrameRead(100, undefined, 7, 7)).toBe(false);
    expect(sharesFrameRead(100, undefined, undefined, undefined)).toBe(false);
  });

  it('is always, while the audio clock has not stepped', () => {
    expect(sharesFrameRead(100, 100, undefined, undefined)).toBe(true);
    expect(sharesFrameRead(100, 100, 7, 8)).toBe(true);
  });

  it('is within one screen frame, for a few steps of the audio clock', () => {
    expect(sharesFrameRead(102.7, 100, 7, 7)).toBe(true);
    expect(sharesFrameRead(105.4, 100, 7, 7)).toBe(true);
    // The control: the same steps in the next frame are a new read.
    expect(sharesFrameRead(106.8, 100, 8, 7)).toBe(false);
  });

  it('is across two frames of a display faster than the music moves', () => {
    // The audio clock steps 2.67 ms: a frame one or two steps after a read
    // draws that read, and the third step is a new one. So 240 Hz reads
    // every 8 ms of audio, and 120 Hz and slower every frame.
    expect(sharesFrameRead(102.67, 100, 8, 7)).toBe(true);
    expect(sharesFrameRead(105.33, 100, 9, 7)).toBe(true);
    expect(sharesFrameRead(108, 100, 10, 7)).toBe(false);
    expect(sharesFrameRead(100 + 1000 / 120, 100, 8, 7)).toBe(false);
    expect(sharesFrameRead(100 + FRESH_READ_AUDIO_MS, 100, 8, 7)).toBe(false);
  });

  it('is not, once a frame has taken longer than the share allows', () => {
    expect(sharesFrameRead(100 + SHARED_READ_AUDIO_MS, 100, 7, 7)).toBe(false);
    expect(sharesFrameRead(100 + SHARED_READ_AUDIO_MS - 0.1, 100, 7, 7)).toBe(
      true,
    );
  });

  it('is not, where no frame is being drawn', () => {
    // Offline, in a worker, in a test: nothing to share within.
    expect(sharesFrameRead(102.7, 100, undefined, undefined)).toBe(false);
    expect(sharesFrameRead(102.7, 100, undefined, 7)).toBe(false);
  });

  it('is not, for a clock that went back', () => {
    // A capture opened again starts its clock again: that is new audio.
    expect(sharesFrameRead(3, 100, 7, 7)).toBe(false);
  });
});

describe('which screen frame is being drawn', () => {
  const timeline = Object.getOwnPropertyDescriptor(document, 'timeline');
  afterEach(() => {
    if (timeline) {
      Object.defineProperty(document, 'timeline', timeline);
    } else {
      Reflect.deleteProperty(document, 'timeline');
    }
  });

  it('is the document timeline’s time', () => {
    Object.defineProperty(document, 'timeline', {
      configurable: true,
      value: { currentTime: 1234.5 },
    });
    expect(animationFrameStamp()).toBe(1234.5);
  });

  it('is nothing where there is no timeline, or it has no time', () => {
    Object.defineProperty(document, 'timeline', {
      configurable: true,
      value: undefined,
    });
    expect(animationFrameStamp()).toBeUndefined();
    Object.defineProperty(document, 'timeline', {
      configurable: true,
      value: { currentTime: null },
    });
    expect(animationFrameStamp()).toBeUndefined();
  });
});
