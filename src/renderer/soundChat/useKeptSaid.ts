/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import type { IStudioChat } from '../../common/studioChat';
import { forgetSoundSaved } from './soundChatStore';

/**
 * "... now plays with this album" is said under the message it was kept
 * on: the next one, or another conversation, is about something else. The
 * chat coming back on screen as it was left is neither.
 */
const useKeptSaid = (chat: IStudioChat | undefined) => {
  const asked = chat
    ? (chat.entries.filter(({ kind }) => kind === 'me').pop()?.id ?? '')
    : undefined;
  const last = useRef<string>(undefined);
  useEffect(() => {
    if (asked === undefined) {
      return;
    }
    if (last.current !== undefined && last.current !== asked) {
      forgetSoundSaved();
    }
    last.current = asked;
  }, [asked]);
};

export default useKeptSaid;
