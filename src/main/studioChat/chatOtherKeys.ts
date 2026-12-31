/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IStudioChatMade,
  IStudioChatPicks,
  IStudioChatStep,
  TStudioChatEntry,
} from '../../common/studioChat';
import type { IStudioChatContext } from '../../common/studioChatContext';
import type { IStudioChatLimitHit } from '../../common/studioChatStop';
import type { IChatHistoryMark } from '../studioShare/sharedChats';
import type { IChatTranscript } from './chatTranscript';

/**
 * FluidWallpapers writes a chat's file too (`studioShare/sharedChats.ts`),
 * with keys and steps FluidEQ does not know. Every object read back from it
 * keeps the keys, and every reply its steps, so the next write here has them
 * still: read into what it knows alone, a chat saved by FluidEQ lost the rest,
 * and what the member had chosen there went back to its default.
 */

/**
 * The keys FluidEQ reads for itself, listed by the type each object is read
 * into, so a field added to a type cannot be left off its list. One left off
 * would be carried as the file has it, past the check that reads it.
 */
type TKeys<T> = Record<keyof T, true>;

type TEntry<TKind extends TStudioChatEntry['kind']> = Extract<
  TStudioChatEntry,
  { kind: TKind }
>;

export const CHAT_KEYS: TKeys<IChatTranscript> = {
  sessionId: true,
  entries: true,
  context: true,
  picks: true,
  history: true,
};

export const ME_KEYS: TKeys<TEntry<'me'>> = {
  kind: true,
  id: true,
  text: true,
  picture: true,
};

export const REPLY_KEYS: TKeys<TEntry<'claude'>> = {
  kind: true,
  id: true,
  text: true,
  steps: true,
  state: true,
  failure: true,
  limit: true,
  said: true,
  restarted: true,
  version: true,
};

export const STEP_KEYS: TKeys<IStudioChatStep> = {
  id: true,
  kind: true,
  state: true,
  file: true,
  sound: true,
  ideas: true,
  question: true,
  picture: true,
  tokens: true,
  made: true,
  pictureHash: true,
};

export const MADE_KEYS: TKeys<IStudioChatMade> = {
  job: true,
  state: true,
  reason: true,
  said: true,
};

export const TOKENS_KEYS: TKeys<NonNullable<IStudioChatStep['tokens']>> = {
  before: true,
  after: true,
};

export const LIMIT_KEYS: TKeys<IStudioChatLimitHit> = {
  window: true,
  resetsAt: true,
};

export const PICKS_KEYS: TKeys<IStudioChatPicks> = {
  model: true,
  effort: true,
};

export const CONTEXT_KEYS: TKeys<IStudioChatContext> = {
  used: true,
  window: true,
  parts: true,
  behind: true,
};

export const HISTORY_KEYS: TKeys<IChatHistoryMark> = {
  app: true,
  last: true,
};

/**
 * `read`, what was made of the saved object `raw`, with every key of `raw`
 * that is not in `known`. A known key is only ever what `read` has: a value
 * that was refused does not come back.
 */
export const keeping = <T extends object>(
  raw: unknown,
  read: T,
  known: TKeys<T>,
): T =>
  typeof raw === 'object' && raw !== null
    ? {
        ...Object.fromEntries(
          Object.entries(raw).filter(
            ([key]) => !Object.prototype.hasOwnProperty.call(known, key),
          ),
        ),
        ...read,
      }
    : read;

/**
 * A step FluidEQ cannot read, as it was saved, and the id of the step read
 * before it, which it is written back after.
 */
interface IUnreadStep {
  after: string | undefined;
  saved: unknown;
}

/**
 * The reply's unread steps ride under a symbol: a copy of the reply takes them
 * along, and neither the file's JSON nor the window's clone does, so FluidEQ
 * draws what it can read and writes back all there was.
 */
const UNREAD_STEPS: unique symbol = Symbol('unread steps');

interface IHoldingUnread {
  [UNREAD_STEPS]?: IUnreadStep[];
}

/** A reply's saved steps: those `readStep` reads, and the rest held apart. */
export const readSteps = (
  saved: unknown,
  readStep: (step: unknown) => IStudioChatStep | undefined,
) => {
  const steps: IStudioChatStep[] = [];
  const unread: IUnreadStep[] = [];
  (Array.isArray(saved) ? saved : []).forEach((one) => {
    const step = readStep(one);
    if (step) {
      steps.push(step);
    } else {
      unread.push({ after: steps[steps.length - 1]?.id, saved: one });
    }
  });
  return { steps, unread };
};

export const withUnreadSteps = (
  reply: TEntry<'claude'>,
  unread: IUnreadStep[],
): TEntry<'claude'> & IHoldingUnread =>
  unread.length > 0 ? { ...reply, [UNREAD_STEPS]: unread } : reply;

/**
 * An entry as it is written: its unread steps back among the others, each
 * after the step it followed, or at the end where that one is gone.
 */
export const writtenEntry = (
  entry: TStudioChatEntry & IHoldingUnread,
): unknown => {
  const unread = entry[UNREAD_STEPS];
  if (entry.kind !== 'claude' || !unread) {
    return entry;
  }
  const following = (id: string | undefined) =>
    unread.filter(({ after }) => after === id).map(({ saved }) => saved);
  const ids = new Set(entry.steps.map(({ id }) => id));
  return {
    ...entry,
    steps: [
      ...following(undefined),
      ...entry.steps.flatMap((step) => [step, ...following(step.id)]),
      ...unread
        .filter(({ after }) => after !== undefined && !ids.has(after))
        .map(({ saved }) => saved),
    ],
  };
};
