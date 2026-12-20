/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { asRecordName } from '../recordName';
import {
  SOUND_PIN_WORDS,
  SOUND_PINS_MAX,
  cleanPinName,
  type ISoundPin,
  type TSoundPinKind,
} from './soundPins';

/**
 * The pins a message was sent with, read back from its first line
 * (`pinsLine` wrote it). What a conversation is about is what its first
 * message pinned, and that stays on the box for the whole conversation
 * (Ivan, 2026-12-10: "the original pin always needs to stay if working on
 * same thing on that conversation, so the agent doesn't lose context"): a
 * chat come back to after a restart, or from Past chats, has its pins again
 * from here, with nothing stored beside the chat itself.
 */

const KIND_OF = new Map<string, TSoundPinKind>(
  (Object.keys(SOUND_PIN_WORDS) as TSoundPinKind[]).map((kind) => [
    SOUND_PIN_WORDS[kind],
    kind,
  ]),
);

/** `@word "name"` with an optional `id:x`, or the bare `@output`. */
const PIN = /@([a-z]+)(?:\s+"([^"]*)"(?:\s+id:([\w.:-]+))?)?/g;

const pinsOfMessage = (text: string): ISoundPin[] => {
  const line = text.split(/\r?\n/)[0];
  if (!line.trimStart().startsWith('@')) {
    return [];
  }
  return Array.from(line.matchAll(PIN))
    .flatMap(([, word, name, id]): ISoundPin[] => {
      const kind = KIND_OF.get(word);
      if (kind === 'output') {
        return [{ kind, name: '' }];
      }
      return kind && name
        ? [{ kind, name: cleanPinName(name), ...(id ? { id } : {}) }]
        : [];
    })
    .slice(0, SOUND_PINS_MAX);
};

/**
 * A message as the chat shows it to the member. The pins go with every
 * message so the assistant keeps them; read back by a person, the same line
 * over every bubble is noise and an album's id is forty letters of hex. So
 * the ids are left out, and a pin line that only repeats the one before it
 * is not shown again: it appears where the reference is set, and again
 * where it changes.
 */
export const shownSoundMessage = (
  text: string,
  before: string | undefined,
): string => {
  const [line, ...rest] = text.split(/\r?\n/);
  if (!line.trimStart().startsWith('@') || pinsOfMessage(line).length === 0) {
    return text;
  }
  const body = rest.join('\n').trim();
  const repeats = before !== undefined && before.split(/\r?\n/)[0] === line;
  return repeats && body
    ? body
    : `${asRecordName(line.replace(/\s+id:[\w.:-]+/g, ''))}\n\n${body}`.trim();
};

export default pinsOfMessage;
