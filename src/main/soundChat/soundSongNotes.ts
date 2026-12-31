/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { randomBytes } from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  isPlayerSongId,
  isSongNote,
  playerSongIdsIn,
  songNotesIn,
} from '../../common/soundChat/songNote';
import writeFileAtomically from '../atomicWrite';
import type { IMcpTool } from '../studioAgent/mcpProtocol';

/**
 * The notes an AI assistant knows other players' songs by (`songNote.ts`),
 * and the song each one is, kept in one small file beside the tunings'
 * folders and never sent.
 *
 * Read and written where words leave for an assistant or come back from one,
 * and nowhere else: a message on its way to Claude Code, its stream, a call
 * of a tool. On this side of that line everything - the chat's file, its
 * pins, Keep, the member's own AI's log - holds the song's own id, as it did
 * before notes, so what was saved then goes on working. An id an assistant
 * was given before notes is still an id its tools take.
 */

const FILE = 'song-notes.json';
/** Most notes kept: past it the one not used for longest goes. */
const MOST = 2000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const createSoundSongNotes = (
  folder: string,
  logger?: { warn(message: string): void },
) => {
  const file = path.join(folder, FILE);
  /** Each song's id by its note, the one used last at the end. */
  let songs: Map<string, string> | undefined;
  const notes = new Map<string, string>();

  /** The file, read once; a file that is not ours is no notes at all. */
  const known = (): Map<string, string> => {
    if (songs) {
      return songs;
    }
    const read = new Map<string, string>();
    songs = read;
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      // None made yet, or unreadable: the notes start again.
      return read;
    }
    const kept = isRecord(raw) && isRecord(raw.notes) ? raw.notes : {};
    Object.entries(kept).forEach(([note, id]) => {
      if (isSongNote(note) && isPlayerSongId(id)) {
        read.set(note, id);
        notes.set(id, note);
      }
    });
    return read;
  };

  const save = (all: Map<string, string>) => {
    try {
      fs.mkdirSync(folder, { recursive: true });
      writeFileAtomically(
        file,
        JSON.stringify({ notes: Object.fromEntries(all) }),
      );
    } catch (error) {
      logger?.warn(`A song's note was not kept: ${String(error)}`);
    }
  };

  const used = (all: Map<string, string>, note: string, id: string) => {
    all.delete(note);
    all.set(note, id);
  };

  const noteOf = (id: string): string => {
    const all = known();
    const had = notes.get(id);
    if (had) {
      used(all, had, id);
      return had;
    }
    const note = `song-${randomBytes(12).toString('hex')}`;
    all.set(note, id);
    notes.set(id, note);
    [...all].slice(0, Math.max(0, all.size - MOST)).forEach(([old, song]) => {
      all.delete(old);
      notes.delete(song);
    });
    save(all);
    return note;
  };

  /** `text` as an assistant may have it: each song's note, never its id. */
  const hide = (text: string): string =>
    text.replace(playerSongIdsIn(), noteOf);

  /** An assistant's `text` with its notes read; one not known stays as is. */
  const show = (text: string): string =>
    text.replace(songNotesIn(), (note) => {
      const all = known();
      const id = all.get(note);
      if (id === undefined) {
        return note;
      }
      used(all, note, id);
      return id;
    });

  const showIn = (value: unknown): unknown => {
    if (typeof value === 'string') {
      return show(value);
    }
    if (Array.isArray(value)) {
      return value.map(showIn);
    }
    return isRecord(value)
      ? Object.fromEntries(
          Object.entries(value).map(([key, one]) => [key, showIn(one)]),
        )
      : value;
  };

  return {
    hide,
    show,
    /** The tools as an assistant calls them: notes in, and notes out. */
    tools: (tools: readonly IMcpTool[]): IMcpTool[] =>
      tools.map((tool) => ({
        ...tool,
        call: async (args) => {
          const result = await tool.call(
            Object.fromEntries(
              Object.entries(args).map(([key, one]) => [key, showIn(one)]),
            ),
          );
          return {
            ...result,
            content: result.content.map((part) =>
              part.type === 'text' ? { ...part, text: hide(part.text) } : part,
            ),
          };
        },
      })),
  };
};

export type TSoundSongNotes = ReturnType<typeof createSoundSongNotes>;
