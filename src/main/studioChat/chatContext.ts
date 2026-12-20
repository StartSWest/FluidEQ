/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { randomUUID } from 'crypto';
import {
  STUDIO_CHAT_CONTEXT_PIECES,
  type IStudioChatContextPart,
  type IStudioChatContextPiece,
  type TStudioChatContextPiece,
} from '../../common/studioChatContext';

/**
 * What fills a chat's context window, asked of the chat's own Claude Code
 * (`get_context_usage`, the Agent SDK's `getContextUsage()`): no model is
 * called and no tokens are spent. Measured on 2.1.336: a quarter of a
 * second in the middle of a reply, 14 ms after one.
 *
 * Read as untrusted like the rest of the stream: an answer that is not what
 * this expects reads as one that says nothing.
 */

/** What Claude Code says fills the window; no parts when it does not say. */
export interface IChatFilling {
  used: number;
  window?: number;
  parts: IStudioChatContextPart[];
}

/**
 * The request ids FluidEQ gives these asks: an answer is taken only to one
 * of them.
 */
const CONTEXT_REQUEST = 'fluideq-context-';

/** A part's own list is read at a glance: the largest few. */
const MOST_INSIDE = 6;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const recordsOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : 0;

const words = (value: unknown) =>
  typeof value === 'string' ? value.trim().slice(0, 80) : '';

/** Claude Code's ask for what fills the window, as a line of its input. */
export const contextRequestLine = () =>
  `${JSON.stringify({
    type: 'control_request',
    request_id: `${CONTEXT_REQUEST}${randomUUID()}`,
    request: { subtype: 'get_context_usage' },
  })}\n`;

const largestFirst = (pieces: IStudioChatContextPiece[]) =>
  pieces
    .filter(({ tokens }) => tokens > 0)
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, MOST_INSIDE);

/** A conversation by who put what in it. */
const conversationOf = (raw: unknown): IStudioChatContextPiece[] => {
  if (!isRecord(raw)) {
    return [];
  }
  const tokens: Record<TStudioChatContextPiece, number> = {
    mine: count(raw.userMessageTokens),
    answers: count(raw.assistantMessageTokens),
    calls: count(raw.toolCallTokens),
    results: count(raw.toolResultTokens),
    added: count(raw.attachmentTokens),
    rest: count(raw.redirectedContextTokens) + count(raw.unattributedTokens),
  };
  // The rest stands last whatever its size: it names nothing by itself.
  const { rest, ...named } = tokens;
  return [
    ...largestFirst(
      STUDIO_CHAT_CONTEXT_PIECES.flatMap((id) =>
        id === 'rest' ? [] : [{ id, tokens: named[id] }],
      ),
    ),
    ...(rest > 0 ? [{ id: 'rest' as const, tokens: rest }] : []),
  ];
};

/** The tools in the window, by the server they come from. */
const serversOf = (raw: unknown): IStudioChatContextPiece[] => {
  const byServer = new Map<string, number>();
  recordsOf(raw).forEach((tool) => {
    const server = words(tool.serverName);
    // One that is not loaded takes no room until it is used.
    if (server && tool.isLoaded !== false) {
      byServer.set(server, (byServer.get(server) ?? 0) + count(tool.tokens));
    }
  });
  return largestFirst(
    [...byServer].map(([name, tokens]) => ({ name, tokens })),
  );
};

/** The instruction files read into it, by their own names. */
const filesOf = (raw: unknown): IStudioChatContextPiece[] =>
  largestFirst(
    recordsOf(raw).map((file) => ({
      name: words(
        typeof file.path === 'string' ? file.path.split(/[\\/]/).pop() : '',
      ),
      tokens: count(file.tokens),
    })),
  ).filter(({ name }) => name);

/** The names a Claude Code before it gave its categories ids had for them. */
const NOT_FILLING = /^(free space|autocompact buffer|compact buffer)$/i;

