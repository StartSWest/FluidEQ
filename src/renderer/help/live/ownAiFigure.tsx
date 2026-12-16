/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TAgentProviderStates } from 'common/soundChat/agentProviders';
import Glyph from '../../community/Glyph';
import SoundAgentHowTo from '../../soundChat/SoundAgentHowTo';
import { SoundAgentProviderList } from '../../soundChat/SoundAgentProviders';
import { useTranslation } from '../../utils/I18nContext';
import Switch from '../../widgets/Switch';
import '../../styles/Button.scss';
import '../../styles/StudioMaker.scss';
import '../../styles/SoundChat.scss';
import '../../styles/SoundAgent.scss';
import '../../styles/SoundAgentHowTo.scss';

/**
 * "Use your own AI" in Tune with AI's pane, switched on, for its chapter
 * (`helpChapters/dsp.ts`): where FluidEQ stands in each AI assistant, Open
 * beside the ones it can start, and how the card is used.
 *
 * The list and the steps are the card's own components, handed made-up
 * states; the rest is the card's markup as `SoundAgentLink` draws it, which
 * reads the reader's own door, key and assistants - none of which a picture
 * may show.
 */

const nothing = () => undefined;

/** Three assistants on a made-up computer, one just brought up to date. */
const STATES: TAgentProviderStates = {
  'claude-code': { state: 'connected', canOpen: true },
  codex: { state: 'connected', canOpen: true, updated: true },
  copilot: { state: 'connected', canOpen: true },
  cursor: { state: 'missing' },
  gemini: { state: 'missing' },
  antigravity: { state: 'missing' },
  windsurf: { state: 'missing' },
};

export default function OwnAiDrawing() {
  const { t } = useTranslation();
  return (
    <aside className="sound-chat-column" style={{ height: '100%' }}>
      <div className="sound-chat__own">
        <div className="studio-agent sound-agent is-open">
          <div className="studio-agent__head">
            <span className="studio-agent__glyph" aria-hidden="true">
              <Glyph name="studio" />
            </span>
            <div className="studio-agent__words">
              <span className="studio-agent__title">
                {t('soundChat.own.title')}
              </span>
              <span className="studio-agent__text">
                {t('soundChat.own.bodyOn')}
              </span>
            </div>
            <Switch
              id="help-own-ai"
              ariaLabel={t('soundChat.own.title')}
              isOn
              isDisabled={false}
              handleToggle={nothing}
            />
          </div>
          <div className="sound-agent__setup">
            <SoundAgentProviderList
              states={STATES}
              otherAi={
                <div className="sound-agent__other">
                  <span className="sound-agent__provider-name">
                    {t('soundChat.own.other')}
                    <small>{t('soundChat.own.otherHint')}</small>
                  </span>
                  <button type="button" className="button small subtle">
                    <Glyph name="copy" />
                    {t('soundChat.own.copyOther')}
                  </button>
                </div>
              }
            />
            <SoundAgentHowTo canOpen pin={undefined} />
            <div className="sound-agent__key">
              <span className="studio-agent__key">
                <Glyph name="shield" />
                {t('soundChat.own.keyHint')}
              </span>
              <button type="button" className="button small subtle">
                <Glyph name="refresh" />
                {t('studio.agent.newKey')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
