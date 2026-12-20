/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What fills a chat's context window (Ivan, 2026-12-11: "all chats needs to
 * show what is filling the context from official claude sdk"): Claude Code's
 * own answer to `get_context_usage`, read into the chat's context.
 */

import type { IStudioChatContext } from '../../../common/studioChatContext';
import {
  contextRequestLine,
  createContextAsks,
  readContextLine,
} from '../../../main/studioChat/chatContext';
import createChatUsage, {
  readChatContext,
  readUsageLine,
} from '../../../main/studioChat/chatUsage';

const askedId = (): string =>
  (JSON.parse(contextRequestLine()) as { request_id: string }).request_id;

/** Claude Code 2.1.336's answer for a tuning chat, with a deferred server. */
const answer = (requestId: string, subtype = 'success') =>
  JSON.stringify({
    type: 'control_response',
    response: {
      subtype,
      request_id: requestId,
      response: {
        categories: [
          {
            id: 'system_prompt',
            name: 'System prompt',
            tokens: 4896,
            kind: 'used',
          },
          { id: 'mcp_tools', name: 'MCP tools', tokens: 900, kind: 'used' },
          { name: 'MCP tools (deferred)', tokens: 8000, isDeferred: true },
          {
            id: 'memory_files',
            name: 'Memory files',
            tokens: 1208,
            kind: 'used',
          },
          { id: 'messages', name: 'Messages', tokens: 39767, kind: 'used' },
          {
            id: 'autocompact_buffer',
            name: 'Autocompact buffer',
            tokens: 33000,
            kind: 'buffer',
          },
          { name: 'Free space', tokens: 919984 },
        ],
        totalTokens: 46771,
        maxTokens: 1000000,
        rawMaxTokens: 1000000,
        memoryFiles: [
          { path: 'C:\\Users\\me\\.claude\\CLAUDE.md', tokens: 1208 },
        ],
        mcpTools: [
          {
            name: 'try_draft',
            serverName: 'fluideq',
            tokens: 600,
            isLoaded: true,
          },
          { name: 'read_sound', serverName: 'fluideq', tokens: 200 },
          { name: 'click', serverName: 'browser', tokens: 100 },
          { name: 'late', serverName: 'asleep', tokens: 5000, isLoaded: false },
        ],
        messageBreakdown: {
          toolCallTokens: 2449,
          toolResultTokens: 14352,
          attachmentTokens: 13552,
          assistantMessageTokens: 4449,
          userMessageTokens: 58,
          redirectedContextTokens: 0,
          unattributedTokens: 4907,
        },
      },
    },
  });

describe('what fills the window, as Claude Code says it', () => {
  it('asks for it as the Agent SDK does, each ask its own', () => {
    expect(JSON.parse(contextRequestLine())).toMatchObject({
      type: 'control_request',
      request: { subtype: 'get_context_usage' },
    });
    expect(askedId()).not.toBe(askedId());
  });

  it('reads what takes room, largest first, and not what waits or is free', () => {
    const filling = readContextLine(answer(askedId()));
    expect(filling).toMatchObject({ used: 46771, window: 1000000 });
    expect(filling?.parts.map(({ id, tokens }) => [id, tokens])).toEqual([
      ['messages', 39767],
      ['system_prompt', 4896],
      ['memory_files', 1208],
      ['mcp_tools', 900],
    ]);
  });

  it('says who put what in the conversation, and which servers are in', () => {
    const parts = readContextLine(answer(askedId()))?.parts ?? [];
    const inside = (id: string) => parts.find((part) => part.id === id)?.inside;
    expect(inside('messages')).toEqual([
      { id: 'results', tokens: 14352 },
      { id: 'added', tokens: 13552 },
      { id: 'answers', tokens: 4449 },
      { id: 'calls', tokens: 2449 },
      { id: 'mine', tokens: 58 },
      { id: 'rest', tokens: 4907 },
    ]);
    // One not loaded takes no room; a lone file is the part itself.
    expect(inside('mcp_tools')).toEqual([
      { name: 'fluideq', tokens: 800 },
      { name: 'browser', tokens: 100 },
    ]);
    expect(inside('memory_files')).toBeUndefined();
  });

  it('takes no answer it did not ask for', () => {
    expect(readContextLine(answer('somebody-elses'))).toBeUndefined();
    expect(readContextLine(answer(`other-${askedId()}`))).toBeUndefined();
  });

  it('reads a refusal as an answer that says nothing', () => {
    expect(readContextLine(answer(askedId(), 'error'))?.parts).toEqual([]);
  });
});

describe("a chat's context", () => {
  const chat = () => {
    let context: IStudioChatContext | undefined;
    const save = jest.fn();
    const usage = createChatUsage({
      contextOf: () => context,
      setContext: (_id, next) => {
        context = next;
      },
      saveContext: save,
      send: () => undefined,
    });
    return {
      save,
      now: () => context,
      hear: (line: string) =>
        readUsageLine(line).forEach((use) => usage.note('p', use)),
    };
  };
  const message = (tokens: number) =>
    JSON.stringify({
      type: 'assistant',
      message: { model: 'claude', usage: { input_tokens: tokens } },
    });

  it('has its window and its parts from the answer, kept with the chat', () => {
    const { hear, now, save } = chat();
    hear(message(21000));
    expect(now()).toEqual({ used: 21000 });
    hear(answer(askedId()));
    expect(now()).toMatchObject({ used: 46771, window: 1000000 });
    expect(now()?.parts).toHaveLength(4);
    expect(now()?.behind).toBeUndefined();
    expect(save).toHaveBeenCalledWith('p');
    // As the chat's file holds it, and back.
    expect(readChatContext(JSON.parse(JSON.stringify(now())))).toEqual(now());
  });

  it('says the parts are behind once the conversation grows', () => {
    const { hear, now } = chat();
    hear(answer(askedId()));
    hear(message(50000));
    expect(now()).toMatchObject({ used: 50000, behind: true });
    hear(answer(askedId()));
    expect(now()?.behind).toBeUndefined();
  });

  it('forgets them at a compaction: they were the conversation before it', () => {
    const { hear, now } = chat();
    hear(answer(askedId()));
    hear(
      JSON.stringify({
        type: 'system',
        subtype: 'compact_boundary',
        compact_metadata: { post_tokens: 9000 },
      }),
    );
    expect(now()).toEqual({ used: 9000, window: 1000000 });
  });
});

describe('the asks out', () => {
  it('asks once while one is out, and settles every caller', async () => {
    const asks = createContextAsks();
    const write = jest.fn();
    const first = asks.ask('p', { write });
    const second = asks.ask('p', { write });
    expect(write).toHaveBeenCalledTimes(1);
    asks.settled('p');
    await expect(Promise.all([first, second])).resolves.toBeDefined();
    asks.ask('p', { write }).catch(() => undefined);
    expect(write).toHaveBeenCalledTimes(2);
  });
});
