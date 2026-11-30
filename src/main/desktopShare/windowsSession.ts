/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { join } from 'node:path';

/**
 * The Windows session FluidEQ runs in, for desktop sharing's pipe name
 * (`desktopPipeName`'s `sessionId`, spec §5.2.1): each signed-in user has
 * their own session and desktop, so the two apps meet only within one.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers: it is
 * FluidWallpapers' `src/main/wallpaper/windowsSession.ts`, through the koffi
 * FluidEQ already ships and loads kernel32 with (`taskbarMessages.ts`,
 * `windowDwm.ts`) — no native helper of FluidEQ's answers this, and none is
 * worth a new one. Loaded on the first call, on Windows alone; tests use
 * `createSessionIdReader` with a fake binding and never load it. Nothing
 * calls it until FEQ-2 starts the link.
 */

/** The bound native call: writes the session id into `out[0]`; 0 is failure. */
export type TProcessIdToSessionId = (
  processId: number,
  out: number[],
) => number;

/** Reads `processId`'s session id. Throws when Windows cannot say. */
export function createSessionIdReader(
  bind: () => TProcessIdToSessionId,
  processId: number = process.pid,
): () => number {
  let bound: TProcessIdToSessionId | undefined;
  return () => {
    bound ??= bind();
    const out = [0];
    if (bound(processId, out) === 0) {
      throw new Error('ProcessIdToSessionId failed');
    }
    const [sessionId] = out;
    if (
      sessionId === undefined ||
      !Number.isInteger(sessionId) ||
      sessionId < 0
    ) {
      throw new Error(`ProcessIdToSessionId gave ${String(sessionId)}`);
    }
    return sessionId;
  };
}

const bindKernel32 = (): TProcessIdToSessionId => {
  // A native dependency, external to webpack and loaded only here, on
  // Windows, on first use.
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
  const koffi = require('koffi') as typeof import('koffi');
  const kernel32 = koffi.load(
    join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'kernel32.dll'),
  );
  return kernel32.func(
    'int __stdcall ProcessIdToSessionId(uint32_t processId, _Out_ uint32_t *sessionId)',
  ) as TProcessIdToSessionId;
};

/** This process's Windows session id. Throws off Windows or on failure. */
export const currentSessionId: () => number =
  process.platform === 'win32'
    ? createSessionIdReader(bindKernel32)
    : () => {
        throw new Error(`No Windows session on ${process.platform}`);
      };
