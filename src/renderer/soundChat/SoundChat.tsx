/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import { withPins } from '../../common/soundChat/soundPins';
import Glyph from '../community/Glyph';
import StudioChatAsk from '../studio/chat/StudioChatAsk';
import StudioChatComposer from '../studio/chat/StudioChatComposer';
import StudioChatContext from '../studio/chat/StudioChatContext';
import StudioChatPast from '../studio/chat/StudioChatPast';
import StudioChatQueue from '../studio/chat/StudioChatQueue';
import StudioChatSetup from '../studio/chat/StudioChatSetup';
import StudioChatThread from '../studio/chat/StudioChatThread';
import {
  setChatDraftStage,
  setChatDraftText,
  useChatDraft,
} from '../studio/chat/chatDraftStore';
import {
  checkStudioChat,
  loadStudioChat,
  newStudioChat,
  restoreStudioChatVersion,
  retryStudioChat,
  sendNowStudioChat,
  sendToStudioChat,
  stopStudioChat,
  unqueueStudioChat,
  useStudioChat,
} from '../studio/chat/studioChatStore';
import useChatZoomWheel from '../studio/chat/useChatZoomWheel';
import { useTranslation } from '../utils/I18nContext';
import {
  SoundChatEmpty,
  SoundDraftLine,
  SoundProgressLine,
} from './SoundChatParts';
import {
  clearSoundPins,
  closeSoundChat,
  readSoundChat,
  tellSoundChatFront,
} from './soundChatStore';
import SoundPinPicker, { type ISoundPinPickerHandle } from './SoundPinPicker';
import SoundAgentLink from './SoundAgentLink';
import SoundPinRow from './SoundPinRow';
import '../styles/SoundPins.scss';
import '../styles/StudioChat.scss';
import '../styles/SoundCard.scss';
import '../styles/SoundChat.scss';

/**
 * Tune with AI (Ivan, 2026-12-09): the Studio's chat, in the sound panel of
 * the DSP page, on another brief and other tools. The member names a
 * reference, the assistant measures and puts a draft on, and the member
 * hears it beside the sound from before and keeps it or goes back.
 *
 * Every part of the conversation is the Studio chat's own - the thread, the
 * replies, the cards that ask, the queue, the box, the past chats - on the
 * same store. While this pane is up, main's chat is the sound chat
 * (`sound-chat-front`), so what those parts load and send is this one; as it
 * goes, the open project's chat is theirs again.
 */
