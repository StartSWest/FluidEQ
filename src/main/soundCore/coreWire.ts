/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import path from 'path';
import type { IHotKey } from '../../common/engineKey';

/**
 * What main and the sound core say to each other: one JSON object a line,
 * each way, on `\\.\pipe\FluidEQ-Core-<key>` (`native/core`). Main sends
 * the quit recipe whenever its engine folder changes; the core says hello
 * once main has connected, and `owner` when it takes the engine's line up
 * after another FluidEQ let it go. Main asks for a key to be held
 * system-wide under a name; the core answers each ask, and says each press.
 */

/**
 * `resetEngineForQuit` as data, for a core that has to do it after main has
 * gone (`engineQuitReset.ts`, `quit_recipe.h`).
 */
export interface IQuitRecipe {
  configDir: string;
  rootName: string;
  rootText: string;
  removeNames: string[];
  /** Every per-output file whose name is one of these and an endpoint id. */
  removePrefixes: string[];
}

export type TCoreEvent =
  | {
      type: 'hello';
      pid: number;
      ownerPipe: boolean;
      /** Whether this core holds keys; one built before it could says nothing. */
      keys: boolean;
    }
  | { type: 'owner' }
  | { type: 'key'; name: string; held: boolean }
  | { type: 'pressed'; name: string };

/**
 * A key held under `name` in place of whatever that name held; none lets it
 * go. The core answers with a `key` event for the same name.
 */
export const keyLine = (name: string, hotKey: IHotKey | undefined): string =>
  `${JSON.stringify({
    type: 'key',
    name,
    modifiers: hotKey?.modifiers ?? 0,
    key: hotKey?.key ?? 0,
  })}\n`;

/** None while this run has written no engine folder: a quit undoes nothing. */
export const recipeLine = (recipe: IQuitRecipe | undefined): string =>
  `${JSON.stringify(recipe ? { type: 'recipe', recipe } : { type: 'recipe' })}\n`;

/** A line from the core; undefined for anything that is not one of its words. */
export const readCoreLine = (line: string): TCoreEvent | undefined => {
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (typeof message !== 'object' || message === null) {
    return undefined;
  }
  const record = message as Record<string, unknown>;
  if (
    record.type === 'hello' &&
    typeof record.pid === 'number' &&
    Number.isInteger(record.pid) &&
    typeof record.ownerPipe === 'boolean'
  ) {
    return {
      type: 'hello',
      pid: record.pid,
      ownerPipe: record.ownerPipe,
      keys: record.keys === true,
    };
  }
  if (record.type === 'owner') {
    return { type: 'owner' };
  }
  if (
    record.type === 'key' &&
    typeof record.name === 'string' &&
    typeof record.held === 'boolean'
  ) {
    return { type: 'key', name: record.name, held: record.held };
  }
  if (record.type === 'pressed' && typeof record.name === 'string') {
    return { type: 'pressed', name: record.name };
  }
  return undefined;
};

/**
 * One core per FluidEQ data folder: the installed app, `pnpm dev` and a copy
 * run beside them each keep their own. Letters and digits only (`is_key` in
 * the core's `main.cpp`).
 */
export const soundCoreKey = (userDataDir: string): string =>
  createHash('sha256')
    .update(path.resolve(userDataDir).toLowerCase())
    .digest('hex')
    .slice(0, 32);

export const soundCorePipe = (key: string): string =>
  `\\\\.\\pipe\\FluidEQ-Core-${key}`;
