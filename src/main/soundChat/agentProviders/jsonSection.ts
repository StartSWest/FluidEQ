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