export default function SoundChat() {
  const { t } = useTranslation();
  const { availability, chat, ask, zoom } = useStudioChat();
  const pane = useRef<HTMLElement>(null);
  useChatZoomWheel(pane);
  const [view, setView] = useState<'chat' | 'past' | 'own'>('chat');
  const draft = useChatDraft(SOUND_CHAT_KEY);
  const setDraft = (text: string) => setChatDraftText(SOUND_CHAT_KEY, text);
  const picker = useRef<ISoundPinPickerHandle>(null);

  useEffect(() => {
    checkStudioChat().catch(() => undefined);
    tellSoundChatFront(true)
      .then(loadStudioChat)
      .catch(() => undefined);
    const onFocus = () => {
      checkStudioChat().catch(() => undefined);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      tellSoundChatFront(false)
        .then(loadStudioChat)
        .catch(() => undefined);
    };
  }, []);

  const ready = availability.state === 'ready';
  // The store holds the open project's chat until main has answered.
  const mine = chat?.projectId === SOUND_CHAT_KEY ? chat : undefined;
  const started = (mine?.entries.length ?? 0) > 0;

  let body;
  if (!ready) {
    body = (
      <>
        <StudioChatSetup
          availability={availability}
          missingTitle={t('soundChat.missingTitle')}
          fine={t('soundChat.fine')}
        />
        {/* Without Claude Code the tools are still there for an AI of the
            member's own. */}
        <div className="sound-chat__own">
          <SoundAgentLink />
        </div>
      </>
    );
  } else if (view === 'own') {
    body = (
      <div className="sound-chat__own">
        <SoundAgentLink />
      </div>
    );
  } else if (view === 'past') {
    body = <StudioChatPast onOpened={() => setView('chat')} />;
  } else {
    body = (
      <>
        <SoundDraftLine />
        {started ? (
          <StudioChatThread
            chat={mine}
            // A conversation that has begun shows no scene ideas.
            sceneName={t('soundChat.title')}
            onIdea={setDraft}
            onCarryOn={() => {
              sendToStudioChat(t('studioChat.carryOnMessage')).catch(
                () => undefined,
              );
            }}
            onRetry={() => {
              retryStudioChat().catch(() => undefined);
            }}
            onRestore={restoreStudioChatVersion}
          />
        ) : (
          <SoundChatEmpty onKind={(kind) => picker.current?.pick(kind)} />
        )}
        <SoundProgressLine />
        {ask && ask.projectId === SOUND_CHAT_KEY && (
          <StudioChatAsk ask={ask} body={t('soundChat.ask.web')} />
        )}
        <StudioChatQueue
          queued={mine?.queued ?? []}
          onSendNow={sendNowStudioChat}
          onUnqueue={unqueueStudioChat}
        />
        {/* The references pinned to the message, and the picker an `@`
            in the box opens (`SoundPinPicker.tsx`). */}
        <SoundPinPicker
          ref={picker}
          draft={draft.text}
          onDraft={setDraft}
          onDone={() =>
            pane.current
              ?.querySelector<HTMLTextAreaElement>('textarea')
              ?.focus()
          }
        />
        <SoundPinRow onPin={() => picker.current?.open()} />
        <StudioChatComposer
          chatKey={SOUND_CHAT_KEY}
          draft={draft.text}
          onDraft={setDraft}
          stage={draft.stage}
          onStage={(stage) => setChatDraftStage(SOUND_CHAT_KEY, stage)}
          busy={mine?.busy ?? false}
          placeholder={t(
            started ? 'soundChat.placeholder' : 'soundChat.placeholderFirst',
          )}
          // The pins go as the message's first line, and go with it.
          onSend={(text, stage) => {
            const { pins } = readSoundChat();
            clearSoundPins();
            return sendToStudioChat(withPins(pins, text), stage);
          }}
          onKey={(event) => picker.current?.key(event) ?? false}
          onStop={stopStudioChat}
          meter={<StudioChatContext />}
        />
      </>
    );
  }

  return (
    <section
      ref={pane}
      className="studio-chat sound-chat"
      aria-label={t('soundChat.label')}
      style={{ '--chat-zoom': zoom } as CSSProperties}
    >
      {ready && (
        <header className="sound-chat__head">
          <span
            className={`studio-chat__lamp is-${availability.state}`}
            aria-hidden="true"
          />
          <span className="sound-chat__plan">
            {availability.state === 'ready' && availability.plan
              ? t('studioChat.wherePlan', { plan: availability.plan })
              : t('studioChat.where')}
          </span>
          <button
            type="button"
            className="studio-chat__icon"
            title={t('studioChat.past.title')}
            aria-label={t('studioChat.past.title')}
            aria-pressed={view === 'past'}
            onClick={() =>
              setView((shown) => (shown === 'past' ? 'chat' : 'past'))
            }
          >
            <Glyph name="history" />
          </button>
          {/* The same tools for an assistant of the member's own. */}
          <button
            type="button"
            className="studio-chat__icon"
            title={t('soundChat.own.title')}
            aria-label={t('soundChat.own.title')}
            aria-pressed={view === 'own'}
            onClick={() =>
              setView((shown) => (shown === 'own' ? 'chat' : 'own'))
            }
          >
            <Glyph name="link" />
          </button>
          {view === 'chat' && started && (
            <button
              type="button"
              className="studio-chat__icon"
              title={t('studioChat.new')}
              aria-label={t('studioChat.new')}
              disabled={mine?.busy}
              onClick={() => {
                newStudioChat().catch(() => undefined);
              }}
            >
              <Glyph name="plus" />
            </button>
          )}
          {/* The pane's own way out, beside the key on the DSP bar. */}
          <button
            type="button"
            className="studio-chat__icon"
            title={t('engine.close')}
            aria-label={t('engine.close')}
            onClick={closeSoundChat}
          >
            <Glyph name="close" />
          </button>
        </header>
      )}
      {body}
    </section>
  );
}
