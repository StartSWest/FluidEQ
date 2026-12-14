/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch: how many decibels over where the peaks fit Auto normalize holds the
 * level, for the engine's final limiter to take off every peak, and how the
 * music comes back after each (`OutputGuard::set_punch` in the engine).
 *
 * Ivan, 2026-12-13, on a song through a +16 dB bass shelf: with the preamp at
 * 0 dB the music "bumps ... but is so punchy", and under Auto normalize "all
 * things get softer". Measured, the first is Windows' own output limiter
 * taking up to 9 dB off the mix on every kick: 4 LU louder, and a true peak
 * over full scale. Punch is that amount chosen on a dial and held under the
 * engine's own -1 dBTP. Each output's own, like the rest of its sound, and
 * only heard with Auto normalize on: with it off nothing limits, and the
 * preamp is the listener's.
 */

import { engineAtLeast } from './engineHealth';

/** Tight: back at once (the limiter's own release). Breathe: over the beat. */
export type TPunchReturn = 'tight' | 'breathe';

export interface IPunch {
  /** 0 to `PUNCH_MAX_DB`. 0 is Auto normalize as it has always been. */
  db: number;
  character: TPunchReturn;
}

/** 9 dB is what Windows' limiter was taking on the song this came from. */
export const PUNCH_MAX_DB = 9;
export const PUNCH_STEP_DB = 0.5;
export const DEFAULT_PUNCH: IPunch = { db: 0, character: 'tight' };

/**
 * The engine that reads the line. An older one takes it for the comment it
 * is and plays Auto normalize alone, so the dial waits for this one rather
 * than turn with nothing heard.
 */
export const ENGINE_PUNCH_SINCE: readonly [number, number] = [1, 36];
export const engineRunsPunch = (dllVersion: string | undefined): boolean =>
  engineAtLeast(dllVersion, ENGINE_PUNCH_SINCE);

export const isPunchReturn = (value: unknown): value is TPunchReturn =>
  value === 'tight' || value === 'breathe';

/**
 * A stored or received Punch made safe to use, or none when it is not one.
 * The amount is held to the dial's range; a return that is not one of the
 * two is Tight.
 */
export const toPunch = (value: unknown): IPunch | undefined => {
  if (value === null || typeof value !== 'object') {
    return undefined;
  }
  const { db, character } = value as { db?: unknown; character?: unknown };
  if (typeof db !== 'number' || !Number.isFinite(db)) {
    return undefined;
  }
  return {
    db: Math.min(PUNCH_MAX_DB, Math.max(0, db)),
    character: isPunchReturn(character) ? character : 'tight',
  };
};

/**
 * The engine's line, written beside the Auto normalize one: none while there
 * is no Punch, so a config that never used it is byte for byte what it was.
 */
export const punchDirective = (punch: IPunch | undefined): string[] =>
  punch !== undefined && punch.db > 0
    ? [
        `# FluidEQPunch: ${Number(punch.db.toFixed(2))} ${punch.character.toUpperCase()}`,
      ]
    : [];
