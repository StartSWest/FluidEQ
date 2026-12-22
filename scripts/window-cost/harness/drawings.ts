/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { OUTPUT_SIGNAL_EVENT } from 'renderer/audio/outputSignal';

/** When each thing was drawn, in the page's own ms, while asked to say so. */
export interface IDrawings {
  isTiming: boolean;
  /** Frames handed to a scene's worker, the pet's, and each start of sound. */
  scene: number[];
  pet: number[];
  heard: number[];
  /** How many scenes' workers have been handed a frame since the page opened. */
  drawers: number;
}

const timeDrawings = () => {
  const drawings: IDrawings = {
    isTiming: false,
    scene: [],
    pet: [],
    heard: [],
    drawers: 0,
  };
  const drew = new WeakSet<Worker>();
  Object.assign(window, { windowDrawings: drawings });
  const note = (which: 'scene' | 'pet' | 'heard') => {
    if (drawings.isTiming) {
      drawings[which].push(performance.now());
    }
  };
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function postTimed(
    this: Worker,
    ...sent: unknown[]
  ) {
    const [message] = sent;
    if (
      typeof message === 'object' &&
      message !== null &&
      'kind' in message &&
      message.kind === 'draw'
    ) {
      if (!drew.has(this)) {
        drew.add(this);
        drawings.drawers += 1;
      }
      note('scene');
    }
    Reflect.apply(post, this, sent);
  };
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function clearTimed(
    this: CanvasRenderingContext2D,
    ...box
  ) {
    if (this.canvas.classList.contains('support-pet__canvas')) {
      note('pet');
    }
    clear.apply(this, box);
  };
  window.addEventListener(OUTPUT_SIGNAL_EVENT, () => note('heard'));
};

export default timeDrawings;
