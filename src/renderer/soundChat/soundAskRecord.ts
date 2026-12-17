/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import { isSoundChatKey } from '../../common/soundChat/soundChatKeys';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import { readStudioChat } from '../studio/chat/studioChatStore';
import { readSoundChat, soundTabOf } from './soundChatStore';
import {
  answeredPins,
  keepForPin,
  soundChatRecord,
  soundDraftRecord,
  type TSoundKeepFor,
} from './soundKeep';

/**
 * Which record a tuning's ask is about. Several tunings ask the window at
 * once (`soundChatKeys.ts`), and the conversation the pane shows is only
 * one of them: a draft from an album tuned in another tab read the shown
 * conversation's pins, and was named after, and kept for, the record in
 * front. Each ask says which tuning sent it; its record is that tuning's.
 */

/** The tuning asking, by its key; the general one from a main of before. */
export const chatOfAsk = (ask: { chat?: unknown }): string =>
  isSoundChatKey(ask.chat) ? ask.chat : SOUND_CHAT_KEY;

/** The open conversation, where it is the asking tuning's. */
const openOf = (chat: string) => {
  const open = readStudioChat();
  return open?.projectId === chat ? open : undefined;
};

/**
 * The pins of what the asking tuning is answering: the message its shown
 * conversation answers, or the record its tab was opened for.
 */
export const pinsOfAsk = (ask: { chat?: unknown }): ISoundPin[] => {
  const chat = chatOfAsk(ask);
  const answered = answeredPins(openOf(chat));
  if (answered.length > 0) {
    return answered;
  }
  const pin = soundTabOf(chat)?.pin;
  return pin ? [pin] : [];
};

/** The record a draft the asking tuning put on is kept for. */
export const recordOfAsk = (ask: {
  chat?: unknown;
}): TSoundKeepFor | undefined => {
  const chat = chatOfAsk(ask);
  // The general tuning, and the member's own AI that asks through it: the
  // message answered, or the record Tune with AI was pressed on.
  if (chat === SOUND_CHAT_KEY) {
    return soundDraftRecord(openOf(chat), readSoundChat().asked?.pin);
  }
  const pin = soundTabOf(chat)?.pin;
  return soundChatRecord(openOf(chat)) ?? (pin ? keepForPin(pin) : undefined);
};
