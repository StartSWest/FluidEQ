/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import ColumnResizer from '../components/ColumnResizer';
import useColumnWidth from '../studio/useColumnWidth';
import { useTranslation } from '../utils/I18nContext';
import {
  holdSoundPaneForSoundChat,
  releaseSoundPaneFromSoundChat,
} from '../utils/soundPane';
import SoundChat from './SoundChat';

/** The least the chat is dragged to: the Studio chat's own. */
const CHAT_MIN = 320;
/** The least the DSP page keeps beside it, with the hairline between. */
const PAGE_MIN = 560;

/**
 * Tune with AI's pane, beside the DSP page: a column of its own with a
 * divider to drag, as the Studio's chat stands beside its stage (Ivan,
 * 2026-12-09: "put the side chat in a separate pane like we do on studio
 * and when user opens it it auto hides the right pane ... and the chat pane
 * will have splitter to resize it same as studio"). It used to take the
 * sound panel's place, at that panel's fixed 313px.
 *
 * While it is up the sound panel is folded to its rail, and comes back as
 * the member left it when the pane closes or the page is left. Its width is
 * the member's drag, remembered apart from the Studio's.
 */
export default function SoundChatColumn() {
  const { t } = useTranslation();
  const column = useRef<HTMLElement>(null);
  const { style, resizer } = useColumnWidth(column, {
    storageKey: 'fluideq.soundChat.width',
    property: '--sound-chat-width',
    least: CHAT_MIN,
    besideLeast: PAGE_MIN,
  });
  useEffect(() => {
    holdSoundPaneForSoundChat();
    return releaseSoundPaneFromSoundChat;
  }, []);
  return (
    <aside ref={column} className="dsp-studio__chat" style={style}>
      <ColumnResizer
        ariaLabel={t('studioChat.resize')}
        valuePercent={resizer.valuePercent}
        onStart={resizer.onStart}
        onDrag={resizer.onDrag}
        onEnd={resizer.onEnd}
        onReset={resizer.onReset}
      />
      <SoundChat />
    </aside>
  );
}
