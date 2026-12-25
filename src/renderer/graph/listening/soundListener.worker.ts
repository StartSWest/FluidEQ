/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readCaptureBlock } from '../../audio/captureBlocks';
import { FRESH_READ_AUDIO_MS } from '../frameStamp';
import { relayUncaughtErrors, type IWorkerScope } from '../workerErrors';
import {
  LISTENED_PARTS,
  type IListenedAxes,
  type TFromListener,
  type TToJoined,
  type TToListener,
} from './listeningMessages';
import { createSoundListener, type ISoundListener } from './soundListener';

/**
 * Where the window's live sound is read for its drawings.
 *
 * The page did it inside its own frames, for whichever drawing asked first:
 * two transforms of the sound, its rhythm, its drums and its voice, up to 125
 * times a second. That was three fifths of all the page's work with music on
 * (2026-12-24), on the one thread every graph, meter and button also needs,
 * so a frame that came late took them all with it. Here the audio thread
 * hands the samples over directly (`pcmCapture.worklet.ts`), and the page
 * draws the last moment it was told.
 */
const scope = globalThis as unknown as IWorkerScope & {
  onmessage: (event: MessageEvent<TToListener>) => void;
  postMessage(message: TFromListener, given: Transferable[]): void;
};
relayUncaughtErrors(scope);

/** How long somebody who asked is taken to be drawing still, in sound heard. */
const ASKED_FOR_MS = 1_000;

let listener: ISoundListener | undefined;
/** Until when, on the sound's own clock, each part of a frame is wanted. */
const until = { frame: 0, music: 0, fine: 0, figure: 0 };
let isSilent = true;
/** Drawings that hear the sound for themselves (`soundLine.ts`). */
const joined = new Map<number, MessagePort>();
/** What a moment's heights stand on, for whoever joins later. */
let standsOn: { axes: IListenedAxes; sampleRate: number } | undefined;
const tellOne = (port: MessagePort, message: TToJoined) =>
  port.postMessage(message);
/** The moment last told, on the same clock. */
let toldAt = Number.NEGATIVE_INFINITY;

const tell = () => {
  const now = listener?.heardMs() ?? 0;
  // Hardly any new sound is the same picture again: it goes with the next.
  const isHeardAlone = joined.size > 0;
  if (
    !listener ||
    (now >= until.frame && !isHeardAlone) ||
    now - toldAt < FRESH_READ_AUDIO_MS
  ) {
    return;
  }
  toldAt = now;
  const frame = listener.frame({
    music: now < until.music || isHeardAlone,
    fine: now < until.fine,
    figure: now < until.figure || isHeardAlone,
  });
  // Copied to each before it is given over whole to the page.
  joined.forEach((port) => tellOne(port, { kind: 'frame', frame }));
  scope.postMessage(
    { kind: 'frame', frame },
    [
      frame.points,
      frame.graphPoints,
      frame.finePoints,
      frame.waveform,
      frame.figure,
      ...frame.channelSamples,
    ].flatMap((each) => (each ? [each.buffer] : [])),
  );
};

// A moment is told once every block that has arrived is in: a message to
// itself, which waits behind them. After a stall the blocks come together,
// and one picture of where the music is now is worth all of theirs.
const turn = new MessageChannel();
let isTurnAsked = false;
turn.port1.onmessage = () => {
  isTurnAsked = false;
  tell();
};
const tellSoon = () => {
  if (!isTurnAsked) {
    isTurnAsked = true;
    turn.port2.postMessage(undefined);
  }
};

scope.onmessage = ({ data }) => {
  if (data.kind === 'ask') {
    const from = listener?.heardMs() ?? 0;
    const wasAsleep = from >= until.frame;
    until.frame = from + ASKED_FOR_MS;
    LISTENED_PARTS.filter((part) => data.parts[part]).forEach((part) => {
      until[part] = until.frame;
    });
    if (wasAsleep) {
      tellSoon();
    }
    return;
  }
  if (data.kind === 'join') {
    joined.set(data.id, data.port);
    if (standsOn) {
      tellOne(data.port, { kind: 'axes', ...standsOn });
    }
    return;
  }
  if (data.kind === 'leave') {
    joined.get(data.id)?.close();
    joined.delete(data.id);
    return;
  }
  const started = createSoundListener(data.sampleRate, data.channels);
  listener = started;
  standsOn = { axes: started.axes, sampleRate: data.sampleRate };
  scope.postMessage({ kind: 'axes', axes: started.axes }, []);
  const { blocks } = data;
  blocks.onmessage = ({ data: given }: MessageEvent<unknown>) => {
    const block = readCaptureBlock(given);
    if (!block) {
      return;
    }
    const wasSilent = isSilent;
    isSilent = block.pcm.every((sample) => sample === 0);
    started.hear(block);
    // Sound after a silence is told unasked: nobody draws a silence, so
    // nobody would ask until the first beat had already been missed.
    if (wasSilent && !isSilent) {
      until.frame = Math.max(until.frame, started.heardMs() + ASKED_FOR_MS);
    }
    tellSoon();
  };
};
