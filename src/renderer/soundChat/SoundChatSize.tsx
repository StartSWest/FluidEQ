/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import Glyph from '../community/Glyph';
import StudioChatZoom from '../studio/chat/StudioChatZoom';
import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';

/**
 * The size of the words in Tune with AI's pane, from its head: the Studio
 * chat's own choice (`StudioChatZoom`), which that chat keeps behind its ⋯
 * and this pane had only on Ctrl and the wheel, where nobody found it
 * (Ivan, 2026-12-11: "where is the chat zoom size like we have on Studio?").
 */
export default function SoundChatSize() {
  const { t } = useTranslation();
  const popover = useChatPopover();
  return (
    <>
      <button
        ref={popover.setAnchor}
        type="button"
        className="studio-chat__icon"
        title={t('studioChat.zoom.label')}
        aria-label={t('studioChat.zoom.label')}
        aria-expanded={popover.isOpen}
        aria-haspopup="dialog"
        onClick={popover.toggle}
      >
        <Glyph name="zoom-in" />
      </button>
      <AnchoredMenu
        anchor={popover.anchor}
        isOpen={popover.isOpen}
        role="dialog"
        className="studio-chat-pop studio-chat-pop--menu"
        ariaLabel={t('studioChat.zoom.label')}
      >
        <div className="studio-chat-pop__row">
          <span>{t('studioChat.zoom.label')}</span>
          <StudioChatZoom />
        </div>
      </AnchoredMenu>
    </>
  );
}
