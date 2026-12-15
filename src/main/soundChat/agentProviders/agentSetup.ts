/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IMcpReply } from '../../studioAgent/mcpProtocol';

/**
 * Which FluidEQ wrote an AI assistant's entry for the sound server, and
 * whether it still says what FluidEQ would write (Ivan, 2026-12-15: "this
 * needs to check and version the idea so if it detects an old version of
 * the mcp is on it, offer to update").
 *
 * The tools and the instructions are not in the entry: the door serves
 * them live, so an assistant has the newest in its next conversation. What
 * the entry holds - the address, the key and how they are sent - is what
 * can go out of date, so it carries the setup's version, as one more of the
 * headers every assistant's settings document for a server
 * (`X-FluidEQ-Setup: 2`). The door reads it on each request.
 *
 * - 1: the entries of 2026-12-15 afternoon, before the header.
 * - 2: the header itself.
 */

export const SOUND_SETUP_HEADER = 'X-FluidEQ-Setup';
export const SOUND_SETUP_VERSION = 2;

/** The headers FluidEQ writes on its entry, key and setup. */
export const setupHeaders = (key: string): Record<string, string> => ({
  Authorization: `Bearer ${key}`,
  [SOUND_SETUP_HEADER]: String(SOUND_SETUP_VERSION),
});

/** The version a header says; an entry with none is the first. */
export const setupVersionOf = (value: unknown): number => {
  const said = typeof value === 'string' ? Number(value.trim()) : NaN;
  return Number.isInteger(said) && said > 0 ? said : 1;
};

/** Where the door listens, as FluidEQ writes it: any port it moved to. */
const OUR_URL = /^http:\/\/127\.0\.0\.1:\d{1,5}\/mcp$/;
const OUR_BEARER = /^Bearer \S+$/;
const OUR_HEADERS = ['authorization', SOUND_SETUP_HEADER.toLowerCase()];

/** An entry as found in the assistant's settings, FluidEQ's keys only. */
export interface IEntrySeen {
  url?: unknown;
  headers?: unknown;
  /** Its other keys FluidEQ writes, as found (Copilot's `type`). */
  rest?: Record<string, unknown>;
}

/**
 * - `current`: what FluidEQ writes now.
 * - `moved`: FluidEQ's own, at an older address or key (the port moved, a
 *   new key was made): brought up to date without a word.
 * - `old`: FluidEQ's own, from an older setup: rewritten, and the line says
 *   it was updated.
 * - `edited`: not what any FluidEQ writes - changed by hand: left alone
 *   until the member presses Update.
 */
export type TEntryKind = 'absent' | 'current' | 'moved' | 'old' | 'edited';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sorted = (value: Record<string, unknown>) =>
  JSON.stringify(
    Object.keys(value)
      .sort()
      .map((key) => [key, value[key]]),
  );

export const entryKind = (
  seen: IEntrySeen | undefined,
  at: { url: string; key: string },
  /** What FluidEQ writes in `rest`. */
  rest: Record<string, unknown> = {},
): TEntryKind => {
  if (!seen) {
    return 'absent';
  }
  const { url, headers } = seen;
  if (
    typeof url !== 'string' ||
    !OUR_URL.test(url) ||
    !isRecord(headers) ||
    sorted(seen.rest ?? {}) !== sorted(rest)
  ) {
    return 'edited';
  }
  const named = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  if (
    Object.keys(named).some((name) => !OUR_HEADERS.includes(name)) ||
    typeof named.authorization !== 'string' ||
    !OUR_BEARER.test(named.authorization)
  ) {
    return 'edited';
  }
  if (
    setupVersionOf(named[SOUND_SETUP_HEADER.toLowerCase()]) !==
    SOUND_SETUP_VERSION
  ) {
    return 'old';
  }
  return url === at.url && named.authorization === `Bearer ${at.key}`
    ? 'current'
    : 'moved';
};

/**
 * Said to an assistant whose conversation began on an older setup, or on
 * one written by hand: what it reads is the newest anyway, and only a new
 * conversation has the entry FluidEQ wrote since. Worded for both, since a
 * first-setup entry and a hand-made one look alike (neither has the header).
 */
export const OLD_SETUP_NOTE =
  '\n\nThis conversation connected with an older FluidEQ setup. FluidEQ keeps the setup up to date by itself, and a new conversation uses the newest. Everything here works; if a tool is missing or refused, tell the member to start a new conversation.';

/** The door's answer to `initialize`, with the note where the setup is old. */
export const withSetupNote = (
  reply: IMcpReply,
  header: string | string[] | undefined,
): IMcpReply => {
  const said = Array.isArray(header) ? header[0] : header;
  const result = reply.body?.result;
  if (
    setupVersionOf(said) >= SOUND_SETUP_VERSION ||
    !isRecord(result) ||
    typeof result.instructions !== 'string'
  ) {
    return reply;
  }
  return {
    ...reply,
    body: {
      ...reply.body,
      result: {
        ...result,
        instructions: `${result.instructions}${OLD_SETUP_NOTE}`,
      },
    },
  };
};
