/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import {
  isSoundChatKey,
  soundChatFolderName,
} from '../../common/soundChat/soundChatKeys';

/**
 * The name of a chat's folders in FluidEQ's own chat folder - its
 * conversation and its Claude Code's brief and door address alike: a
 * scene's by its id; a record's tuning (`soundChatKeys.ts`) by its
 * folder's name, beside the general one's. A record's key holds its whole
 * id - a YouTube song's is a hex of its address, title and channel - and
 * Windows refuses a folder's name past 255 characters: the folder for
 * Claude Code's brief was named for the whole key, could not be made, and
 * the member's message sat unanswered with nothing said (2026-12-18, a
 * 382-character name).
 */
const chatFolderName = (projectId: string): string =>
  isSoundChatKey(projectId) && projectId !== SOUND_CHAT_KEY
    ? `${encodeURIComponent(SOUND_CHAT_KEY)}-${soundChatFolderName(projectId)}`
    : encodeURIComponent(projectId);

export default chatFolderName;
