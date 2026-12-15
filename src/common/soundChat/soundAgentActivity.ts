/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { isSoundTool, type TSoundTool } from './soundChat';

/**
 * What the member's own AI does through FluidEQ's sound tools, as the Tune
 * with AI pane shows it while it happens (Ivan, 2026-12-15: "display the
 * result as it goes in the app ... not the chat since we don't have a legal
 * way"). FluidEQ never sees that assistant's chat: only the calls it makes
 * to the door (`main/soundChat/soundAgentDoor.ts`) and what each answered,
 * which is all this holds.
 *
 * Kept out of `common/dsp`: every file there is in the DSP receipts'
 * fingerprint.
 */

/** Why a call failed, said in the member's language by the pane. */
export const SOUND_AGENT_WHYS = [
  /** A draft FluidEQ's own check refused: too loud, or peaking. */
  'refused',
  /** The member pressed Cancel or Stop on it. */
  'cancelled',
  /** The song's file could not be opened. */
  'unreadable',
  'other',
] as const;
export type TSoundAgentWhy = (typeof SOUND_AGENT_WHYS)[number];

export interface ISoundAgentStep {
  /** One per call, rising; the order the pane lists them in. */
  id: number;
  /** Rises with every change of anything here: the newer of two wins. */
  rev: number;
  tool: TSoundTool;
  /** When the call came, ms since the epoch. */
  at: number;
  /** What it was about, by name: a song, an album, a search, a preset's name. */
  subject?: string;
  /** A preset it was about, by id, named by the window in its language. */
  presetId?: string;
  state: 'running' | 'done' | 'failed';
  why?: TSoundAgentWhy;
  /**
   * The very words the tool answered the assistant with, when they are
   * JSON: a card is drawn from them as the built-in chat draws its own
   * (`soundCardOfText`), so the pane shows only what the assistant was told.
   */
  answer?: string;
}

/** The assistant that connected, by the name its own program gives. */
export interface ISoundAgentClient {
  /** Empty when it gave none: connected all the same. */
  name: string;
  version?: string;
  /** When it connected, ms since the epoch. */
  since: number;
}

export interface ISoundAgentActivity {
  rev: number;
  client?: ISoundAgentClient;
  /**
   * When an assistant last knocked with a key that is not the member's any
   * more: it holds the setup from before a new key, and has to be given
   * the new one.
   */
  oldKeyAt?: number;
  steps: ISoundAgentStep[];
}

/** One change, as main pushes it to the window. */
export type TSoundAgentChange =
  | { kind: 'step'; step: ISoundAgentStep }
  | {
      kind: 'door';
      rev: number;
      client?: ISoundAgentClient;
      oldKeyAt?: number;
    }
  | { kind: 'cleared'; rev: number };

/**
 * The words a listening the member stopped answers with: the window says
 * them (`SoundChatResponder`), and main tells the pane it was cancelled.
 */
export const SOUND_LISTENING_STOPPED =
  'The member stopped the listening. Do not start it again unless they ask.';

/** How many calls the pane keeps: a long tuning is a few dozen. */
export const SOUND_AGENT_STEPS_KEPT = 80;

/** The most an answer may be and still be carried: a card's own limit. */
export const SOUND_AGENT_ANSWER_MOST = 64_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

const words = (value: unknown, most: number): string | undefined =>
  typeof value === 'string' && value.length > 0
    ? value.slice(0, most)
    : undefined;

