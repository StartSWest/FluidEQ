/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IStudioChatMade,
  IStudioChatStep,
  TStudioChatEntry,
} from '../../common/studioChat';

/**
 * Higgsfield's jobs, read out of its tools' answers, and the card each one
 * keeps in the reply (Ivan, 2026-11-29: "it's kind of showing that black
 * loader but then after nothing shows").
 *
 * Higgsfield's tools never hand back a picture. generate_image (and the
 * outpaint, upscale and other makers) answers with a job id, `pending`;
 * jobs_wait, called again and again, answers `in_progress` until the job
 * ends, then `completed` with the picture's address (`result_url`) on
 * Higgsfield's CDN, or `failed` / `nsfw` / `ip_detected` with an `error`
 * in words. Measured on the stream of a real outpaint in Ivan's Studio,
 * 2026-11-29 (`src/__tests__/data/higgsfield-generation.jsonl`). The chat
 * looked only for a picture in the answer itself, so it showed a loader
 * while each call ran and nothing once it ended.
 *
 * Now each job has one card, on the step that started it: working while
 * Higgsfield makes it, the picture once main has fetched it
 * (`higgsfieldPicture.ts`), or why not. Every later answer that names the
 * job fills that same card; a job nobody started in this reply (a batch, an
 * earlier reply's) gets its card on the step that told of it.
 *
 * Only what a job's answer says for sure is read: an id shaped as
 * Higgsfield's ids are, and a status. A balance, a model list or an upload
 * names neither, and opens no card.
 */

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** A job as one answer tells of it. */
export interface IHiggsfieldJob {
  id: string;
  /** A picture, which the chat can show; a video, sound or model is not. */
  picture: boolean;
  state: 'working' | 'done' | 'failed';
  /** The finished result's https address, when the answer gives one. */
  url?: string;
  /** Higgsfield's words on a failure, one short line. */
  said?: string;
}

const JOB_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DONE = new Set(['completed', 'complete', 'succeeded', 'success', 'done']);
const FAILED = new Set([
  'failed',
  'failure',
  'error',
  'nsfw',
  'ip_detected',
  'canceled',
  'cancelled',
  'rejected',
]);
/** An answer longer than this is a file's text, not a job list. */
const MOST_ANSWER_CHARS = 512 * 1024;
const MOST_SAID_CHARS = 200;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const httpsOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.startsWith('https://') ? value : undefined;

/** The result's address, wherever Higgsfield's answers have put it. */
const urlOf = (item: Record<string, unknown>): string | undefined => {
  const { results, result } = item;
  const nested = [
    ...(Array.isArray(results) ? results.slice(0, 1) : []),
    ...(isRecord(results) ? [results.raw, results.min] : []),
    result,
  ].flatMap((entry) => (isRecord(entry) ? [entry.url] : []));
  return [item.result_url, item.url, item.image_url, ...nested]
    .map(httpsOf)
    .find(Boolean);
};

const saidOf = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const line = value.replace(/\s+/g, ' ').trim();
  if (!line) {
    return undefined;
  }
  return line.length > MOST_SAID_CHARS
    ? `${line.slice(0, MOST_SAID_CHARS - 1).trimEnd()}…`
    : line;
};

const jobOf = (item: unknown): IHiggsfieldJob[] => {
  if (!isRecord(item) || typeof item.status !== 'string') {
    return [];
  }
  const id = [item.job_id, item.id].find(
    (value): value is string => typeof value === 'string' && JOB_ID.test(value),
  );
  if (!id) {
    return [];
  }
  const status = item.status.toLowerCase();
  let state: IHiggsfieldJob['state'] = 'working';
  if (DONE.has(status)) {
    state = 'done';
  } else if (FAILED.has(status)) {
    state = 'failed';
  }
  const url = state === 'done' ? urlOf(item) : undefined;
  const said = state === 'failed' ? saidOf(item.error) : undefined;
  return [
    {
      id,
      // Higgsfield names every job's type; one it does not is taken as the
      // picture the chat was asked for, and main checks it is one.
      picture: item.type === undefined || item.type === 'image',
      state,
      ...(url ? { url } : {}),
      ...(said ? { said } : {}),
    },
  ];
};

/** The texts a tool's answer is made of: a string, or blocks of text. */
const textsOf = (content: unknown): string[] => {
  if (typeof content === 'string') {
    return [content];
  }
  return Array.isArray(content)
    ? content.flatMap((block) =>
        isRecord(block) &&
        block.type === 'text' &&
        typeof block.text === 'string'
          ? [block.text]
          : [],
      )
    : [];
};

