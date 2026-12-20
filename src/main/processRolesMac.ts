/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TProcessRole } from './processRoles';

/**
 * The programs FluidEQ starts on a Mac, by the name the system gives each,
 * lower-cased (`EXECUTABLE_ROLES`). None of them carries Windows' `.exe`, so
 * neither list can ever name one of the other's.
 *
 * `perl` is macOS's own, and FluidEQ runs exactly one: the host of the
 * now-playing reader (`systemMediaMac.ts`).
 */
export const MAC_EXECUTABLE_ROLES: Readonly<Record<string, TProcessRole>> = {
  'fluideq-engine': 'systemEngine',
  'fluideq-dsp': 'engine',
  'fluideq-lan-playback': 'sharePlayback',
  'fluideq-volume': 'volume',
  'fluideq-games': 'games',
  'fluideq-meter': 'meter',
  perl: 'mediaWatch',
  chrome_crashpad_handler: 'crashReporter',
  claude: 'studioChat',
};

/**
 * macOS's own tools, run for a moment of work and counted in the row of
 * whichever process ran them (`OWN_TOOLS`): the media broadcast's script, the
 * updater's unpacking and signature checks, a shell.
 */
export const MAC_OWN_TOOLS: readonly string[] = [
  'osascript',
  'plutil',
  'ditto',
  'codesign',
  'spctl',
  'sh',
  'bash',
  'zsh',
];
