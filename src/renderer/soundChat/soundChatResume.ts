/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IStudioChat } from '../../common/studioChat';
import {
  chatStartsWithPin,
  type ISoundPin,
} from '../../common/soundChat/soundPins';
import {
  newStudioChat,
  openPastStudioChat,
} from '../studio/chat/studioChatStore';

/**
 * Tune with AI asked for from the Library with a song or an album: the
 * conversation follows the record (Ivan, 2026-12-10: "if there is a
 * conversation already existing for that, load that one instead of creating
 * a new one, so we kind of link conversations to work and albums").
 *
 * A conversation is about the reference its first message pinned, and that
 * message's first line is what a kept chat is titled with (`titleOf`), so
 * nothing new is stored to link them. In order: the open chat is this
 * record's and stays; an earlier chat of this record comes back and the open
 * one joins the list; otherwise a chat under way gives way to a new one, and
 * an empty one is simply used. One a reply is running in is left alone, as
 * main would leave it.
 */
/**
 * How the pane answered: on a conversation this record already had, on a
 * new one, which has nothing in it yet, or on one a reply is running in,
 * which nothing may be added to behind the member's back.
 */
export type TSoundChatAnswer = 'kept' | 'new' | 'busy';

const resumeOrStartSoundChat = async (
  pin: ISoundPin,
  open: IStudioChat,
): Promise<TSoundChatAnswer> => {
  if (open.busy) {
    return 'busy';
  }
  const first = open.entries.find((entry) => entry.kind === 'me');
  if (first && chatStartsWithPin(first.text, pin)) {
    return 'kept';
  }
  const past = (await window.electron?.ipcRenderer?.studioChatPast?.()) ?? [];
  const same = past.find((one) => chatStartsWithPin(one.title, pin));
  if (same) {
    await openPastStudioChat(same.id);
    return 'kept';
  }
  if (open.entries.length > 0) {
    await newStudioChat();
  }
  return 'new';
};

export default resumeOrStartSoundChat;