const readStep = (raw: unknown): ISoundAgentStep | undefined => {
  if (
    !isRecord(raw) ||
    !count(raw.id) ||
    !count(raw.rev) ||
    typeof raw.tool !== 'string' ||
    !isSoundTool(raw.tool) ||
    !count(raw.at) ||
    (raw.state !== 'running' && raw.state !== 'done' && raw.state !== 'failed')
  ) {
    return undefined;
  }
  const subject = words(raw.subject, 300);
  const presetId = words(raw.presetId, 200);
  const answer =
    typeof raw.answer === 'string' &&
    raw.answer.length <= SOUND_AGENT_ANSWER_MOST
      ? raw.answer
      : undefined;
  const why = (SOUND_AGENT_WHYS as readonly unknown[]).includes(raw.why)
    ? (raw.why as TSoundAgentWhy)
    : undefined;
  return {
    id: raw.id,
    rev: raw.rev,
    tool: raw.tool,
    at: raw.at,
    state: raw.state,
    ...(subject ? { subject } : {}),
    ...(presetId ? { presetId } : {}),
    ...(why ? { why } : {}),
    ...(answer ? { answer } : {}),
  };
};

const readClient = (raw: unknown): ISoundAgentClient | undefined => {
  if (!isRecord(raw) || !count(raw.since)) {
    return undefined;
  }
  const version = words(raw.version, 40);
  return {
    name: words(raw.name, 80) ?? '',
    since: raw.since,
    ...(version ? { version } : {}),
  };
};

/** A change from main, read field by field; anything else is nothing. */
export const readSoundAgentChange = (
  raw: unknown,
): TSoundAgentChange | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  if (raw.kind === 'step') {
    const step = readStep(raw.step);
    return step ? { kind: 'step', step } : undefined;
  }
  if (!count(raw.rev)) {
    return undefined;
  }
  if (raw.kind === 'door') {
    const client = readClient(raw.client);
    return {
      kind: 'door',
      rev: raw.rev,
      ...(client ? { client } : {}),
      ...(count(raw.oldKeyAt) ? { oldKeyAt: raw.oldKeyAt } : {}),
    };
  }
  return raw.kind === 'cleared' ? { kind: 'cleared', rev: raw.rev } : undefined;
};

export const readSoundAgentActivity = (
  raw: unknown,
): ISoundAgentActivity | undefined => {
  if (!isRecord(raw) || !count(raw.rev) || !Array.isArray(raw.steps)) {
    return undefined;
  }
  const client = readClient(raw.client);
  return {
    rev: raw.rev,
    steps: raw.steps
      .slice(-SOUND_AGENT_STEPS_KEPT)
      .map(readStep)
      .filter((step): step is ISoundAgentStep => step !== undefined),
    ...(client ? { client } : {}),
    ...(count(raw.oldKeyAt) ? { oldKeyAt: raw.oldKeyAt } : {}),
  };
};

/**
 * A change laid over what the window holds. Every change carries the next
 * `rev`, and main sends them in order, so one at or under what the window
 * holds is already in it.
 */
export const withSoundAgentChange = (
  now: ISoundAgentActivity,
  change: TSoundAgentChange,
): ISoundAgentActivity => {
  const rev = change.kind === 'step' ? change.step.rev : change.rev;
  if (rev <= now.rev) {
    return now;
  }
  if (change.kind === 'cleared') {
    return { rev, steps: [] };
  }
  if (change.kind === 'door') {
    const { client, oldKeyAt } = change;
    return {
      rev,
      steps: now.steps,
      ...(client ? { client } : {}),
      ...(oldKeyAt === undefined ? {} : { oldKeyAt }),
    };
  }
  const { step } = change;
  const steps = now.steps.some(({ id }) => id === step.id)
    ? now.steps.map((kept) => (kept.id === step.id ? step : kept))
    : [...now.steps, step].slice(-SOUND_AGENT_STEPS_KEPT);
  return { ...now, rev, steps };
};

/**
 * The whole activity read on opening, against what the window built from
 * changes meanwhile. Main answers a read in order with the changes it
 * sends, so a read holds every change the window had before it, and the
 * newer of the two is the whole truth.
 */
export const newerSoundAgentActivity = (
  held: ISoundAgentActivity,
  read: ISoundAgentActivity,
): ISoundAgentActivity => (read.rev >= held.rev ? read : held);
