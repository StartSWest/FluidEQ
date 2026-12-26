/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import type {
  IStudioChatStep,
  TStudioChatFailure,
} from '../../common/studioChat';
import { ANIMATION_NAME } from '../../common/studioAnimation';
import type { TSoundCard } from '../../common/soundChat/soundChat';
import {
  ASK_MEMBER,
  readIdeaCards,
  readStudioQuestion,
  SEE_SCENES,
  SHOW_IDEAS,
} from '../../common/studioIdeas';
import { soundCardOf, soundStepOf } from '../soundChat/soundSteps';
import { higgsfieldJobsOf, type IHiggsfieldJob } from './higgsfieldJobs';
import { pictureHashOfDataUrl } from './picturesOnce';
import {
  stopOf,
  stopReport,
  type IChatStop,
  type IStopClues,
} from './chatStop';

/**
 * Claude Code's stream (`--output-format stream-json`), one JSON object a
 * line, read into the few things the Studio's chat shows: the reply's words
 * as they are written, a line for each thing Claude does, and how the reply
 * ended. Everything else in the stream — hooks, thinking, token counts,
 * usage — is not the member's to read in a chat, and is passed over.
 *
 * A line that is not what this expects is skipped, never thrown on: the
 * stream belongs to whatever Claude Code the member has installed, and a
 * newer one adding a field or a message kind must not break the chat.
 */

export type TChatStreamEvent =
  | { type: 'session'; sessionId: string }
  /** Words of the reply, to add to what is there. */
  | { type: 'text'; text: string }
  /** A new paragraph of the reply begins. */
  | { type: 'paragraph' }
  | {
      type: 'step';
      step: IStudioChatStep;
      /**
       * The whole path of the picture file a Read opens: its bytes, read
       * when the step ends, are what its picture is compared by
       * (`picturesOnce.ts`). Never shown, never kept.
       */
      source?: string;
    }
  | {
      type: 'step-end';
      id: string;
      failed: boolean;
      /** The picture a look returned, as a data URL. */
      picture?: string;
      /** The hash of that picture's bytes as the tool handed them back. */
      pictureHash?: string;
      /** The card one of the sound chat's tools answered with. */
      sound?: TSoundCard;
      /**
       * The Higgsfield jobs its answer told of (`higgsfieldJobs.ts`): read
       * from any tool's answer, as the answer alone does not say whose it
       * is, and taken only by a Higgsfield step.
       */
      jobs?: IHiggsfieldJob[];
    }
  /** Claude Code began shrinking the conversation into a summary. */
  | { type: 'compacting'; id: string }
  /** It finished: how many tokens the conversation was, and is now. */
  | { type: 'compacted'; tokens?: { before: number; after: number } }
  /**
   * Claude Code read the oldest line it was written and has not said it read
   * (`--replay-user-messages`): one for every line, a message or /compact,
   * at the start of a turn or in the middle of one.
   */
  | {
      type: 'read';
      /** The uuid FluidEQ stamped on the line, when it carried one. */
      uuid?: string;
      /** Its words, a block each; several lines read as one hold them all. */
      texts: string[];
      /** The first picture it carried, as a data URL. */
      picture?: string;
    }
  /**
   * The turn ended: well with no `failure`, else why (`chatStop.ts`), with
   * a `report` of what Claude Code named when the chat has no notice for it.
   */
  | ({ type: 'end'; report?: string } & Partial<IChatStop>)
  /**
   * The conversation it was told to carry on is not there: Claude Code deletes
   * one after a month unused, and looks for it by the project's folder, which
   * a rename changes. Its first and last line; nothing was read or answered.
   */
  | { type: 'gone' }
  /**
   * Claude Code asks whether a tool may run that neither the chat nor the
   * member's own settings allow (`--permission-prompt-tool stdio`), and
   * waits for the answer (`chatPermission.ts`).
   */
  | {
      type: 'permission';
      requestId: string;
      /** The tool's own name, which FluidEQ's own answers go by (`chatForeign.ts`). */
      name: string;
      /** The name it shows on the card. */
      tool: string;
      /** What it is about to do, in a line the member can judge. */
      detail: string;
      /** The tool's input, handed back unchanged with a yes. */
      input: Record<string, unknown>;
      /**
       * The rules Claude Code offers to keep for "always" (its
       * `permission_suggestions`), handed back with an Always allow.
       */
      suggestions: Record<string, unknown>[];
    };

