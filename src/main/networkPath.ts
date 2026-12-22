/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';

/**
 * A path on another machine, told by its text alone.
 *
 * Asking Windows anything about a share waits on that machine, for some
 * twenty seconds when nobody answers, so a path that did not come from the
 * member's own picker is judged here, by its spelling, before the disk is
 * asked about it.
 */

/** `\\?\C:\...` or `\\.\C:\...`: a drive of this computer, spelled at length. */
const LOCAL_DEVICE = /^\\\\[?.]\\[A-Za-z]:(?:\\|$)/;

/**
 * Two leading separators are the whole signature of a share, in every
 * spelling Windows takes: `\\host\share`, `//host/share`, and the device
 * spellings that reach one, `\\?\UNC\...`, `\\.\UNC\...` and
 * `\\?\GLOBALROOT\...`. Only a drive letter behind `\\?\` or `\\.\` is local.
 */
export const isNetworkPath = (value: string): boolean => {
  const normalized = value.replace(/\//g, '\\');
  return normalized.startsWith('\\\\') && !LOCAL_DEVICE.test(normalized);
};

const rootOf = (value: string) => path.parse(value).root.toLowerCase();

/**
 * Whether `target`, read from `home`, is on a share `home` is not on. A
 * project the member keeps on their own network drive still reaches itself.
 */
export const leavesForNetwork = (home: string, target: string): boolean => {
  const at = path.resolve(home, target);
  return isNetworkPath(at) && rootOf(at) !== rootOf(path.resolve(home));
};
