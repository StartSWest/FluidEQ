/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How much of Claude's context window a conversation takes (Ivan,
 * 2026-10-14: "show the context windows in the chat"), and what fills it
 * (2026-12-11: "all chats needs to show what is filling the context from
 * official claude sdk"): the same figures as Claude Code's own /context, as
 * it answers `get_context_usage`, the Agent SDK's `getContextUsage()`.
 */

/** One thing of those inside a part: whose words, or which server's tools. */
export interface IStudioChatContextPiece {
  /** FluidEQ's own name for one of a conversation's pieces. */
  id?: TStudioChatContextPiece;
  /** A name as it is: a server's, a file's. */
  name?: string;
  tokens: number;
}

/** What a conversation is made of, by who put it there. */
export const STUDIO_CHAT_CONTEXT_PIECES = [
  'mine',
  'answers',
  'calls',
  'results',
  'added',
  'rest',
] as const;

export type TStudioChatContextPiece =
  (typeof STUDIO_CHAT_CONTEXT_PIECES)[number];

/** One of the things that fill the window. */
export interface IStudioChatContextPart {
  /** Claude Code's id for it: `messages`, `system_prompt`, `skills`... */
  id: string;
  /** Claude Code's English name, shown for one FluidEQ has no words for. */
  name: string;
  tokens: number;
  /** What it is made of, largest first; none where nothing says. */
  inside?: IStudioChatContextPiece[];
}

export interface IStudioChatContext {
  /** In tokens, as Claude Code last reported it: all the next message carries. */
  used: number;
  /** The model's whole window; unknown until Claude Code has said. */
  window?: number;
  /**
   * What fills it. Not there until Claude Code has been asked; empty when
   * it was asked and does not say (one older than the question).
   */
  parts?: IStudioChatContextPart[];
  /** The conversation has grown since the parts were read. */
  behind?: true;
}
