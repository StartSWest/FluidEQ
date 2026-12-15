/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useRef } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import Glyph from '../community/Glyph';
import { useStudioCopy } from '../studio/useStudioCopy';
import { useTranslation } from '../utils/I18nContext';
import '../styles/SoundAgentHowTo.scss';

/**
 * How "Use your own AI" is used, under the list of AI assistants: open one
 * on a new conversation, ask it in your own words, watch it here. The card
 * used to list connections and leave the rest to the member (Ivan,
 * 2026-12-15: "DUDE WTF you want me to do with this ... how I use codex for
 * example?").
 *
 * The examples are sentences a listener would say, each copied with one
 * press, in the member's language: the assistant reads any.
 */

const EXAMPLES: readonly TranslationKey[] = [
  'soundChat.own.example.concert',
  'soundChat.own.example.harsh',
  'soundChat.own.example.metal',
];

function SoundAgentExample({ text }: { text: string }) {
  const { t } = useTranslation();
  const words = useRef<HTMLSpanElement>(null);
  const copy = useStudioCopy(text, words);
  return (
    <li>
      <button
        type="button"
        className="sound-agent__example"
        aria-label={`${t('soundChat.own.copyExample')}: ${text}`}
        title={t('soundChat.own.copyExample')}
        onClick={copy.copy}
      >
        <span ref={words} className="sound-agent__example-words">
          {t('soundChat.own.quoted', { text })}
        </span>
        <span className="sound-agent__example-mark" aria-hidden="true">
          <Glyph name={copy.done ? 'check' : 'copy'} />
        </span>
      </button>
      {/* Said to a screen reader when it is copied; nothing on screen moves. */}
      <span className="sound-agent__said" role="status">
        {copy.done ? t('studio.maker.copied') : ''}
      </span>
    </li>
  );
}

export default function SoundAgentHowTo({
  canOpen,
}: {
  /** Whether a line above has Open, which the first step then names. */
  canOpen: boolean;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section className="sound-agent__how" aria-labelledby={titleId}>
      <h3 id={titleId} className="sound-agent__how-title">
        {t('soundChat.own.howTitle')}
      </h3>
      <ol className="sound-agent__steps">
        <li className="sound-agent__step">
          <p>
            {canOpen
              ? t('soundChat.own.step.openWith', {
                  open: t('soundChat.own.open'),
                })
              : t('soundChat.own.step.open')}
          </p>
        </li>
        <li className="sound-agent__step">
          <p>{t('soundChat.own.step.ask')}</p>
          <ul className="sound-agent__examples">
            {EXAMPLES.map((key) => (
              <SoundAgentExample key={key} text={t(key)} />
            ))}
          </ul>
        </li>
        <li className="sound-agent__step">
          <p>
            {t('soundChat.own.step.watch', {
              keep: t('soundChat.draft.keep'),
              back: t('studioChat.bringBack'),
            })}
          </p>
        </li>
      </ol>
      {/* Nothing to update by hand: the door serves its tools and its
          instructions live, and FluidEQ keeps each assistant's entry up to
          date itself (`main/soundChat/agentProviders/agentSetup.ts`). */}
      <p className="sound-agent__live">
        <Glyph name="refresh" />
        <span>{t('soundChat.own.live')}</span>
      </p>
    </section>
  );
}
