/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isStudioChatEffort,
  isStudioChatModel,
  STUDIO_CHAT_MAX_TEXT,
  type IStudioChatCompact,
  type IStudioChatMessage,
  type TStudioChatEntry,
  type TStudioChatEffort,
  type TStudioChatModel,
} from '../../common/studioChat';

/** A message from the window, read and held to what the chat accepts. */
export interface IChatMessage {
  words: string;
  /** The stage as the member attached it, a JPEG. */
  picture?: Uint8Array;
  brief: string;
  model: TStudioChatModel;
  effort: TStudioChatEffort;
}

/** The picks a Claude Code process is started on, from what the window sent. */
export const readChatPicks = (
  raw: unknown,
): Pick<IChatMessage, 'brief' | 'model' | 'effort'> | undefined => {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const { brief, model, effort } = raw as Partial<IStudioChatCompact>;
  return typeof brief === 'string'
    ? {
        brief,
        model: isStudioChatModel(model) ? model : 'default',
        effort: isStudioChatEffort(effort) ? effort : 'default',
      }
    : undefined;
};

/** What the window sent, or undefined when it is not a message the chat takes. */
export const readChatMessage = (raw: unknown): IChatMessage | undefined => {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const { text, stage, brief, model, effort } =
    raw as Partial<IStudioChatMessage>;
  const words = typeof text === 'string' ? text.trim() : '';
  if (
    !words ||
    words.length > STUDIO_CHAT_MAX_TEXT ||
    typeof brief !== 'string'
  ) {
    return undefined;
  }
  const picture =
    stage instanceof Uint8Array && stage.byteLength > 0 ? stage : undefined;
  return {
    words,
    ...(picture ? { picture } : {}),
    brief,
    model: isStudioChatModel(model) ? model : 'default',
    effort: isStudioChatEffort(effort) ? effort : 'default',
  };
};

/**
 * The member's messages as one line of Claude Code's stream-json input: one
 * turn, each message's picture before its words, in the order they were
 * written.
 */
export const userLine = (
  /** Echoed by Claude Code when it reads the line (`chatTurns.ts`). */
  uuid: string,
  ...messages: readonly Pick<IChatMessage, 'words' | 'picture'>[]
) => {
  const content = messages.flatMap(({ words, picture }) => [
    ...(picture
      ? [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/jpeg',
              data: Buffer.from(picture).toString('base64'),
            },
          },
        ]
      : []),
    { type: 'text', text: words },
  ]);
  return `${JSON.stringify({ type: 'user', uuid, message: { role: 'user', content } })}\n`;
};

const JPEG_PREFIX = 'data:image/jpeg;base64,';

type TAnswerAgain = {
  replyId: string;
  messages: Pick<IChatMessage, 'words' | 'picture'>[];
};

/** The member's messages before the chat's last reply, and that reply's id. */
const answerAgain = (
  entries: readonly TStudioChatEntry[],
): TAnswerAgain | undefined => {
  const last = entries[entries.length - 1];
  if (last?.kind !== 'claude') {
    return undefined;
  }
  const before = entries.slice(0, -1);
  const from = before.map((entry) => entry.kind).lastIndexOf('claude') + 1;
  const messages = before.slice(from).flatMap((entry) =>
    entry.kind === 'me'
      ? [
          {
            words: entry.text,
            ...(entry.picture?.startsWith(JPEG_PREFIX)
              ? {
                  picture: new Uint8Array(
                    Buffer.from(
                      entry.picture.slice(JPEG_PREFIX.length),
                      'base64',
                    ),
                  ),
                }
              : {}),
          },
        ]
      : [],
  );
  return messages.length > 0 ? { replyId: last.id, messages } : undefined;
};

/**
 * What answering the last reply again would send: the member's messages
 * since the reply before it, as they were shown (each one's picture back as
 * the JPEG it was kept as), and the failed reply they take the place of.
 * Nothing unless the chat ends on a failed reply after something the member
 * wrote.
 */
export const retryOf = (
  entries: readonly TStudioChatEntry[],
): TAnswerAgain | undefined => {
  const last = entries[entries.length - 1];
  return last?.kind === 'claude' && last.state === 'failed'
    ? answerAgain(entries)
    : undefined;
};

/**
 * Whether the chat still ends on that reply, unfinished, and it was not
 * itself sent again already.
 */
export const mayGoAgain = (
  entries: readonly TStudioChatEntry[],
  replyId: string,
): boolean => {
  const last = entries[entries.length - 1];
  return (
    last?.kind === 'claude' &&
    last.id === replyId &&
    last.state !== 'done' &&
    last.restarted !== 'sent-again' &&
    last.restarted !== 'new-conversation'
  );
};

/**
 * What sending again a reply cut off by a restart would send (`retryOf`):
 * nothing unless the chat still ends on that reply, unfinished, and it was
 * not itself sent again already - a message goes again once, never in a
 * loop of restarts.
 */
export const resendOf = (
  entries: readonly TStudioChatEntry[],
  replyId: string,
): TAnswerAgain | undefined =>
  mayGoAgain(entries, replyId) ? answerAgain(entries) : undefined;
