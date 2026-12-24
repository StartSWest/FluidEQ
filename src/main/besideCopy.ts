/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A second development copy, run beside the FluidEQ somebody is using.
 *
 * One FluidEQ at a time is the rule (`onlyCopy.ts`), because two copies write
 * the same engine configuration and adopt each other's writes. A checkout
 * that only has to be LOOKED at beside the real one — a drawing change, a
 * layout — can run all the same, as long as it can reach nothing the first
 * copy owns. Started with `node .erb/scripts/dev.cjs --beside`, it has:
 *
 * - its own renderer port and DevTools port (`dev.cjs`, `launchSwitches.ts`);
 * - its own data folder (`dev-main.cjs`), so its own Electron lock, state,
 *   logs and caches, and no account: it starts signed out;
 * - both engines' configuration folders inside that data folder
 *   (`registry.ts`), so every write the app makes for an engine, the quit
 *   reset included, lands where no engine reads;
 * - no setup helper command, pressed or automatic (`engineSetup.ts`), so it
 *   can raise no Windows prompt, restart no audio and move no effect;
 * - no engine owner pipe (`main.ts`): the first copy holds it.
 *
 * It still reads the real engine's statuses and Windows' device list, and
 * its live picture is the loopback capture, so what it draws is the sound the
 * first copy is playing. Nothing it shows about an engine setting is what is
 * heard. Development only: a packaged build compiles `NODE_ENV` to
 * `production`, and the answer is then false whatever the environment says.
 *
 * WITH `FLUIDEQ_BESIDE_ENGINE=1` it is the one FluidEQ open, only with a data
 * folder of its own: its filters are heard, so the FluidEQ Engine is its own
 * too. It holds the owner pipe, writes where the engine reads, and installs
 * the engine it brings. It takes the lock every FluidEQ takes (`onlyCopy.ts`),
 * so the other one is never open with it. Equalizer APO's folder and the
 * links stay the other's.
 */

/** The answer for a given environment; apart for the test. */
export const besideCopyAsked = (
  nodeEnv: string | undefined,
  flag: string | undefined,
): boolean => nodeEnv === 'development' && flag === '1';

export const isBesideCopy = (): boolean =>
  besideCopyAsked(process.env.NODE_ENV, process.env.FLUIDEQ_BESIDE);

/** Whether the engine is another FluidEQ's, and this copy must not touch it. */
export const leavesEngineAlone = (): boolean =>
  isBesideCopy() && process.env.FLUIDEQ_BESIDE_ENGINE !== '1';

/** The first copy's is 9222 (`launchSwitches.ts`). */
export const BESIDE_DEVTOOLS_PORT = '9223';

/** Why a setup helper command did not run, for the log and the card. */
export const BESIDE_SETUP_REFUSAL =
  'This copy runs beside another FluidEQ and leaves the audio engine alone.';