/** Whether a category takes room now: not the room left, nor what waits. */
const fills = (category: Record<string, unknown>) =>
  typeof category.kind === 'string'
    ? category.kind === 'used'
    : category.isDeferred !== true && !NOT_FILLING.test(words(category.name));

const idOf = (category: Record<string, unknown>) =>
  words(category.id) ||
  words(category.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');

const partsOf = (answer: Record<string, unknown>): IStudioChatContextPart[] => {
  const inside: Record<string, IStudioChatContextPiece[]> = {
    messages: conversationOf(answer.messageBreakdown),
    mcp_tools: serversOf(answer.mcpTools),
    memory_files: filesOf(answer.memoryFiles),
  };
  return recordsOf(answer.categories)
    .filter(fills)
    .map((category) => {
      const id = idOf(category);
      const pieces = inside[id] ?? [];
      return {
        id,
        name: words(category.name),
        tokens: count(category.tokens),
        // One piece is the whole of it, said twice.
        ...(pieces.length > 1 ? { inside: pieces } : {}),
      };
    })
    .filter(({ id, tokens }) => id && tokens > 0)
    .sort((a, b) => b.tokens - a.tokens);
};

/**
 * Claude Code's answer to one of FluidEQ's own asks; undefined for any
 * other line. One that refuses the question, or answers it in a shape this
 * does not know, is an answer with no parts.
 */
export const readContextLine = (line: string): IChatFilling | undefined => {
  if (!line.includes(CONTEXT_REQUEST)) {
    return undefined;
  }
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (
    !isRecord(message) ||
    message.type !== 'control_response' ||
    !isRecord(message.response) ||
    typeof message.response.request_id !== 'string' ||
    !message.response.request_id.startsWith(CONTEXT_REQUEST)
  ) {
    return undefined;
  }
  const answer = message.response.response;
  if (message.response.subtype !== 'success' || !isRecord(answer)) {
    return { used: 0, parts: [] };
  }
  const window = count(answer.rawMaxTokens) || count(answer.maxTokens);
  return {
    used: count(answer.totalTokens),
    ...(window > 0 ? { window } : {}),
    parts: partsOf(answer),
  };
};

const readPiece = (raw: unknown): IStudioChatContextPiece[] => {
  if (!isRecord(raw) || count(raw.tokens) === 0) {
    return [];
  }
  const id = STUDIO_CHAT_CONTEXT_PIECES.find((known) => known === raw.id);
  const name = words(raw.name);
  return id || name
    ? [
        {
          ...(id ? { id } : {}),
          ...(name ? { name } : {}),
          tokens: count(raw.tokens),
        },
      ]
    : [];
};

/** The parts as kept in a chat's file, or undefined where none are. */
export const readContextParts = (
  raw: unknown,
): IStudioChatContextPart[] | undefined =>
  Array.isArray(raw)
    ? recordsOf(raw).flatMap((part) => {
        const id = words(part.id);
        const tokens = count(part.tokens);
        const inside = Array.isArray(part.inside)
          ? part.inside.flatMap(readPiece)
          : [];
        return id && tokens > 0
          ? [
              {
                id,
                name: words(part.name),
                tokens,
                ...(inside.length > 0 ? { inside } : {}),
              },
            ]
          : [];
      })
    : undefined;

/**
 * The asks out, one a chat: a second while one is out is that one, and each
 * settles when its answer is in or its Claude Code has ended without one.
 */
export const createContextAsks = () => {
  const out = new Map<string, { answer: Promise<void>; settle: () => void }>();
  return {
    ask: (
      projectId: string,
      process: { write(text: string): void },
    ): Promise<void> => {
      const waiting = out.get(projectId);
      if (waiting) {
        return waiting.answer;
      }
      let settle: () => void = () => undefined;
      const answer = new Promise<void>((resolve) => {
        settle = resolve;
      });
      out.set(projectId, { answer, settle });
      process.write(contextRequestLine());
      return answer;
    },
    settled: (projectId: string) => {
      const waiting = out.get(projectId);
      out.delete(projectId);
      waiting?.settle();
    },
  };
};
