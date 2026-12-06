/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import '../../styles/StudioChatAsk.scss';

/**
 * Over a chat FluidWallpapers is answering in now. The two apps share each
 * project's chat (`main/studioShare/sharedChats.ts`) and write it one at a
 * time, so what the member sends here waits in the queue and goes once
 * FluidWallpapers' reply ends. Main reads the chat again as it goes
 * (`studio-chat-shared`), so its reply shows here and this line leaves by
 * itself.
 */
export default function StudioChatElsewhere() {
  const { t } = useTranslation();
  return (
    <p className="studio-chat__ask is-elsewhere" role="status">
      <span className="studio-chat__ask-mark" aria-hidden="true">
        <Glyph name="monitor" />
      </span>
      <span className="studio-chat__ask-content">
        <span className="studio-chat__ask-title">
          {t('studioChat.elsewhere.title')}
        </span>
        <span className="studio-chat__ask-body">
          {t('studioChat.elsewhere.body')}
        </span>
      </span>
      <span className="studio-chat__elsewhere-lamp" aria-hidden="true" />
    </p>
  );
}
