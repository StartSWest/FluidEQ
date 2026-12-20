/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import { isSoundChatKey } from '../../common/soundChat/soundChatKeys';
import MenuIcon from '../icons/MenuIcon';
import {
  useStudioChatWork,
  useStudioChatWorkOf,
} from '../studio/chat/studioChatStore';
import { useSmartEq } from './smartEqStore';
import { useSoundChat } from './soundChatStore';

/**
 * What tuning is doing, said on the keys that open its pane (Ivan,
 * 2026-12-11: "show when the chat or smart eq are working"): at work, with
 * the pane out or shut; waiting on the member's answer; or done, with
 * something the shut pane holds that they have not seen - a reply, or a draft
 * to keep.
 */
export type TTuneWork = 'working' | 'waiting' | 'ready';

/** The words for it, after the key's own name. */
export const TUNE_WORK_WORDS: Record<TTuneWork, TranslationKey> = {
  working: 'soundChat.key.working',
  waiting: 'soundChat.key.waiting',
  ready: 'soundChat.key.ready',
};

/**
 * What tuning is doing, every record's at once (`soundChatKeys.ts`): the
 * keys that open the pane say whether any tuning is at work, waits on the
 * member or has something to read.
 */
export const useTuneWork = (): TTuneWork | undefined => {
  const chat = useStudioChatWorkOf(isSoundChatKey);
  const { run } = useSmartEq();
  const { open, kept } = useSoundChat();
  const isSmartAtWork =
    run !== undefined && run.phase !== 'done' && run.phase !== 'failed';
  if (chat === 'waiting') {
    return 'waiting';
  }
  if (chat === 'working' || isSmartAtWork) {
    return 'working';
  }
  return !open && (chat === 'replied' || kept?.kind === 'draft')
    ? 'ready'
    : undefined;
};

/**
 * What one record's tuning is doing, for the record's own place in the
 * Library: its tile and its page's header. Waiting for the output is at
 * work too: it goes on by itself.
 */
export const useRecordTuneWork = (key: string): TTuneWork | undefined => {
  const chat = useStudioChatWork(key);
  const { front, open } = useSoundChat();
  if (chat === 'waiting') {
    return 'waiting';
  }
  if (chat === 'working') {
    return 'working';
  }
  // A reply read in the pane is not news on the tile.
  return chat === 'replied' && !(open && front === key) ? 'ready' : undefined;
};

/**
 * The key's mark: the sparkle, smaller inside a turning ring while tuning is
 * at work. Three dots were tried first, and on a key with no room for its
 * word they read as a menu. One box either way, so the key keeps its size.
 */
export default function SoundTuneMark({
  work,
}: {
  work: TTuneWork | undefined;
}) {
  return (
    <span
      className={`tune-mark${work ? ` is-${work}` : ''}`}
      aria-hidden="true"
    >
      <MenuIcon name="sparkle" />
    </span>
  );
}
