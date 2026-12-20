/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import type {
  IStudioChatStep,
  TStudioChatEntry,
} from '../../common/studioChat';

/**
 * Every picture once in a chat (Ivan, 2026-11-29: "we don't want
 * duplicates, we need to fix this properly").
 *
 * A Higgsfield picture used to come back three times: on the generation's
 * card, again when Claude saved it into `art/` ("Imagen skyline-wide.png
 * creada"), and again when Claude opened it to look ("Leyó …"). Now each
 * picture is shown on the first step, in the chat's order, that carries it;
 * a later step carrying the same picture keeps its line and nothing more.
 *
 * "The same picture" is decided by content, never by name: a hash of the
 * image's own bytes - the file a step wrote or read, read from disk, or
 * the bytes a tool handed back when there is no file to read. A crop, an
 * edit or a resized copy is other bytes, a picture of its own, and shows.
 * The Higgsfield card is first in order, so it keeps the picture even when
 * Claude's own download of it finished before main's did.
 *
 * Looks are never folded away: each is a capture of the stage, the point
 * of which is seeing every one.
 */

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** A picture file larger than this is not hashed: no chat picture is one. */
const MAX_HASHED_BYTES = 64 * 1024 * 1024;
const PICTURE_FILE = /\.(png|jpe?g|webp|gif)$/i;
/** A hash as saved chats keep it (`chatTranscript.ts`). */
export const PICTURE_HASH = /^[0-9a-f]{32}$/;

/** The hash of an image's bytes: 128 bits of SHA-256, as hex. */
export const pictureHashOf = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex').slice(0, 32);

/** The hash of the bytes in a base64 data URL, or undefined if it is none. */
export const pictureHashOfDataUrl = (dataUrl: string): string | undefined => {
  const comma = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || comma === -1) {
    return undefined;
  }
  return pictureHashOf(Buffer.from(dataUrl.slice(comma + 1), 'base64'));
};

/**
 * The hash of a picture file's bytes, or undefined when `file` is not a
 * plain picture file that can be read now. Claude Code hands back a large
 * picture made smaller, so the file itself is what is compared, not what
 * Claude was shown.
 */
export const pictureHashOfFile = (file: string): string | undefined => {
  if (!PICTURE_FILE.test(file)) {
    return undefined;
  }
  try {
    const stats = fs.statSync(file);
    return stats.isFile() && stats.size <= MAX_HASHED_BYTES
      ? pictureHashOf(fs.readFileSync(file))
      : undefined;
  } catch {
    return undefined;
  }
};

const folds = (step: IStudioChatStep) =>
  step.kind !== 'look' && step.pictureHash !== undefined;

/**
 * The reply with each picture shown once: on its first step, after the
 * pictures `before` it in the chat. The same reply when nothing changed.
 */
export const withPicturesOnce = (
  reply: TReply,
  before: ReadonlySet<string> = new Set(),
): TReply => {
  const seen = new Set(before);
  let changed = false;
  const steps = reply.steps.map((step) => {
    if (!folds(step)) {
      return step;
    }
    const hash = step.pictureHash as string;
    if (!seen.has(hash)) {
      if (step.picture) {
        seen.add(hash);
      }
      return step;
    }
    if (!step.picture) {
      return step;
    }
    changed = true;
    const { picture: _shownAbove, ...compact } = step;
    return compact;
  });
  return changed ? { ...reply, steps } : reply;
};

/** The hashes of the pictures shown in the chat before the entry `id`. */
export const picturesBefore = (
  entries: readonly TStudioChatEntry[],
  id: string,
): Set<string> => {
  const seen = new Set<string>();
  entries.some((entry) => {
    if (entry.id === id) {
      return true;
    }
    if (entry.kind === 'claude') {
      entry.steps.forEach((step) => {
        if (folds(step)) {
          seen.add(step.pictureHash as string);
        }
      });
    }
    return false;
  });
  return seen;
};

/**
 * A whole chat with each picture once, in order: for a chat rebuilt from
 * Claude Code's history, and for a picture that landed in a reply after
 * later ones were written. Entries that did not change are the same objects.
 */
export const picturesOnce = (
  entries: readonly TStudioChatEntry[],
): TStudioChatEntry[] => {
  const seen = new Set<string>();
  return entries.map((entry) => {
    if (entry.kind !== 'claude') {
      return entry;
    }
    const once = withPicturesOnce(entry, seen);
    once.steps.forEach((step) => {
      if (folds(step)) {
        seen.add(step.pictureHash as string);
      }
    });
    return once;
  });
};