/** Claude Code names FluidEQ's tools by the server they came from. */
export const DOOR_SERVER = 'fluideq';
const LOOK_TOOL = `mcp__${DOOR_SERVER}__look_at_scene`;
/** A few looks in a row: the member sees it as the scene being looked at. */
const WATCH_TOOL = `mcp__${DOOR_SERVER}__watch_scene`;
const VIEWS_TOOL = `mcp__${DOOR_SERVER}__look_at_views`;
const SONG_TOOL = `mcp__${DOOR_SERVER}__watch_the_song`;
const HEAR_TOOL = `mcp__${DOOR_SERVER}__hear_the_music`;
/**
 * Higgsfield's tools, under whatever name the member's Claude Code has its
 * server: `higgsfield` as FluidEQ adds it, or `claude_ai_Higgsfield` for a
 * claude.ai connector.
 */
const HIGGSFIELD_TOOL = /^mcp__(?:\w*_)?higgsfield__/i;
const PACK_TOOL = `mcp__${DOOR_SERVER}__pack_artwork`;
const ANIMATION_TOOL = `mcp__${DOOR_SERVER}__look_at_animation`;
const SHEET_TOOLS = new Set([
  `mcp__${DOOR_SERVER}__pose_sheet`,
  `mcp__${DOOR_SERVER}__build_sheet`,
  `mcp__${DOOR_SERVER}__video_frames`,
]);

const IDEAS_TOOL = `mcp__${DOOR_SERVER}__${SHOW_IDEAS}`;
const QUESTION_TOOL = `mcp__${DOOR_SERVER}__${ASK_MEMBER}`;
const SCENES_TOOL = `mcp__${DOOR_SERVER}__${SEE_SCENES}`;

