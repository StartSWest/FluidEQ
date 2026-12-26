/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE LIVE SOUND, STRAIGHT TO A DRAWING'S OWN THREAD (Ivan, 2026-12-25: "el
 * grafico se para por un segundo cuando cambia, quiero que sea fluido, no se
 * pare y sea real"). A drawing in a worker is told each frame by the page, and
 * the page is held for a third to half a second while a theme goes on: the
 * picture could go on being drawn, and had nothing new to draw. A drawing that
 * joins the line is told by the listening worker itself (`soundListener.worker.ts`)
 * and goes on with the music whatever the page is busy with.
 *
 * Only while something is about to hold the page (`liveCrossing.ts`): every
 * moment is copied for each that has joined.
 */

/** Sends every moment from now on to `port`; the answer has it leave. */
export type TSoundLine = (port: MessagePort) => () => void;

let line: TSoundLine | undefined;

/** The capture that is heard in a worker, for as long as it is. */
export const openSoundLine = (next: TSoundLine): (() => void) => {
  line = next;
  return () => {
    if (line === next) {
      line = undefined;
    }
  };
};

export interface ISoundJoined {
  /** For the drawing's worker, to be given over with its message. */
  port: MessagePort;
  leave: () => void;
}

/** None while no sound is captured, or while the page reads it itself. */
export const joinSound = (): ISoundJoined | undefined => {
  if (!line) {
    return undefined;
  }
  const { port1, port2 } = new MessageChannel();
  return { port: port2, leave: line(port1) };
};
