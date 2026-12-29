/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import {
  isStudioChatRestart,
  readStudioChatPicks,
  type IStudioChatMade,
  type IStudioChatPicks,
  type IStudioChatStep,
  type TStudioChatEntry,
} from '../../common/studioChat';
import type { IStudioChatContext } from '../../common/studioChatContext';
import {
  isStudioChatFailure,
  readStudioChatLimitHit,
  STUDIO_CHAT_SAID_MAX,
} from '../../common/studioChatStop';
import { isSoundTool, readSoundCard } from '../../common/soundChat/soundChat';
import { readIdeaCards, readStudioQuestion } from '../../common/studioIdeas';
import writeFileAtomically from '../atomicWrite';
import {
  readChatHistoryMark,
  type IChatHistoryMark,
} from '../studioShare/sharedChats';
import {
  CHAT_KEYS,
  CONTEXT_KEYS,
  HISTORY_KEYS,
  keeping,
  LIMIT_KEYS,
  MADE_KEYS,
  ME_KEYS,
  PICKS_KEYS,
  REPLY_KEYS,
  STEP_KEYS,
  TOKENS_KEYS,
} from './chatOtherKeys';
import { readChatContext } from './chatUsage';
import { settledMade } from './higgsfieldJobs';
import { PICTURE_HASH } from './picturesOnce';

/**
 * A project's chat as the Studio shows it, and the Claude Code session it
 * continues: kept in FluidEQ's data folder, one file a project, so the
 * conversation is there when the project is opened again.
 *
 * Read as untrusted: a file that does not parse, or entries that are not
 * what the chat draws, start the chat afresh rather than break the Studio.
 * Keys FluidEQ does not know are kept as they are (`chatOtherKeys.ts`).
 */

export interface IChatTranscript {
  sessionId?: string;
  entries: TStudioChatEntry[];
  /** How full the session's context window was at its last message. */
  context?: IStudioChatContext;
  /**
   * The chat's own model and effort (`IStudioChatPicks`): in its file, so
   * they go aside with it and come back with it (`pastChats.ts`).
   */
  picks?: IStudioChatPicks;
  /**
   * FluidEQ's own old chat this one goes on from, as FluidWallpapers wrote
   * it while it read that chat in place (`studioShare/sharedChats.ts`):
   * kept as read, so bringing the old chat in joins the two.
   */
  history?: IChatHistoryMark;
}

/** A long chat keeps its latest entries; the session itself keeps the rest. */
export const MAX_KEPT_ENTRIES = 200;
/**
 * A picture the chat would not have made (`chatPicture.ts` keeps them to a
 * few tens of kilobytes) is not read back: the step or message goes without.
 */
const MAX_KEPT_PICTURE = 400 * 1024;

const pictureOf = (
  raw: unknown,
): { picture: string } | Record<string, never> =>
  typeof raw === 'string' &&
  /^data:image\/(jpeg|png);base64,/.test(raw) &&
  raw.length <= MAX_KEPT_PICTURE
    ? { picture: raw }
    : {};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const STEP_KINDS = new Set<IStudioChatStep['kind']>([
  'look',
  'hear',
  'read',
  'write',
  'search',
  'picture',
  'make',
  'pack',
  'animation',
  'sheet',
  'compact',
  'scenes',
  'ideas',
  'question',
  'sound',
  'other',
]);

/**
 * A sound tool's step as it was saved: which tool, and the card it drew. Read
 * back like everything else in the file, so a card is a card FluidEQ could
 * have drawn. Left out, as it was, every card of the sound chat - a draft's
 * Before, Draft and Keep with it - was gone after any restart of FluidEQ,
 * and the reply read as words with nothing under them (Ivan, 2026-12-09:
 * "where I dont see a shit").
 */
const soundOf = (
  raw: unknown,
): Pick<IStudioChatStep, 'sound'> | Record<string, never> => {
  if (
    !isRecord(raw) ||
    typeof raw.tool !== 'string' ||
    !isSoundTool(raw.tool)
  ) {
    return {};
  }
  const card = readSoundCard(raw.card);
  return { sound: { tool: raw.tool, ...(card ? { card } : {}) } };
};

