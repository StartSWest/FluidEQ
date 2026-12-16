/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TConfigEdit } from './configFile';

/**
 * One MCP server in an assistant's JSON settings (`mcpServers` or
 * `servers`, by the assistant): put in or brought up to date with only the
 * keys FluidEQ writes changed, and every other key of the file and of the
 * server kept. Taken out, the server goes whole.
 *
 * A file that is not plain JSON - comments, trailing commas - is refused
 * (`format`): writing it back as JSON would drop what the member wrote in
 * it, and FluidEQ does not get to decide that.
 */

export type TJsonWhy = 'format';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The member's own indentation, so a file reads as they left it. */
const indentOf = (text: string): string | number => {
  const match = /\n([ \t]+)\S/.exec(text);
  if (!match) {
    return 2;
  }
  return match[1].startsWith('\t') ? '\t' : match[1].length;
};

const parse = (text: string): Record<string, unknown> | undefined => {
  if (text.trim() === '') {
    return {};
  }
  try {
    const value: unknown = JSON.parse(text);
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

const written = (
  before: string,
  value: Record<string, unknown>,
): TConfigEdit<TJsonWhy> => {
  const newline = before.includes('\r\n') ? '\r\n' : '\n';
  const text = `${JSON.stringify(value, null, indentOf(before)).replace(/\n/g, newline)}${newline}`;
  return { ok: true, text, changed: text !== before };
};

/**
 * The server's entry as the file holds it; nothing where it has none, or
 * where the file is not plain JSON (which writing refuses on its own).
 */
export const readJsonServer = (
  text: string,
  list: string,
  name: string,
): Record<string, unknown> | undefined => {
  const servers = parse(text)?.[list];
  const entry = isRecord(servers) ? servers[name] : undefined;
  return isRecord(entry) ? entry : undefined;
};

export const withJsonServer = (
  text: string,
  list: string,
  name: string,
  entry: Record<string, unknown>,
  /** Keys of the server that FluidEQ owns, cleared before `entry` is laid on. */
  owned: readonly string[],
): TConfigEdit<TJsonWhy> => {
  const file = parse(text);
  if (!file || (list in file && !isRecord(file[list]))) {
    return { ok: false, reason: 'format' };
  }
  const servers = isRecord(file[list]) ? file[list] : {};
  const was = isRecord(servers[name]) ? servers[name] : {};
  const kept = Object.fromEntries(
    Object.entries(was).filter(([key]) => !owned.includes(key)),
  );
  const next = {
    ...file,
    [list]: { ...servers, [name]: { ...entry, ...kept } },
  };
  // Unchanged when every key FluidEQ owns already says what it would write.
  const same = owned.every(
    (key) => JSON.stringify(was[key]) === JSON.stringify(entry[key]),
  );
  if (same && name in servers) {
    return { ok: true, text, changed: false };
  }
  return written(text, next);
};

export const withoutJsonServer = (
  text: string,
  list: string,
  name: string,
): TConfigEdit<TJsonWhy> => {
  const file = parse(text);
  if (!file) {
    return { ok: false, reason: 'format' };
  }
  const servers = file[list];
  if (!isRecord(servers) || !(name in servers)) {
    return { ok: true, text, changed: false };
  }
  const { [name]: _gone, ...rest } = servers;
  return written(text, { ...file, [list]: rest });
};

/**
 * A list of strings at `keys` in an assistant's JSON settings - Claude
 * Code's `permissions.allow`, Cursor's `mcpAllowlist` - found, or made on
 * the way where `make`. `absent` where a key is missing and none is made;
 * `format` where a step is not what it must be (a list that is a string),
 * never guessed at. The objects are the file's own: changing them changes
 * what is written back.
 */
const listAt = (
  file: Record<string, unknown>,
  keys: readonly string[],
  make: boolean,
): unknown[] | 'absent' | 'format' => {
  const step = (
    node: Record<string, unknown>,
    at: number,
  ): unknown[] | 'absent' | 'format' => {
    const key = keys[at];
    const last = at === keys.length - 1;
    if (!(key in node)) {
      if (!make) {
        return 'absent';
      }
      node[key] = last ? [] : {};
    }
    const next = node[key];
    if (last) {
      return Array.isArray(next) ? next : 'format';
    }
    return isRecord(next) ? step(next, at + 1) : 'format';
  };
  return keys.length === 0 ? 'format' : step(file, 0);
};

/** An edit that found no list where none may be made: left as it is. */
export type TJsonListEdit =
  | TConfigEdit<TJsonWhy>
  | { ok: true; text: string; changed: false; absent: true };

/**
 * The file with `item` in the list at `keys`, once, every other item and
 * key kept in its place. Where `make` is false a missing list stays
 * missing (`absent`): one the member keeps elsewhere when the file has
 * none, as Cursor keeps its allowlist in its app.
 */
export const withJsonListItem = (
  text: string,
  keys: readonly string[],
  item: string,
  make: boolean,
): TJsonListEdit => {
  const file = parse(text);
  if (!file) {
    return { ok: false, reason: 'format' };
  }
  const list = listAt(file, keys, make);
  if (list === 'format') {
    return { ok: false, reason: 'format' };
  }
  if (list === 'absent') {
    return { ok: true, text, changed: false, absent: true };
  }
  if (list.includes(item)) {
    return { ok: true, text, changed: false };
  }
  list.push(item);
  return written(text, file);
};

/**
 * The file without `item` in the list at `keys`; unchanged where it is not
 * there. Where `prune`, a list it leaves empty goes, and each object above
 * it that it leaves empty: for settings where an empty list and none say
 * the same, so a file FluidEQ made a list in reads as it did.
 */
export const withoutJsonListItem = (
  text: string,
  keys: readonly string[],
  item: string,
  prune: boolean,
): TConfigEdit<TJsonWhy> => {
  const file = parse(text);
  if (!file) {
    return { ok: false, reason: 'format' };
  }
  const list = listAt(file, keys, false);
  if (typeof list === 'string' || !list.includes(item)) {
    return { ok: true, text, changed: false };
  }
  const kept = list.filter((each) => each !== item);
  list.splice(0, list.length, ...kept);
  if (prune && kept.length === 0) {
    // From the list up: each step left empty goes from the one above it.
    const chain = keys
      .slice(0, -1)
      .reduce<Record<string, unknown>[]>(
        (holders, key) => [
          ...holders,
          holders[holders.length - 1][key] as Record<string, unknown>,
        ],
        [file],
      );
    keys
      .map((key, at) => ({ key, holder: chain[at] }))
      .reverse()
      .every(({ key, holder }) => {
        const value = holder[key];
        const empty = Array.isArray(value)
          ? value.length === 0
          : isRecord(value) && Object.keys(value).length === 0;
        if (empty) {
          delete holder[key];
        }
        return empty;
      });
  }
  return written(text, file);
};
