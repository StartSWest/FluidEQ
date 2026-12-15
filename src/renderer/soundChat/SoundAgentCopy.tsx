/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import { useState } from 'react';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import Glyph from '../community/Glyph';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { useSoundAgentDoorOpen } from './soundAgentStore';
import { ownAiPrompt } from './soundStartWords';
import '../styles/SoundAgentHowTo.scss';

/**
 * "Copy for your AI", beside Tune with AI wherever the app offers it, while
 * "Use your own AI" is on (Ivan, 2026-12-15: "I want to have prompts to
 * copy depending on the context same as we do with claude like if I am in
 * an album and choose tune with AI"). It copies what Tune with AI would ask
 * for that record (`ownAiPrompt`), so the member pastes it into a new
 * conversation of their own AI.
 *
 * Its mark turns to a tick once copied, for as long as what it would copy
 * is the same, and the menu it sits in stays open to show it: the words
 * keep their width, and nothing here closes or changes on a clock.
 */
const useOwnAiCopy = () => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<string>();
  const [didFail, setFailed] = useState(false);
  const copy = (pin: ISoundPin | undefined) => {
    const prompt = ownAiPrompt(pin, t);
    navigator.clipboard
      .writeText(prompt)
      .then(() => {
        setCopied(prompt);
        setFailed(false);
        return undefined;
      })
      .catch((error: unknown) => {
        log.error('The prompt for your own AI could not be copied', error);
        setFailed(true);
      });
  };
  return {
    copied,
    didFail,
    copy,
    promptOf: (pin?: ISoundPin) => ownAiPrompt(pin, t),
  };
};

/**
 * A row of a Library menu, after Tune with AI. `pinOf` names the record:
 * a song is read from the Library first, for the name its pin carries.
 */
export function SoundAgentCopyRow({
  pinOf,
}: {
  pinOf: () => Promise<ISoundPin | undefined>;
}) {
  const { t } = useTranslation();
  const isOn = useSoundAgentDoorOpen();
  const { copied, didFail, copy } = useOwnAiCopy();
  if (!isOn) {
    return null;
  }
  return (
    <button
      type="button"
      title={t('soundChat.own.copyForHint')}
      onClick={() => {
        pinOf()
          .then((pin) => pin && copy(pin))
          .catch((error: unknown) =>
            log.error('The record could not be read for your own AI', error),
          );
      }}
    >
      <MenuIcon
        name={copied && !didFail ? 'check' : 'duplicate'}
        className="library-list__menu-icon"
      />
      <span>{t('soundChat.own.copyFor')}</span>
      <span className="sound-agent__said" role="status">
        {copied && !didFail ? t('soundChat.own.copiedFor') : ''}
      </span>
    </button>
  );
}

/**
 * A key beside a Tune with AI key: what plays, or with nothing playing,
 * the sound as it is.
 */
export function SoundAgentCopyKey({ pin }: { pin: ISoundPin | undefined }) {
  const { t } = useTranslation();
  const isOn = useSoundAgentDoorOpen();
  const { copied, didFail, copy, promptOf } = useOwnAiCopy();
  if (!isOn) {
    return null;
  }
  const isCopied = !didFail && copied === promptOf(pin);
  return (
    <button
      type="button"
      className="button small subtle sound-agent-copy"
      title={t('soundChat.own.copyForHint')}
      onClick={() => copy(pin)}
    >
      <Glyph name={isCopied ? 'check' : 'copy'} />
      {t('soundChat.own.copyFor')}
      <span className="sound-agent__said" role="status">
        {isCopied ? t('soundChat.own.copiedFor') : ''}
      </span>
    </button>
  );
}
