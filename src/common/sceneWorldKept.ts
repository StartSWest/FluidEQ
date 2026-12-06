/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether a world came back from the server whole.
 *
 * The server signs the world its own reader rebuilds from what the app sent.
 * A reader that does not know a kind of object leaves it out and signs the
 * rest, so a scene's words could reach a member's file without them and its
 * author be told nothing. The app counts what it sent against what came back,
 * and says so when any is missing.
 *
 * Counted on the JSON as it is, the way the server counts what it was sent:
 * every entry of `nodes`
 * and of each object's `children`, at any depth, whatever it holds. Pure, and
 * the app's alone: the server keeps its own count.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every entry of a world, at any depth, each handed to `visit`. */
const walk = (world: unknown, visit: (entry: unknown) => void): void => {
  if (!isRecord(world) || !Array.isArray(world.nodes)) {
    return;
  }
  // A list of its own rather than recursion: a world sent by anybody may
  // nest deeper than the stack goes.
  const pending: unknown[] = [...world.nodes];
  while (pending.length > 0) {
    const entry = pending.pop();
    visit(entry);
    if (isRecord(entry) && Array.isArray(entry.children)) {
      pending.push(...entry.children);
    }
  }
};

/** How many entries a world holds, at any depth; 0 for no world. */
export const worldEntries = (world: unknown): number => {
  let count = 0;
  walk(world, () => {
    count += 1;
  });
  return count;
};

/** Whether a world has words anywhere in it. */
export const worldHasWords = (world: unknown): boolean => {
  let found = false;
  walk(world, (entry) => {
    found ||= isRecord(entry) && entry.type === 'words';
  });
  return found;
};

/** Whether `kept` holds as many entries as `sent`: nothing left out. */
export const worldKeptWhole = (sent: unknown, kept: unknown): boolean =>
  worldEntries(kept) >= worldEntries(sent);
