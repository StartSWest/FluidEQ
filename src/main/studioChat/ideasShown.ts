/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import {
  MAX_IDEA_LINE,
  MAX_IDEA_NAME,
  MAX_IDEA_SOUND,
  type IStudioIdeaCard,
} from '../../common/studioIdeas';
import writeFileAtomically from '../atomicWrite';

/**
 * Every idea the Studio's chat has shown this member, in any chat, newest
 * last: what the assistant reads before it proposes more, so it never shows
 * the same thing twice. A model asked for four more in a fresh chat has
 * nothing of the last one in mind, and four more in the same chat drifted
 * back to what it had just shown (Ivan, 2026-12-11: "don't show same ideas").
 *
 * Words only, never a picture's source: what an idea was is what must not
 * come back, and its code is the chat's own business.
 */

const FILE = 'studio-ideas-shown.json';
/** As many as a model reads in one glance; the oldest go first. */
const MOST = 60;

export interface IShownIdea {
  name: string;
  line: string;
  sound?: string;
  /** When it was shown, ms since the epoch. */
  at: number;
}

export interface IIdeasShown {
  /** Oldest first. */
  list(): IShownIdea[];
  add(ideas: readonly IStudioIdeaCard[], at: number): void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const wordsOf = (raw: unknown, most: number) =>
  typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, most) : undefined;

/** The file as written, as nothing where it is not a list of ideas. */
export const readShownIdeas = (raw: unknown): IShownIdea[] =>
  (Array.isArray(raw) ? raw : []).flatMap((each): IShownIdea[] => {
    if (!isRecord(each)) {
      return [];
    }
    const name = wordsOf(each.name, MAX_IDEA_NAME);
    const line = wordsOf(each.line, MAX_IDEA_LINE);
    const sound = wordsOf(each.sound, MAX_IDEA_SOUND);
    const at =
      typeof each.at === 'number' && Number.isFinite(each.at) ? each.at : 0;
    return name && line
      ? [{ name, line, ...(sound ? { sound } : {}), at }]
      : [];
  });

/** A name as two ideas are told apart by: its words, not its spelling. */
export const ideaNameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** The earlier ideas as the assistant is reminded of them. */
export const shownLines = (shown: IIdeasShown) =>
  shown
    .list()
    .map(
      ({ name, line, sound }) =>
        `- "${name}"${sound ? ` (${sound})` : ''}: ${line}`,
    )
    .join('\n');

const createIdeasShown = (
  userDataDir: string,
  logger?: { warn(message: string): void },
): IIdeasShown => {
  const file = path.join(userDataDir, FILE);
  const list = (): IShownIdea[] => {
    try {
      return readShownIdeas(JSON.parse(fs.readFileSync(file, 'utf8')));
    } catch {
      // None shown yet, or a file nobody can read: nothing to keep away from.
      return [];
    }
  };
  return {
    list,
    add: (ideas, at) => {
      const kept = [
        ...list(),
        ...ideas.map(({ name, line, sound }) => ({
          name,
          line,
          ...(sound ? { sound } : {}),
          at,
        })),
      ].slice(-MOST);
      try {
        writeFileAtomically(file, JSON.stringify(kept));
      } catch (error) {
        logger?.warn(`Could not keep the ideas shown: ${String(error)}`);
      }
    },
  };
};

export default createIdeasShown;