const READ_TOOLS = new Set(['Read']);
const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const SEARCH_TOOLS = new Set(['Glob', 'Grep', 'LS']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The file a tool works on, by name: a path is never shown in the chat. */
const fileOf = (input: unknown): string | undefined => {
  if (!isRecord(input)) {
    return undefined;
  }
  const target = input.file_path ?? input.notebook_path;
  return typeof target === 'string' && target
    ? path.basename(target.replace(/\\/g, '/'))
    : undefined;
};

export const stepOf = (
  id: string,
  name: string,
  input: unknown,
): IStudioChatStep => {
  const sound = soundStepOf(id, name, DOOR_SERVER);
  if (sound) {
    return sound;
  }
  if (
    name === LOOK_TOOL ||
    name === WATCH_TOOL ||
    name === VIEWS_TOOL ||
    name === SONG_TOOL
  ) {
    return { id, kind: 'look', state: 'running' };
  }
  if (name === HEAR_TOOL) {
    return { id, kind: 'hear', state: 'running' };
  }
  if (name === SCENES_TOOL) {
    return { id, kind: 'scenes', state: 'running' };
  }
  // What the member is shown is in the call itself, whole.
  if (name === IDEAS_TOOL) {
    const ideas = readIdeaCards(isRecord(input) ? input.ideas : undefined);
    return { id, kind: 'ideas', ...(ideas ? { ideas } : {}), state: 'running' };
  }
  if (name === QUESTION_TOOL) {
    const question = readStudioQuestion(input);
    return {
      id,
      kind: 'question',
      ...(question ? { question } : {}),
      state: 'running',
    };
  }
  if (HIGGSFIELD_TOOL.test(name)) {
    return { id, kind: 'make', state: 'running' };
  }
  if (name === PACK_TOOL) {
    return { id, kind: 'pack', state: 'running' };
  }
  if (name === ANIMATION_TOOL || SHEET_TOOLS.has(name)) {
    const named =
      isRecord(input) &&
      typeof input.name === 'string' &&
      ANIMATION_NAME.test(input.name)
        ? { file: input.name }
        : {};
    const kind = name === ANIMATION_TOOL ? 'animation' : 'sheet';
    return { id, kind, ...named, state: 'running' };
  }
  const file = fileOf(input);
  const withFile = file ? { file } : {};
  if (READ_TOOLS.has(name)) {
    return { id, kind: 'read', ...withFile, state: 'running' };
  }
  if (WRITE_TOOLS.has(name)) {
    return { id, kind: 'write', ...withFile, state: 'running' };
  }
  if (SEARCH_TOOLS.has(name)) {
    return { id, kind: 'search', state: 'running' };
  }
  return { id, kind: 'other', state: 'running' };
};

const PICTURE_FILE = /\.(png|jpe?g|webp|gif)$/i;

/** A tool use as the chat's event: its step, and a Read's picture file. */
const stepEventOf = (
  id: string,
  name: string,
  input: unknown,
): TChatStreamEvent => {
  const step = stepOf(id, name, input);
  const target = isRecord(input) ? input.file_path : undefined;
  return step.kind === 'read' &&
    typeof target === 'string' &&
    PICTURE_FILE.test(target)
    ? { type: 'step', step, source: target }
    : { type: 'step', step };
};

/** The JPEG a look returned, from a tool result's content. */
const pictureOf = (content: unknown): string | undefined => {
  if (!Array.isArray(content)) {
    return undefined;
  }
  const image = content.find(
    (block): block is { source: Record<string, unknown> } =>
      isRecord(block) && block.type === 'image' && isRecord(block.source),
  );
  if (!image) {
    return undefined;
  }
  const { media_type: mediaType, data } = image.source;
  return image.source.type === 'base64' &&
    (mediaType === 'image/jpeg' || mediaType === 'image/png') &&
    typeof data === 'string'
    ? `data:${mediaType};base64,${data}`
    : undefined;
};

/**
 * Why a reply that ended in an error ended, from its closing words alone:
 * what is left to go by where Claude Code named nothing beside them
 * (`stopOf` in `chatStop.ts` reads the rest).
 */
export const failureOf = (text: unknown): TStudioChatFailure =>
  stopOf({ result: text }).failure;

/**
 * A system line: the session it is, and Claude Code compacting the
 * conversation — asked for with /compact, or by itself when a reply ran out
 * of room — which the chat shows as a step.
 */
const systemEvents = (message: Record<string, unknown>): TChatStreamEvent[] => {
  if (message.subtype === 'init' && typeof message.session_id === 'string') {
    return [{ type: 'session', sessionId: message.session_id }];
  }
  if (
    message.subtype === 'status' &&
    message.status === 'compacting' &&
    typeof message.uuid === 'string'
  ) {
    return [{ type: 'compacting', id: message.uuid }];
  }
  if (message.subtype === 'compact_boundary') {
    const meta = isRecord(message.compact_metadata)
      ? message.compact_metadata
      : {};
    const { pre_tokens: before, post_tokens: after } = meta;
    return [
      typeof before === 'number' && typeof after === 'number'
        ? { type: 'compacted', tokens: { before, after } }
        : { type: 'compacted' },
    ];
  }
  return [];
};

/**
 * The most of a tool's input the member is shown on its card, which scrolls:
 * past the longest command Windows takes, and one cut even so says it is.
 */
const MAX_DETAIL = 40_000;

/**
 * What a tool asked about is about to do: its command, skill, address or
 * file when the input names one, else Claude Code's own description of it,
 * else its input as written.
 */
const detailOf = (
  input: Record<string, unknown>,
  description: unknown,
): string => {
  const named = [
    input.command,
    input.skill,
    input.url,
    input.file_path,
    description,
  ].find((value): value is string => typeof value === 'string' && value !== '');
  const detail = named ?? JSON.stringify(input);
  return detail.length > MAX_DETAIL
    ? `${detail.slice(0, MAX_DETAIL)}…`
    : detail;
};

/** Claude Code asking the chat whether a tool may run, as an event. */
const permissionEvents = (
  message: Record<string, unknown>,
): TChatStreamEvent[] => {
  const { request } = message;
  if (
    typeof message.request_id !== 'string' ||
    !isRecord(request) ||
    request.subtype !== 'can_use_tool' ||
    typeof request.tool_name !== 'string'
  ) {
    return [];
  }
  const input = isRecord(request.input) ? request.input : {};
  const shown =
    typeof request.display_name === 'string' && request.display_name
      ? request.display_name
      : request.tool_name;
  return [
    {
      type: 'permission',
      requestId: message.request_id,
      name: request.tool_name,
      tool: shown,
      detail: detailOf(input, request.description),
      input,
      suggestions: Array.isArray(request.permission_suggestions)
        ? request.permission_suggestions.filter(isRecord)
        : [],
    },
  ];
};

/**
 * A start that ended because `--resume` found nothing. Read on Claude Code
 * as it says it (2026-12-22): a result before any turn, with the reason named,
 * and the same words every version before named it with.
 */
const isMissingConversation = (message: Record<string, unknown>): boolean =>
  message.startup_failure_reason === 'resume_target_not_found' ||
  (message.num_turns === 0 &&
    Array.isArray(message.errors) &&
    message.errors.some(
      (error) =>
        typeof error === 'string' && /^No conversation found\b/i.test(error),
    ));

/**
 * The events one line of the stream holds; none for a line passed over.
 * `clues`: what the turn's earlier lines named about its end, for the line
 * that ends it (`withStopClues`).
 */
export const readStreamLine = (
  line: string,
  clues?: IStopClues,
): TChatStreamEvent[] => {
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    return [];
  }
  if (!isRecord(message)) {
    return [];
  }
  switch (message.type) {
    case 'system':
      return systemEvents(message);
    case 'stream_event': {
      const { event } = message;
      if (!isRecord(event)) {
        return [];
      }
      if (
        event.type === 'content_block_start' &&
        isRecord(event.content_block) &&
        event.content_block.type === 'text'
      ) {
        return [{ type: 'paragraph' }];
      }
      if (
        event.type === 'content_block_delta' &&
        isRecord(event.delta) &&
        event.delta.type === 'text_delta' &&
        typeof event.delta.text === 'string'
      ) {
        return [{ type: 'text', text: event.delta.text }];
      }
      return [];
    }
    case 'assistant': {
      // The words came as they were written, above; what this whole message
      // adds is each tool with its input complete, which names the file.
      const content = isRecord(message.message)
        ? message.message.content
        : undefined;
      if (!Array.isArray(content)) {
        return [];
      }
      return content.flatMap((block): TChatStreamEvent[] =>
        isRecord(block) &&
        block.type === 'tool_use' &&
        typeof block.id === 'string' &&
        typeof block.name === 'string'
          ? [stepEventOf(block.id, block.name, block.input)]
          : [],
      );
    }
    case 'user': {
      if (message.isReplay === true) {
        const said = isRecord(message.message)
          ? message.message.content
          : undefined;
        const texts =
          typeof said === 'string'
            ? [said.trim()]
            : (Array.isArray(said) ? said : []).flatMap((block: unknown) =>
                isRecord(block) &&
                block.type === 'text' &&
                typeof block.text === 'string' &&
                block.text.trim()
                  ? [block.text.trim()]
                  : [],
              );
        const picture = pictureOf(said);
        return [
          {
            type: 'read',
            ...(typeof message.uuid === 'string' ? { uuid: message.uuid } : {}),
            texts,
            ...(picture ? { picture } : {}),
          },
        ];
      }
      const content = isRecord(message.message)
        ? message.message.content
        : undefined;
      if (!Array.isArray(content)) {
        return [];
      }
      return content.flatMap((block): TChatStreamEvent[] => {
        if (
          !isRecord(block) ||
          block.type !== 'tool_result' ||
          typeof block.tool_use_id !== 'string'
        ) {
          return [];
        }
        const picture = pictureOf(block.content);
        const sound =
          block.is_error === true ? undefined : soundCardOf(block.content);
        const jobs =
          block.is_error === true ? [] : higgsfieldJobsOf(block.content);
        return [
          {
            type: 'step-end',
            id: block.tool_use_id,
            failed: block.is_error === true,
            ...(picture ? { picture } : {}),
            ...(picture ? { pictureHash: pictureHashOfDataUrl(picture) } : {}),
            ...(jobs.length > 0 ? { jobs } : {}),
            ...(sound ? { sound } : {}),
          },
        ];
      });
    }
    case 'result': {
      if (message.is_error !== true && message.subtype === 'success') {
        return [{ type: 'end' }];
      }
      if (isMissingConversation(message)) {
        return [{ type: 'gone' }];
      }
      const stop = stopOf(message, clues);
      return [
        {
          type: 'end',
          ...stop,
          // What a stop with no notice of its own was, for the log.
          ...(stop.failure === 'crashed'
            ? { report: stopReport(message, clues) }
            : {}),
        },
      ];
    }
    case 'control_request':
      return permissionEvents(message);
    default:
      return [];
  }
};

/**
 * Lines out of a stream that arrives in pieces: whatever follows the last
 * newline waits for the rest of its line.
 */
export const createLineReader = (onLine: (line: string) => void) => {
  let pending = '';
  return {
    push: (chunk: string) => {
      pending += chunk;
      let newline = pending.indexOf('\n');
      while (newline !== -1) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        if (line) {
          onLine(line);
        }
        newline = pending.indexOf('\n');
      }
    },
  };
};
