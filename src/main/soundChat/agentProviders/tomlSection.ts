/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * One MCP server in a Codex `config.toml`, put in, brought up to date or
 * taken out by its own lines alone, so every other line of the member's
 * file - their comments, their other servers, the order they keep - comes
 * back byte for byte.
 *
 * Only the address and the key are FluidEQ's: anything else the member set
 * on the server (a tool's approval, a timeout, `enabled`) is kept when they
 * change. Taken out, the server goes whole.
 *
 * Not a TOML parser, on purpose: a parser that writes the file back loses
 * the comments and the layout. What this cannot read as plainly the
 * server's own tables it refuses (`foreign`) rather than guess at.
 */

import type { IEntrySeen } from './agentSetup';

const HEADER = /^\s*\[/;
const BLANK_OR_COMMENT = /^\s*(?:#.*)?$/;
/** The keys FluidEQ writes, and the one that would fight its header. */
const OURS =
  /^\s*(?:url|http_headers|bearer_token_env_var|default_tools_approval_mode)\s*=/;

const escaped = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The name bare or quoted, as TOML allows a key to be written. */
const keyOf = (name: string) =>
  `(?:${escaped(name)}|"${escaped(name)}"|'${escaped(name)}')`;

export type TTomlEdit =
  | { ok: true; text: string; changed: boolean }
  | { ok: false; reason: 'foreign' };

interface IBlock {
  from: number;
  /** One past its last line: comments and blanks after it are the next table's. */
  to: number;
  /** '' for the server's own table, else what follows it: '.http_headers', '.tools.x'. */
  sub: string;
}

const read = (text: string) => ({
  newline: text.includes('\r\n') ? '\r\n' : '\n',
  lines: text.length === 0 ? [] : text.replace(/\r?\n$/, '').split(/\r?\n/),
});

const scan = (lines: readonly string[], name: string) => {
  const key = keyOf(name);
  const own = new RegExp(
    `^\\s*\\[\\s*mcp_servers\\s*\\.\\s*${key}\\s*((?:\\.[^\\]]*)?)\\]\\s*(?:#.*)?$`,
  );
  const rootDotted = new RegExp(`^\\s*mcp_servers\\s*\\.\\s*${key}\\s*[.=]`);
  const rootInline = /^\s*mcp_servers\s*=/;
  const inServers = new RegExp(`^\\s*${key}\\s*[.=]`);
  const blocks: IBlock[] = [];
  let foreign = false;
  let table: 'root' | 'servers' | 'other' = 'root';
  lines.forEach((line, index) => {
    if (HEADER.test(line)) {
      const match = own.exec(line);
      if (match) {
        const next = lines.findIndex(
          (later, at) => at > index && HEADER.test(later),
        );
        let to = next < 0 ? lines.length : next;
        while (to > index + 1 && BLANK_OR_COMMENT.test(lines[to - 1])) {
          to -= 1;
        }
        blocks.push({ from: index, to, sub: match[1].replace(/\s+/g, '') });
        table = 'other';
      } else {
        table = /^\s*\[\s*mcp_servers\s*\]/.test(line) ? 'servers' : 'other';
      }
      return;
    }
    if (
      (table === 'root' &&
        (rootDotted.test(line) ||
          (rootInline.test(line) && line.includes(name)))) ||
      (table === 'servers' && inServers.test(line))
    ) {
      foreign = true;
    }
  });
  return { blocks, foreign };
};

const blockAt = (blocks: readonly IBlock[], index: number) =>
  blocks.find(({ from, to }) => index >= from && index < to);

/**
 * The lines without the `gone` blocks, and no doubled blank where one was
 * taken out from between two.
 */
const cut = (lines: readonly string[], gone: readonly IBlock[]) => {
  const out: string[] = [];
  lines.forEach((line, index) => {
    if (blockAt(gone, index)) {
      return;
    }
    const justAfter = gone.some(({ to }) => to === index);
    if (
      justAfter &&
      line.trim() === '' &&
      (out.length === 0 || out[out.length - 1].trim() === '')
    ) {
      return;
    }
    out.push(line);
  });
  while (out.length > 0 && out[out.length - 1].trim() === '') {
    out.pop();
  }
  return out;
};

const join = (lines: readonly string[], newline: string) =>
  lines.length > 0 ? `${lines.join(newline)}${newline}` : '';

/** A TOML string as written: "basic" (JSON's own escapes) or 'literal'. */
const tomlString = (raw: string): string | undefined => {
  const value = raw.trim();
  if (/^'[^']*'$/.test(value)) {
    return value.slice(1, -1);
  }
  if (/^"(?:[^"\\]|\\.)*"$/.test(value)) {
    try {
      const read: unknown = JSON.parse(value);
      return typeof read === 'string' ? read : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
};

/** `key = "value"`, the key bare or quoted; nothing for any other line. */
const PAIR =
  /^\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|([A-Za-z0-9_-]+))\s*=\s*("(?:[^"\\]|\\.)*"|'[^']*')\s*$/;

