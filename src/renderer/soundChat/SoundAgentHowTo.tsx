/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useRef } from 'react';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import Glyph from '../community/Glyph';
import { useStudioCopy } from '../studio/useStudioCopy';
import { useTranslation } from '../utils/I18nContext';
import useOwnAiRequest from './useOwnAiRequest';
import '../styles/SoundAgentHowTo.scss';

/**
 * How "Use your own AI" is used, under the list of AI assistants: open one
 * on a new conversation, ask it in your own words, watch it here. The card
 * used to list connections and leave the rest to the member (Ivan,
 * 2026-12-15: "DUDE WTF you want me to do with this ... how I use codex for
 * example?").
 *
 * What to ask is written for the member, one request and one press to copy
 * it (Ivan, 2026-12-16: "same as with claude when I click tune with AI it
 * already prefill the prompt in that right pane ... if I right click in a
 * song it prefills the prompt to tune that song, if I do on album it does
 * for album", "generic is fine and a single copy button"): the record Tune
 * with AI was pressed on, from the Library, the DSP bar or Auto EQ, or the
 * sound as it is when it was opened on none. It replaced three example
 * sentences and a "Copy for your AI" row in every menu, which made the
 * member copy from one place and watch in another.
 */

function SoundAgentExample({
  text,
  isWriting,
}: {
  text: string;
  /** Not whole yet: `text` holds its place, unseen and not to be copied. */
  isWriting: boolean;
}) {
  const { t } = useTranslation();
  const words = useRef<HTMLSpanElement>(null);
  const copy = useStudioCopy(text, words);
  return (
    <li>
      <button
        type="button"
        className={`sound-agent__example${isWriting ? ' is-writing' : ''}`}
        disabled={isWriting}
        aria-busy={isWriting}
        aria-label={
          isWriting
            ? t('soundChat.own.copyExample')
            : `${t('soundChat.own.copyExample')}: ${text}`
        }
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

/**
 * The request to paste into the member's AI, with what it is for over it:
 * the second step of the card while the card is unfolded, and on its own
 * under the assistant's line once the card has folded, so it is always one
 * press away (`SoundAgentLink`).
 */
export function SoundAgentRequest({ pin }: { pin: ISoundPin | undefined }) {
  const { t } = useTranslation();
  const request = useOwnAiRequest(pin);
  return (
    <>
      <p>{t('soundChat.own.step.ask')}</p>
      <ul className="sound-agent__examples">
        <SoundAgentExample text={request.text} isWriting={request.isWriting} />
      </ul>
    </>
  );
}

export default function SoundAgentHowTo({
  canOpen,
  pin,
}: {
  /** Whether a line above has Open, which the first step then names. */
  canOpen: boolean;
  /** The record Tune with AI was pressed on; none for the sound as it is. */
  pin: ISoundPin | undefined;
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
          <SoundAgentRequest pin={pin} />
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
