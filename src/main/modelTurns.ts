/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IpcMainInvokeEvent } from 'electron';
import withRendererOperation from './rendererOperation';
import { beginWork } from './workUnderway';

type TWork<T> = (assertCurrent: () => void, signal: AbortSignal) => Promise<T>;

/**
 * One run of a local model at a time, and a Cancel that ends it.
 *
 * Cancel used to be a flag the separation read between two chunks, so it did
 * nothing for the length of a 700 MB download, and the pitch detector had
 * none at all: the window said the run was over while main went on working
 * and reporting. Here it aborts the run's own signal, which the download, the
 * chunk loops and every report already watch.
 *
 * A run cancelled is still a moment from ending — the chunk on the GPU has to
 * come back — so one asked for straight after it waits for that end. Asked
 * for while a run nobody cancelled goes on, it is refused, as before.
 */
const createModelTurns = (busyMessage: string) => {
  let current:
    { controller: AbortController; ended: Promise<void> } | undefined;
  /** The run Cancel is for: the last asked for, waiting its turn or not. */
  let newest: AbortController | undefined;

  const run = async <T>(
    event: IpcMainInvokeEvent,
    work: TWork<T>,
  ): Promise<T> => {
    if (current && !current.controller.signal.aborted) {
      throw new Error(busyMessage);
    }
    const controller = new AbortController();
    newest = controller;
    while (current) {
      // eslint-disable-next-line no-await-in-loop -- each run that got in first is waited out before looking again
      await current.ended;
    }
    let end: () => void = () => undefined;
    current = {
      controller,
      ended: new Promise<void>((resolve) => {
        end = resolve;
      }),
    };
    const endWork = beginWork();
    try {
      return await withRendererOperation(event, work, controller);
    } finally {
      endWork();
      current = undefined;
      end();
    }
  };

  return {
    run,
    cancel: () => newest?.abort(),
    isRunning: () => current !== undefined,
  };
};

export default createModelTurns;
