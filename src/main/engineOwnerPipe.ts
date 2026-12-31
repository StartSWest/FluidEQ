/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * The line the FluidEQ Engine holds to know FluidEQ is running.
 *
 * The engine keeps applying whatever it last read, and a Quit is the only way
 * out of this app that runs code on the way (`engineQuitReset.ts`): End task
 * in Task Manager, a crash, a power cut run nothing. So this keeps a named
 * pipe open for the whole life of the process, and the engine
 * (`native/system-apo/src/owner_link.h`) holds a connection to it. Windows
 * closes the pipe the instant this process ends — however it ends — the
 * engine's pending read breaks, and it passes every output through untouched
 * until FluidEQ is back.
 *
 * Nothing is sent either way. The connection existing is the whole message.
 *
 * On Windows the sound core holds the line in this process's place, from the
 * same moment of the launch (`soundCore/`, `native/core`), and takes the EQ
 * off every output itself when this process ends without doing so. This
 * module serves the line only where the core does not run: where it could
 * not be started, or once it has been lost.
 */

import fs from 'fs';
import net from 'net';
import path from 'path';
import log from 'electron-log';
import { scheduleWrite, sweepAbandonedWrites } from './asyncWriter';
import { getFluidEngineConfigDir } from './registry';

/** `owner_pipe_name` in `native/system-apo/src/paths.cpp`: the same name. */
export const ENGINE_OWNER_PIPE = '\\\\.\\pipe\\FluidEQ-Engine-Owner';

/**
 * Written into the engine's configuration directory once the pipe is up.
 *
 * The engine only looks for the pipe when that directory changes: it cannot
 * be told a pipe appeared, and looking again on a timer is a poll. A launch
 * after a crash can find every config file already holding exactly what this
 * session writes, so nothing else is guaranteed to change there — this file
 * always does, because it names this process and the moment it started.
 */
export const ENGINE_OWNER_MARKER = 'fluideq-owner.txt';

export interface IEngineOwnerPipe {
  /** Stops serving it. The process ending does the same, which is the point. */
  close: () => Promise<void>;
}

const NOTHING_TO_CLOSE: IEngineOwnerPipe = { close: async () => undefined };

const closeServer = (server: net.Server) =>
  new Promise<void>((resolve) => {
    server.close(() => resolve());
  });

const wakeEngine = (configDir: string): void => {
  // A machine without the engine has no such directory, and making one is
  // not this code's business.
  if (!fs.existsSync(configDir)) {
    return;
  }
  scheduleWrite(
    path.join(configDir, ENGINE_OWNER_MARKER),
    [
      '# FluidEQ is running. The engine looks for it when this folder changes.',
      `pid=${process.pid}`,
      `started=${new Date().toISOString()}`,
      '',
    ].join('\r\n'),
  ).catch(() => undefined); // The writer logs its own failures.
};

/**
 * Said each time the engine's line starts being held for this FluidEQ, by
 * this process or by the sound core for it (`soundCore/`): the marker that
 * makes the engine look for the line.
 *
 * And once per launch, not waited for: temporary files an earlier run was
 * killed in the middle of writing collect in the engine's folder —
 * twenty-five of them in a week on one machine — and the engine opens what
 * is in that folder every time anything there changes.
 */
export const announceEngineOwner = (
  configDir: string = getFluidEngineConfigDir(),
): void => {
  sweepAbandonedWrites(configDir)
    .then((swept) => {
      if (swept > 0) {
        log.info(
          `Swept ${swept} unfinished engine write(s) left by an earlier run.`,
        );
      }
      return swept;
    })
    .catch(() => undefined);
  wakeEngine(configDir);
};

/** Whether somebody else's pipe stood there until now, or never answered. */
type THeld = 'let-go' | 'refused';

/**
 * The pipe is another FluidEQ's: the one of the person signed in beside this
 * one, since each Windows account may run its own. Held open until theirs
 * ends, which is when the engine would stop hearing the sound of both.
 */
const untilLetGo = (
  pipePath: string,
  hold: (socket: net.Socket) => void,
): Promise<THeld> =>
  new Promise((resolve) => {
    let isConnected = false;
    let isGone = false;
    const socket = net.connect(pipePath, () => {
      isConnected = true;
    });
    hold(socket);
    socket.on('data', () => undefined);
    socket.on('error', (error: NodeJS.ErrnoException) => {
      // Gone between the listen that found it and this: free to be served.
      isGone = error.code === 'ENOENT';
    });
    socket.on('close', () =>
      resolve(isConnected || isGone ? 'let-go' : 'refused'),
    );
  });

/**
 * Serve the pipe; resolve once it is being served.
 *
 * Awaited before the window is made, and so before anything writes an engine
 * configuration: an engine that wakes on that write finds the pipe already
 * there.
 *
 * Where another FluidEQ serves it, resolved at once and served here when that
 * one ends. It was tried once and given up on, so with two people signed in
 * the first to close FluidEQ took the engine's sight of it away from the
 * other: their EQ stopped, with their FluidEQ open, until they started it
 * again. `onTakenOver` writes this one's sound again then, the other having
 * cleared the folder on its way out.
 *
 * Never rejects, and nothing it sets up can throw later. A pipe that cannot be
 * served costs only the Task Manager case — the EQ outlives an ended FluidEQ,
 * as it did before this existed — while an unhandled `'error'` on the server
 * or on one of its connections is an exception out of the event loop, which
 * would take FluidEQ down with it.
 */
export const startEngineOwnerPipe = (
  pipePath: string = ENGINE_OWNER_PIPE,
  configDir: string = getFluidEngineConfigDir(),
  onTakenOver: () => void = () => undefined,
): Promise<IEngineOwnerPipe> =>
  new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve(NOTHING_TO_CLOSE);
      return;
    }
    let isClosed = false;
    let endCurrent: () => Promise<void> = async () => undefined;
    const pipe: IEngineOwnerPipe = {
      close: () => {
        isClosed = true;
        return endCurrent();
      },
    };

    /** Waits the other FluidEQ out, then serves the pipe here. */
    const takeOver = () => {
      untilLetGo(pipePath, (socket) => {
        endCurrent = async () => {
          socket.destroy();
        };
      })
        .then((held) => {
          if (held === 'let-go') {
            // eslint-disable-next-line @typescript-eslint/no-use-before-define -- the two take turns: serving fails into waiting, waiting ends in serving
            serve(true);
          } else {
            log.warn(
              'The FluidEQ Engine cannot see this FluidEQ: its pipe is held by a program that does not answer.',
            );
          }
          return held;
        })
        .catch(() => undefined);
    };

    const serve = (isTakeOver: boolean) => {
      if (isClosed) {
        return;
      }
      const server = net.createServer((socket) => {
        // The engine never writes; whatever arrives is dropped. An error on
        // one connection — an engine unloading mid-read — ends that
        // connection and nothing else.
        socket.on('data', () => undefined);
        socket.on('error', () => undefined);
      });
      server.on('error', (error: NodeJS.ErrnoException) => {
        resolve(pipe);
        if (error.code !== 'EADDRINUSE') {
          log.warn(
            `The FluidEQ Engine cannot see FluidEQ end: its pipe could not be served (${error.message}).`,
          );
          return;
        }
        log.info('Another FluidEQ holds the engine; taking over when it ends.');
        takeOver();
      });
      server.listen(pipePath, () => {
        endCurrent = () => closeServer(server);
        announceEngineOwner(configDir);
        if (isTakeOver) {
          onTakenOver();
        }
        resolve(pipe);
      });
    };
    serve(false);
  });