/**
 * Kinds a saved chat may hold that are no longer shown as such: the scene's
 * chat starting an animator, from before the animations' own chats were
 * taken out (2026-11-10), reads as a step of another kind, so the reply it
 * stood in keeps every other step.
 */
const RETIRED_KINDS: Record<string, IStudioChatStep['kind']> = {
  animator: 'other',
};

const kindOf = (raw: unknown): IStudioChatStep['kind'] | undefined => {
  const kind = String(raw);
  if (Object.prototype.hasOwnProperty.call(RETIRED_KINDS, kind)) {
    return RETIRED_KINDS[kind];
  }
  return STEP_KINDS.has(kind as IStudioChatStep['kind'])
    ? (kind as IStudioChatStep['kind'])
    : undefined;
};
const STEP_STATES = new Set(['running', 'done', 'failed']);
const REPLY_STATES = new Set(['working', 'done', 'stopped', 'failed']);

/** Why a saved reply failed, with what Claude Code said of it, each checked. */
const stopOfSaved = (raw: Record<string, unknown>) => {
  if (!isStudioChatFailure(raw.failure)) {
    return {};
  }
  const limit = readStudioChatLimitHit(raw.limit);
  return {
    failure: raw.failure,
    ...(limit ? { limit: keeping(raw.limit, limit, LIMIT_KEYS) } : {}),
    ...(typeof raw.said === 'string' && raw.said
      ? { said: raw.said.slice(0, STUDIO_CHAT_SAID_MAX) }
      : {}),
  };
};

const tokensOf = (raw: unknown) =>
  isRecord(raw) &&
  typeof raw.before === 'number' &&
  typeof raw.after === 'number' &&
  Number.isFinite(raw.before) &&
  Number.isFinite(raw.after)
    ? {
        tokens: keeping(
          raw,
          { before: raw.before, after: raw.after },
          TOKENS_KEYS,
        ),
      }
    : {};

const MADE_STATES = new Set(['working', 'fetching', 'done', 'failed']);
const MADE_REASONS = new Set(['refused', 'unreadable']);
const MADE_JOB = /^[A-Za-z0-9-]{1,64}$/;
const MAX_MADE_SAID = 200;

/**
 * A Higgsfield job's card, each field checked, settled as it reads back: a
 * picture that was being brought in when the file was written never was.
 */
const madeOf = (raw: unknown) => {
  if (
    !isRecord(raw) ||
    typeof raw.job !== 'string' ||
    !MADE_JOB.test(raw.job) ||
    !MADE_STATES.has(String(raw.state))
  ) {
    return {};
  }
  const made: IStudioChatMade = {
    job: raw.job,
    state: raw.state as IStudioChatMade['state'],
    ...(MADE_REASONS.has(String(raw.reason))
      ? { reason: raw.reason as IStudioChatMade['reason'] }
      : {}),
    ...(typeof raw.said === 'string' && raw.said
      ? { said: raw.said.slice(0, MAX_MADE_SAID) }
      : {}),
  };
  return { made: keeping(raw, settledMade(made), MADE_KEYS) };
};

/**
 * The ideas or the question a step put in front of the member, read back as
 * they were first read: a chat's file is somebody's to edit.
 */
const cardsOf = (raw: Record<string, unknown>) => {
  const ideas = readIdeaCards(raw.ideas);
  const question = readStudioQuestion(raw.question);
  return {
    ...(ideas ? { ideas } : {}),
    ...(question ? { question } : {}),
  };
};

const readStep = (raw: unknown): IStudioChatStep | undefined => {
  const kind = isRecord(raw) ? kindOf(raw.kind) : undefined;
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'string' ||
    !kind ||
    !STEP_STATES.has(String(raw.state))
  ) {
    return undefined;
  }
  const step: IStudioChatStep = {
    id: raw.id,
    kind,
    state: raw.state as IStudioChatStep['state'],
    ...(typeof raw.file === 'string' ? { file: raw.file } : {}),
    ...pictureOf(raw.picture),
    ...tokensOf(raw.tokens),
    ...madeOf(raw.made),
    ...soundOf(raw.sound),
    ...cardsOf(raw),
    // A picture already shown above keeps its hash and no picture, read
    // back as saved: the chat opens with each picture once, as it was.
    ...(typeof raw.pictureHash === 'string' &&
    PICTURE_HASH.test(raw.pictureHash)
      ? { pictureHash: raw.pictureHash }
      : {}),
  };
  return keeping(raw, step, STEP_KEYS);
};

