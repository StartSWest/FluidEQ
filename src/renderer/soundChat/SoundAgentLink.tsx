/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useId, useRef, useState } from 'react';
import type { IStudioAgentDoor } from '../../common/studioAgent';
import Glyph from '../community/Glyph';
import {
  AGENT_ASSISTANTS,
  type TAgentAssistant,
} from '../studio/studioAgentSetup';
import { selectAll, useStudioCopy } from '../studio/useStudioCopy';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import '../styles/StudioMaker.scss';
import { shownSoundAgentMessage, soundAgentMessage } from './soundAgentSetup';

/**
 * "Use your own AI", in Tune with AI's pane: the switch that opens FluidEQ's
 * sound tools to an assistant of the member's own, and the setup to hand it
 * (Ivan, 2026-12-10: "use your ai ... similar to what we did for scenes
 * studio"). The Studio's own card (`StudioAgentLink.tsx`) for another door:
 * the same switch, key and three assistants, in the same words, so somebody
 * who connected their AI to the Studio already knows this one.
 */

/** What an assistant knows this door as, apart from the Studio's `fluideq`. */
const SERVER_NAME = 'fluideq-sound';

const NAMES = {
  claude: 'studio.agent.claude',
  codex: 'studio.agent.codex',
  other: 'studio.agent.other',
} as const;

const bridge = () => window.electron?.ipcRenderer;

export default function SoundAgentLink() {
  const { t } = useTranslation();
  const id = useId();
  const setupId = useId();
  const [door, setDoor] = useState<IStudioAgentDoor>();
  const [busy, setBusy] = useState(false);
  // Other first (Ivan, 2026-12-15: "make other the default selected"): the
  // general instructions any assistant can follow, before one named product's.
  const [assistant, setAssistant] = useState<TAgentAssistant>('other');
  const setupRef = useRef<HTMLPreElement>(null);

  // Main's answer, whichever asked last; one that failed leaves what stood.
  const adopt = (answer: Promise<IStudioAgentDoor> | undefined) => {
    setBusy(true);
    (answer ?? Promise.resolve(undefined))
      .then((next) => {
        if (next) {
          setDoor(next);
        }
        return undefined;
      })
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    let isMounted = true;
    bridge()
      ?.getSoundAgentDoor?.()
      .then((next) => {
        if (isMounted) {
          setDoor(next);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, []);

  const url = door?.open ? door.url : undefined;
  const key = door?.open ? door.key : undefined;
  const setup =
    url && key ? soundAgentMessage(assistant, url, key, SERVER_NAME) : '';
  const copy = useStudioCopy(setup, setupRef);
  // Refused, the whole setup is shown and selected, so Ctrl+C has it all.
  useEffect(() => {
    if (copy.refused) {
      selectAll(setupRef.current);
    }
  }, [copy.refused, setup]);

  return (
    <div className={`studio-agent sound-agent${url ? ' is-open' : ''}`}>
      <div className="studio-agent__head">
        <span className="studio-agent__glyph" aria-hidden="true">
          <Glyph name="studio" />
        </span>
        <div className="studio-agent__words">
          <label className="studio-agent__title" htmlFor={id}>
            {t('soundChat.own.title')}
          </label>
          <span className="studio-agent__text">{t('soundChat.own.body')}</span>
        </div>
        <Switch
          id={id}
          ariaLabel={t('soundChat.own.title')}
          isOn={door?.open === true}
          isDisabled={!door || busy}
          handleToggle={() => adopt(bridge()?.setSoundAgentDoor?.(!door?.open))}
        />
      </div>
      {door?.failed && (
        <p className="studio-notice" role="alert">
          {t('studio.agent.failed')}
        </p>
      )}
      {url && key && (
        <div id={setupId} className="studio-agent__setup">
          <div className="studio-agent__setup-head">
            <span className="studio-agent__setup-title">
              {t('studio.agent.setupTitle')}
            </span>
            <div
              className="studio-agent__assistants"
              role="group"
              aria-label={t('studio.agent.assistant')}
            >
              {AGENT_ASSISTANTS.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="studio-idea"
                  aria-pressed={name === assistant}
                  onClick={() => setAssistant(name)}
                >
                  {t(NAMES[name])}
                </button>
              ))}
            </div>
          </div>
          <pre
            ref={setupRef}
            className="studio-prompt studio-agent__code"
            role="region"
            // A scrolling box must take focus, or no keyboard can scroll it
            // (WCAG 2.1.1); the region role and label say what it is.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            aria-label={t('studio.agent.setupTitle')}
          >
            {copy.refused
              ? setup
              : shownSoundAgentMessage(assistant, url, key, SERVER_NAME)}
          </pre>
          <span className="studio-agent__hint">{t('soundChat.own.paste')}</span>
          <div className="studio-maker__row">
            <button type="button" className="button small" onClick={copy.copy}>
              <Glyph name={copy.done ? 'check' : 'copy'} />
              {t(copy.done ? 'studio.maker.copied' : 'studio.agent.copy')}
            </button>
            <button
              type="button"
              className="button small subtle"
              disabled={busy}
              onClick={() => adopt(bridge()?.newSoundAgentKey?.())}
            >
              <Glyph name="refresh" />
              {t('studio.agent.newKey')}
            </button>
          </div>
          <span className="studio-agent__key">
            <Glyph name="shield" />
            {t('studio.agent.keyHint')}
          </span>
          {copy.refused && (
            <p className="studio-notice" role="status">
              {t('studio.agent.copyFailed')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
