/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import type { TStudioChatEntry } from '../../common/studioChat';
import type { createTranscripts, IChatTranscript } from './chatTranscript';

/**
 * Each project's chat, read from disk and kept while FluidEQ runs, and
 * written back as it changes.
 *
 * The chats are shared with FluidWallpapers (`studioShare/sharedChats.ts`),
 * so the file can change under the copy kept here: each read and write
 * notes the file as it left it, and `changedOnDisk` says when another app
 * has written it since. Nothing is written while another app holds the
 * chat (`blocked`): what it writes must not be written over. Nor while its
 * file cannot be read: that is shown as empty, never kept as the chat, and
 * asked for again at the next use.
 */

/** The file as last read or written here: when, and how big. */
interface IStamp {
  mtimeMs: number;
  size: number;
}

const stampOf = (file: string): IStamp | undefined => {
  try {
    const { mtimeMs, size } = fs.statSync(file);
    return { mtimeMs, size };
  } catch {
    return undefined;
  }
};

const sameStamp = (a: IStamp | undefined, b: IStamp | undefined) =>
  a?.mtimeMs === b?.mtimeMs && a?.size === b?.size;

const createTranscriptCache = (
  transcripts: ReturnType<typeof createTranscripts>,
  logger?: { warn(message: string): void },
  /** Another app writes this project's chat now: nothing is written here. */
  blocked: (projectId: string) => boolean = () => false,
  /** The chat was written here: its writer is still at work. */
  written: (projectId: string) => void = () => undefined,
  /** A chat that could not be read has been: what showed it is behind. */
  recovered: (projectId: string) => void = () => undefined,
) => {
  const loaded = new Map<string, IChatTranscript>();
  const stamps = new Map<string, IStamp | undefined>();
  /** The chats whose file could not be read when last asked for. */
  const unread = new Set<string>();

  const transcriptOf = (projectId: string): IChatTranscript => {
    const known = loaded.get(projectId);
    if (known) {
      return known;
    }
    let read: IChatTranscript;
    try {
      read = transcripts.read(projectId);
    } catch (error) {
      if (!unread.has(projectId)) {
        unread.add(projectId);
        logger?.warn(`The Studio's chat cannot be read now: ${String(error)}`);
      }
      // For this asking only, and `write` puts nothing of it on disk.
      return { entries: [] };
    }
    loaded.set(projectId, read);
    stamps.set(projectId, stampOf(transcripts.fileOf(projectId)));
    if (unread.delete(projectId)) {
      recovered(projectId);
    }
    return read;
  };

  const write = (projectId: string, transcript: IChatTranscript) => {
    if (blocked(projectId)) {
      logger?.warn(
        "The Studio's chat was not saved: the other app is writing it now",
      );
      return;
    }
    if (unread.has(projectId)) {
      logger?.warn("The Studio's chat was not saved: it cannot be read now");
      return;
    }
    try {
      transcripts.write(projectId, transcript);
      stamps.set(projectId, stampOf(transcripts.fileOf(projectId)));
      written(projectId);
    } catch (error) {
      logger?.warn(`The Studio's chat could not be saved: ${String(error)}`);
    }
  };

  const save = (projectId: string) => write(projectId, transcriptOf(projectId));

  /**
   * The chat with the reply being written in it, as far as it has got: so
   * FluidEQ closing, a crash or a power cut mid-reply leaves what Claude had
   * said and done on disk, where it reads back as stopped and can be carried
   * on (Ivan, 2026-10-09: "the chat needs to recover if the app closes").
   * Written at each step and paragraph rather than each word, which would
   * be a file a few hundred times a reply.
   */
  const saveWith = (
    projectId: string,
    reply: Extract<TStudioChatEntry, { kind: 'claude' }>,
  ) => {
    const transcript = transcriptOf(projectId);
    write(projectId, {
      ...transcript,
      entries: [...transcript.entries, reply],
    });
  };

  return {
    transcriptOf,
    save,
    saveWith,
    /** Read again from disk next time: a new chat was begun. */
    unload: (projectId: string) => {
      loaded.delete(projectId);
      stamps.delete(projectId);
    },
    /**
     * Whether the chat on disk is no longer the one kept here: another app
     * wrote it since it was read or written here. False for a chat not
     * read yet, which is read fresh anyway.
     */
    changedOnDisk: (projectId: string): boolean =>
      loaded.has(projectId) &&
      !sameStamp(stamps.get(projectId), stampOf(transcripts.fileOf(projectId))),
    /** Whether the chat can be read now: where not, nothing is done in it. */
    readable: (projectId: string): boolean => {
      transcriptOf(projectId);
      return !unread.has(projectId);
    },
  };
};

export default createTranscriptCache;