export const readEntry = (raw: unknown): TStudioChatEntry | undefined => {
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'string' ||
    typeof raw.text !== 'string'
  ) {
    return undefined;
  }
  if (raw.kind === 'me') {
    const mine: Extract<TStudioChatEntry, { kind: 'me' }> = {
      kind: 'me',
      id: raw.id,
      text: raw.text,
      ...pictureOf(raw.picture),
    };
    return keeping(raw, mine, ME_KEYS);
  }
  if (raw.kind !== 'claude' || !REPLY_STATES.has(String(raw.state))) {
    return undefined;
  }
  const steps = Array.isArray(raw.steps)
    ? raw.steps.flatMap((step) => readStep(step) ?? [])
    : [];
  // A reply still working when the file was written was cut off by FluidEQ
  // closing: it reads as stopped.
  const state =
    raw.state === 'working'
      ? 'stopped'
      : (raw.state as 'done' | 'stopped' | 'failed');
  const reply: Extract<TStudioChatEntry, { kind: 'claude' }> = {
    kind: 'claude',
    id: raw.id,
    text: raw.text,
    steps: steps.map((step) =>
      step.state === 'running' ? { ...step, state: 'failed' } : step,
    ),
    state,
    ...stopOfSaved(raw),
    ...(isStudioChatRestart(raw.restarted) ? { restarted: raw.restarted } : {}),
    ...(typeof raw.version === 'number' && Number.isInteger(raw.version)
      ? { version: raw.version }
      : {}),
  };
  return keeping(raw, reply, REPLY_KEYS);
};

/**
 * Each project's chat file: under `root`, in a folder named for the
 * project's id, or in the folder `root` names for it (the chats shared
 * with FluidEQ are kept by the project's folder, `studioShare/sharedChats.ts`).
 */
export const createTranscripts = (
  root: string | ((projectId: string) => string),
) => {
  const dirOf =
    typeof root === 'string'
      ? (projectId: string) => path.join(root, encodeURIComponent(projectId))
      : root;
  const fileOf = (projectId: string) =>
    path.join(dirOf(projectId), 'chat.json');

  const read = (projectId: string): IChatTranscript => {
    try {
      const raw: unknown = JSON.parse(
        fs.readFileSync(fileOf(projectId), 'utf8'),
      );
      if (!isRecord(raw) || !Array.isArray(raw.entries)) {
        return { entries: [] };
      }
      const context = readChatContext(raw.context);
      const picks = readStudioChatPicks(raw.picks);
      const history = readChatHistoryMark(raw.history);
      const chat: IChatTranscript = {
        ...(history
          ? { history: keeping(raw.history, history, HISTORY_KEYS) }
          : {}),
        ...(context
          ? { context: keeping(raw.context, context, CONTEXT_KEYS) }
          : {}),
        ...(picks ? { picks: keeping(raw.picks, picks, PICKS_KEYS) } : {}),
        ...(typeof raw.sessionId === 'string' &&
        /^[A-Za-z0-9-]{8,64}$/.test(raw.sessionId)
          ? { sessionId: raw.sessionId }
          : {}),
        entries: raw.entries.flatMap((entry) => readEntry(entry) ?? []),
      };
      return keeping(raw, chat, CHAT_KEYS);
    } catch {
      return { entries: [] };
    }
  };

  const write = (projectId: string, transcript: IChatTranscript) => {
    const entries = transcript.entries.slice(-MAX_KEPT_ENTRIES);
    writeFileAtomically(
      fileOf(projectId),
      JSON.stringify({ ...transcript, entries }),
      0o600,
    );
  };

  /** Where the versions of a project's replies are kept. */
  const versionsOf = (projectId: string) =>
    path.join(dirOf(projectId), 'versions');

  return { read, write, versionsOf, fileOf, dirOf };
};

export type TTranscripts = ReturnType<typeof createTranscripts>;
