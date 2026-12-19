/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which screen frame the page is drawing, for the readers every drawing of
 * that frame asks in turn (`liveFrameReader.ts`, `liveSound.ts`).
 *
 * The document timeline's time is stamped once for a frame: every animation
 * frame callback of one frame is handed the same number, and a task outside
 * a frame - a timer, a message from the audio thread - is given a new one.
 * So two reads with the same stamp are two drawings of the same picture.
 *
 * WHY THE READERS NEED IT. They were keyed to the audio clock alone, which
 * steps every 128 samples, 2.7 ms at 48 kHz. The pet, the graph's trace, the
 * side meter, the titlebar wave and a scene each ask for the music inside
 * one frame, a millisecond or two apart, and each found the clock a step on:
 * so each read every analyser again - the long window's 32768-point
 * transform among them - for a picture that reaches the screen at the same
 * instant as the others'. Measured in the running window with music on the
 * EQ page (2026-11-26): the readers were 11% of the main thread, a third of
 * it inside the pet's frame alone.
 */
export const animationFrameStamp = (): number | undefined => {
  if (typeof document === 'undefined') {
    return undefined;
  }
  // Absent in jsdom, and in a document that is not the active one.
  const time = (document.timeline as DocumentTimeline | undefined)?.currentTime;
  return typeof time === 'number' ? time : undefined;
};

/**
 * How much audio two drawings of one frame may be apart and still share a
 * read: three steps of the audio clock at 48 kHz. A frame that takes longer
 * than this to draw reads again for whatever it draws last, so nothing on
 * screen is ever older than this by sharing - under the 16 ms median a
 * drawing ran behind when it took the pump's frame (`liveFrameReader.ts`),
 * and under one frame of any display up to 120 Hz.
 */
export const SHARED_READ_AUDIO_MS = 8;

/**
 * How little audio has to pass before the NEXT screen frame reads again.
 * The audio clock steps 2.67 ms at 48 kHz, so this is "three steps": a frame
 * one or two steps after a read draws that read. A display of 120 Hz or
 * slower still reads every frame; a faster one reads every 8 ms of audio,
 * 125 times a second at most.
 *
 * A read is every analyser's transform, the graph's long window among them,
 * and what it returns is eased by each drawing on its own frames. At 240 Hz
 * the readers ran 240 times a second and were 7.7% of the window's main
 * thread with music on a measuring view (2026-11-27), four times what the
 * same picture costs on a 60 Hz display, for a spectrum that had moved by
 * four milliseconds.
 */
export const FRESH_READ_AUDIO_MS = 6;

/**
 * Whether a reader that last read at `readAt` (audio ms) under `readStamp`
 * hands the same reading to a caller at `at` under `stamp`.
 */
export const sharesFrameRead = (
  at: number,
  readAt: number | undefined,
  stamp: number | undefined,
  readStamp: number | undefined,
): boolean =>
  readAt !== undefined &&
  (at === readAt ||
    (stamp !== undefined &&
      at > readAt &&
      at - readAt <
        (stamp === readStamp ? SHARED_READ_AUDIO_MS : FRESH_READ_AUDIO_MS)));