/** The pairs of an inline table's inside; undefined when one is not plain. */
const inlinePairs = (inside: string): Record<string, string> | undefined => {
  const pairs: Record<string, string> = {};
  const parts = inside.trim() === '' ? [] : inside.split(',');
  const plain = parts.every((part) => {
    const match = PAIR.exec(part);
    const value = match ? tomlString(match[4]) : undefined;
    if (!match || value === undefined) {
      return false;
    }
    pairs[match[1] ?? match[2] ?? match[3]] = value;
    return true;
  });
  return plain ? pairs : undefined;
};

/**
 * The server's address and headers as its tables say them, for
 * `agentSetup.ts` to tell FluidEQ's own entry from one changed by hand;
 * nothing where it has no table. What this does not read plainly comes
 * back as no address, which reads as changed by hand.
 */
export const readTomlServer = (
  text: string,
  name: string,
): IEntrySeen | undefined => {
  const { lines } = read(text);
  const { blocks, foreign } = scan(lines, name);
  const main = blocks.find(({ sub }) => sub === '');
  if (!main) {
    return foreign ? {} : undefined;
  }
  let url: string | undefined;
  let headers: Record<string, string> | undefined;
  const rest: Record<string, unknown> = {};
  lines.slice(main.from + 1, main.to).forEach((line) => {
    const bare = line.replace(/\s+#[^"']*$/, '');
    const address = /^\s*url\s*=\s*(.+)$/.exec(bare);
    const inline = /^\s*http_headers\s*=\s*\{(.*)\}\s*$/.exec(bare);
    if (address) {
      url = tomlString(address[1]);
    } else if (inline) {
      headers = inlinePairs(inline[1]);
    } else if (/^\s*bearer_token_env_var\s*=/.test(bare)) {
      rest.bearer_token_env_var = true;
    }
  });
  const table = blocks.find(({ sub }) => sub === '.http_headers');
  if (table) {
    headers = inlinePairs(
      lines
        .slice(table.from + 1, table.to)
        .filter((line) => !BLANK_OR_COMMENT.test(line))
        .join(','),
    );
  }
  return { url, headers, rest };
};

/** The file without the server, all of its tables. */
export const withoutTomlServer = (text: string, name: string): TTomlEdit => {
  const { newline, lines } = read(text);
  const { blocks, foreign } = scan(lines, name);
  if (foreign) {
    return { ok: false, reason: 'foreign' };
  }
  if (blocks.length === 0) {
    return { ok: true, text, changed: false };
  }
  return { ok: true, text: join(cut(lines, blocks), newline), changed: true };
};

/**
 * The file with the server's address and key set to `table` (its header,
 * then its `url` and `http_headers` lines): in its own table where it has
 * one, every other key of that table kept; a table of headers it had of
 * its own goes, since `http_headers` says them now. With no table of its
 * own it is added at the end.
 */
export const withTomlServer = (
  text: string,
  name: string,
  table: readonly string[],
): TTomlEdit => {
  const { newline, lines } = read(text);
  const { blocks, foreign } = scan(lines, name);
  if (foreign) {
    return { ok: false, reason: 'foreign' };
  }
  const main = blocks.find(({ sub }) => sub === '');
  const headers = blocks.filter(({ sub }) => sub === '.http_headers');
  let next: string[];
  if (main) {
    const kept = cut(lines, headers);
    // `cut` keeps indexes before the main table; find it again by its header.
    const at = kept.indexOf(lines[main.from]);
    const end = at + (main.to - main.from);
    next = [
      ...kept.slice(0, at),
      ...table,
      ...kept.slice(at + 1, end).filter((line) => !OURS.test(line)),
      ...kept.slice(end),
    ];
  } else {
    const kept = cut(lines, headers);
    next = kept.length > 0 ? [...kept, '', ...table] : [...table];
  }
  const written = join(next, newline);
  return { ok: true, text: written, changed: written !== text };
};