/** The jobs a tool's answer tells of, in its order; none when it is no job list. */
export const higgsfieldJobsOf = (content: unknown): IHiggsfieldJob[] =>
  textsOf(content).flatMap((text) => {
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') || trimmed.length > MOST_ANSWER_CHARS) {
      return [];
    }
    let answer: unknown;
    try {
      answer = JSON.parse(trimmed);
    } catch {
      return [];
    }
    if (!isRecord(answer)) {
      return [];
    }
    return [answer.results, answer.jobs, answer.generations].flatMap((list) =>
      Array.isArray(list) ? list.flatMap(jobOf) : [],
    );
  });

/** How far along a card is: it never goes back. */
const RANK: Record<IStudioChatMade['state'], number> = {
  working: 0,
  fetching: 1,
  done: 2,
  failed: 2,
};

/** The card a job's answer calls for, or none (a result that is not a picture). */
const madeOf = (job: IHiggsfieldJob): IStudioChatMade | undefined => {
  if (job.state === 'failed') {
    return {
      job: job.id,
      state: 'failed',
      reason: 'refused',
      ...(job.said ? { said: job.said } : {}),
    };
  }
  // Made, but no address to fetch: as good as still working, until an
  // answer that has one.
  return {
    job: job.id,
    state: job.state === 'done' && job.url ? 'fetching' : 'working',
  };
};

/**
 * The reply with what a finished Higgsfield step's answer said of its jobs:
 * each job's card opened, or carried on, wherever it is.
 */
export const withHiggsfieldJobs = (
  reply: TReply,
  stepId: string,
  jobs: readonly IHiggsfieldJob[],
): TReply => {
  const at = reply.steps.findIndex((step) => step.id === stepId);
  if (reply.steps[at]?.kind !== 'make') {
    return reply;
  }
  let { steps } = reply;
  /** Cards this step opened after its own, kept in the jobs' order. */
  let added = 0;
  jobs.forEach((job) => {
    const made = job.picture ? madeOf(job) : undefined;
    if (!made) {
      return;
    }
    const known = steps.findIndex((step) => step.made?.job === job.id);
    if (known !== -1) {
      const was = steps[known].made as IStudioChatMade;
      if (RANK[made.state] > RANK[was.state]) {
        steps = steps.map((step, index) =>
          index === known ? { ...step, made } : step,
        );
      }
      return;
    }
    if (!steps[at].made) {
      steps = steps.map((step, index) =>
        index === at ? { ...step, made } : step,
      );
      return;
    }
    added += 1;
    const card: IStudioChatStep = {
      id: `${stepId}/${job.id}`,
      kind: 'make',
      state: 'done',
      made,
    };
    steps = [...steps.slice(0, at + added), card, ...steps.slice(at + added)];
  });
  return steps === reply.steps ? reply : { ...reply, steps };
};

/**
 * The reply with a job's picture on its card, once main has it - or, with
 * none, the card saying it could not be brought in.
 */
export const withMadePicture = (
  reply: TReply,
  job: string,
  picture: string | undefined,
  /** The hash of the bytes fetched (`picturesOnce.ts`). */
  hash?: string,
): TReply => {
  // A card read back from the file while the fetch ran reads as not
  // brought in (`settledMade`): the picture, when it comes, still lands.
  const at = reply.steps.findIndex(
    (step) =>
      step.made?.job === job &&
      (step.made.state === 'fetching' ||
        (picture !== undefined && step.made.reason === 'unreadable')),
  );
  if (at === -1) {
    return reply;
  }
  return {
    ...reply,
    steps: reply.steps.map((step, index) => {
      if (index !== at) {
        return step;
      }
      return picture
        ? {
            ...step,
            picture,
            ...(hash ? { pictureHash: hash } : {}),
            made: { job, state: 'done' },
          }
        : { ...step, made: { job, state: 'failed', reason: 'unreadable' } };
    }),
  };
};

/**
 * A card as it reads back from a saved chat, or one rebuilt from Claude
 * Code's own history: a picture still being brought in then was never
 * brought in, as nothing is fetching it now.
 */
export const settledMade = (made: IStudioChatMade): IStudioChatMade =>
  made.state === 'fetching'
    ? { job: made.job, state: 'failed', reason: 'unreadable' }
    : made;
