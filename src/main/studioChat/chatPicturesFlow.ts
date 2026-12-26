/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IStudioChatStep,
  TStudioChatEntry,
} from '../../common/studioChat';
import type { IChatSession } from './chatLaunch';
import type { TChatStreamEvent } from './chatStream';
import { chatPictureKeepingAlphaBytes } from './chatPicture';
import { withMadePicture } from './higgsfieldJobs';
import { fetchMadePicture } from './higgsfieldPicture';
import { createStepPictures } from './madePictures';
import {
  pictureHashOf,
  pictureHashOfFile,
  picturesBefore,
  picturesOnce,
  withPicturesOnce,
} from './picturesOnce';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** A finished Higgsfield picture as the chat keeps it, and its bytes' hash. */
export type TFetchMade = (
  url: string,
  signal: AbortSignal,
) => Promise<{ picture: string; hash: string } | undefined>;

/**
 * A finished Higgsfield picture fetched by main (`higgsfieldPicture.ts`),
 * kept as the chat keeps the pictures Claude makes - a PNG keeps its
 * transparency - and hashed as fetched: Claude's own copy saved into the
 * project is the same bytes, and shows nowhere else (`picturesOnce.ts`).
 */
export const fetchMadeFromWeb: TFetchMade = async (url, signal) => {
  const bytes = await fetchMadePicture(url, { signal });
  const picture = bytes ? chatPictureKeepingAlphaBytes(bytes) : undefined;
  return bytes && picture ? { picture, hash: pictureHashOf(bytes) } : undefined;
};

interface IReplyPicturesDeps {
  /**
   * A finished Higgsfield picture brought in from its address, or undefined
   * when it could not be (`higgsfieldPicture.ts`). Without it a card waits
   * at "bringing it in" until the chat closes.
   */
  fetchMade?: TFetchMade;
  entriesOf(projectId: string): readonly TStudioChatEntry[];
  upsert(projectId: string, entry: TStudioChatEntry): void;
  tell(projectId: string, entry: TStudioChatEntry): void;
  save(projectId: string): void;
  saveWith(projectId: string, reply: TReply): void;
}

/**
 * The pictures a reply's steps carry: those a step wrote into the project
 * (`madePictures.ts`), those Higgsfield finished, brought onto their cards
 * (`higgsfieldJobs.ts`), and each picture shown once in the chat
 * (`picturesOnce.ts`).
 *
 * A fetch is bounded by its size cap and by an AbortSignal that Stop and
 * the end of the project's Claude Code abort - never by a clock: FluidEQ
 * guesses at no other machine's speed. Not by the reply's end either
 * (`session.controller`): a reply usually ends the moment its last wait
 * reports the picture made, while main is still bringing it in, and the
 * job is paid for by then. A server that stalls is also cut off by Node's
 * own fetch, which drops a connection silent for minutes.
 */
export const createReplyPictures = ({
  fetchMade,
  entriesOf,
  upsert,
  tell,
  save,
  saveWith,
}: IReplyPicturesDeps) => {
  /** Higgsfield jobs whose picture is being fetched now, by job id. */
  const fetching = new Set<string>();
  /** The chat each of them is for. */
  const bringing = new Map<string, string>();
  /** What ends each running Claude Code's fetches. */
  const ends = new WeakMap<IChatSession, AbortController>();

  const signalOf = (session: IChatSession) => {
    const known = ends.get(session);
    if (known) {
      return known.signal;
    }
    const controller = new AbortController();
    ends.set(session, controller);
    return controller.signal;
  };

  /** The picture fetched and put on its card, in the reply or the chat. */
  const bringIn = (
    projectId: string,
    session: IChatSession,
    replyId: string,
    job: string,
    url: string,
  ) => {
    if (!fetchMade || fetching.has(job)) {
      return;
    }
    fetching.add(job);
    bringing.set(job, projectId);
    fetchMade(url, signalOf(session))
      .catch(() => undefined)
      .then((made) => {
        fetching.delete(job);
        bringing.delete(job);
        if (session.reply?.id === replyId) {
          // The card is first in order: a copy Claude saved or opened
          // before main's fetch finished gives the picture up to it.
          session.reply = withPicturesOnce(
            withMadePicture(session.reply, job, made?.picture, made?.hash),
            picturesBefore(entriesOf(projectId), replyId),
          );
          saveWith(projectId, { ...session.reply });
          tell(projectId, { ...session.reply });
          return undefined;
        }
        const entries = entriesOf(projectId);
        const ended = entries.find((entry) => entry.id === replyId);
        if (ended?.kind !== 'claude') {
          return undefined;
        }
        // The reply has ended, and later ones may hold the same picture:
        // the whole chat is settled again, and each entry that changed kept.
        const filled = withMadePicture(ended, job, made?.picture, made?.hash);
        const before = entries.map((entry) =>
          entry.id === replyId ? filled : entry,
        );
        picturesOnce(before).forEach((entry, index) => {
          if (entry !== entries[index]) {
            upsert(projectId, entry);
          }
        });
        save(projectId);
        return undefined;
      })
      .catch(() => undefined);
  };

  /** The whole path of the picture file each running Read opens. */
  const sources = new Map<string, string>();
  const stepPictures = createStepPictures();

  return {
    /**
     * An event as the reply takes it: a Read's ending carries the hash of
     * the file it opened, since Claude Code hands a large picture back made
     * smaller, and the file's own bytes are what a picture saved or made is
     * compared with.
     */
    hashed: <T extends TChatStreamEvent>(event: T): T => {
      if (event.type === 'step' && event.source) {
        sources.set(event.step.id, event.source);
      }
      if (event.type !== 'step-end') {
        return event;
      }
      const source = sources.get(event.id);
      sources.delete(event.id);
      const hash =
        source && event.picture ? pictureHashOfFile(source) : undefined;
      return hash ? { ...event, pictureHash: hash } : event;
    },

    /** A step began: the project's pictures as it found them. */
    began: (step: IStudioChatStep, folder: string) =>
      stepPictures.began(step, folder),

    /**
     * A step ended: the pictures it wrote into the project are on it, each
     * Higgsfield job it reported made goes to be brought in, and a picture
     * the chat already shows keeps its line and nothing more.
     */
    ended: (
      projectId: string,
      session: IChatSession,
      event: Extract<TChatStreamEvent, { type: 'step-end' }>,
    ) => {
      if (!session.reply) {
        return;
      }
      const reply = stepPictures.ended(
        session.reply,
        event.id,
        event.failed,
        session.folder,
      );
      event.jobs?.forEach(({ id, url }) => {
        const card = reply.steps.find((step) => step.made?.job === id);
        if (url && card?.made?.state === 'fetching') {
          bringIn(projectId, session, reply.id, id, url);
        }
      });
      session.reply = withPicturesOnce(
        reply,
        picturesBefore(entriesOf(projectId), reply.id),
      );
    },

    /**
     * Whether a picture is still coming in to this chat. Its reply is over by
     * then more often than not, and a chat let go of for being idle took the
     * picture with it: made, paid for, and never seen.
     */
    isBringing: (projectId: string) =>
      [...bringing.values()].includes(projectId),

    /** A reply closed: what its steps began with is let go. */
    forget: (reply: TReply) => {
      stepPictures.forget(reply);
      reply.steps.forEach((step) => sources.delete(step.id));
    },

    /** Stop, or the process ended: its fetches end, and their cards say so. */
    end: (session: IChatSession) => {
      ends.get(session)?.abort();
      ends.delete(session);
    },
  };
};
