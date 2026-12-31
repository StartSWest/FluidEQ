/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
} from 'react';
import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import { withPins } from '../../common/soundChat/soundPins';
import Glyph from '../community/Glyph';
import StudioChatAccounts from '../studio/chat/StudioChatAccounts';
import StudioChatAsk from '../studio/chat/StudioChatAsk';
import StudioChatComposer from '../studio/chat/StudioChatComposer';
import StudioChatContext from '../studio/chat/StudioChatContext';
import StudioChatMenu from '../studio/chat/StudioChatMenu';
import StudioChatPast from '../studio/chat/StudioChatPast';
import StudioChatQueue from '../studio/chat/StudioChatQueue';
import StudioChatSetup from '../studio/chat/StudioChatSetup';
import StudioChatThread from '../studio/chat/StudioChatThread';
import { useChatPane } from '../studio/chat/chatPanes';
import {
  setChatDraftStage,
  setChatDraftText,
  useChatDraft,
} from '../studio/chat/chatDraftStore';
import {
  checkStudioChat,
  isStudioChatBusy,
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
import { useStudioChatModels } from '../studio/chat/studioChatModels';
import { planShown } from '../studio/chat/studioChatPlan';
import useChatAccounts from '../studio/chat/useChatAccounts';
import useChatZoomWheel from '../studio/chat/useChatZoomWheel';
import { useTranslation } from '../utils/I18nContext';
import {
  SoundChatEmpty,
  SoundDraftLine,
  SoundProgressLine,
} from './SoundChatParts';
import SoundOutputWait from './SoundOutputWait';
import SoundTuningTabs from './SoundTuningTabs';
import pinsOfMessage, {
  shownSoundMessage,
} from '../../common/soundChat/soundPinsRead';
import { startAskedSoundChat } from './soundChatResume';
import useKeptSaid from './useKeptSaid';
import {
  askSoundChatFor,
  clearSoundPins,
  closeSoundChat,
  setSoundPins,
  readSoundChat,
  showSoundTuning,
  soundTabOf,
  soundTuningFor,
  tellSoundChatFront,
  useSoundChat,
} from './soundChatStore';
import SoundPinPicker, { type ISoundPinPickerHandle } from './SoundPinPicker';
import SoundAgentPane from './SoundAgentPane';
import SoundAgentStrip from './SoundAgentStrip';
import SoundChatSetupFold from './SoundChatSetupFold';
import SoundPinRow from './SoundPinRow';
import { setSmartMode } from './smartEqStore';
import { soundStartWords } from './soundStartWords';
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
  const { availability, chat, ask, zoom, limits } = useStudioChat();
  const plan = planShown(availability, useStudioChatModels(), limits);
  const pane = useRef<HTMLElement>(null);
  useChatZoomWheel(pane);
  const [view, setView] = useState<'chat' | 'past' | 'own' | 'accounts'>(
    'chat',
  );
  const showAccounts = useCallback(
    (isOpen: boolean) => setView(isOpen ? 'accounts' : 'chat'),
    [],
  );
  const accounts = useChatAccounts(pane, view === 'accounts', showAccounts);
  // The tuning shown: the general one, or a record's (`soundChatKeys.ts`).
  const { asked, pins, front, tabs } = useSoundChat();
  const draft = useChatDraft(front);
  const setDraft = (text: string) => setChatDraftText(front, text);
  const picker = useRef<ISoundPinPickerHandle>(null);
  // Main has been told which tuning is in front, and answered with it:
  // only then is "a new chat" this tuning's and not a scene's or another
  // record's.
  const [frontReady, setFrontReady] = useState<string>();
  const isFront = frontReady === front;
  // The opening screen's list was pressed with this many pins on the box:
  // one more, and the reference it was pressed for is there.
  const [startsAt, setStartsAt] = useState<number>();

  // Every tuning's Claude Code is kept while this pane is up, whichever tab
  // is in front (`chatPanes.ts`).
  useChatPane(SOUND_CHAT_KEY);
  // Main's chat follows the tab shown; the tunings not shown go on working.
  useEffect(() => {
    let isCurrent = true;
    tellSoundChatFront(front)
      .then(loadStudioChat)
      .then(() => {
        if (isCurrent) {
          setFrontReady(front);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [front]);

  useEffect(() => {
    checkStudioChat().catch(() => undefined);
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
  const mine = chat?.projectId === front ? chat : undefined;
  const started = (mine?.entries.length ?? 0) > 0;
  useKeptSaid(mine);

  // The thread as a person reads it: the pins once where they are set, not
  // over every message, and without their ids (`shownSoundMessage`).
  const shown = useMemo(() => {
    if (!mine) {
      return undefined;
    }
    let before: string | undefined;
    return {
      ...mine,
      entries: mine.entries.map((entry) => {
        if (entry.kind !== 'me') {
          return entry;
        }
        const text = shownSoundMessage(entry.text, before);
        before = entry.text;
        return { ...entry, text };
      }),
    };
  }, [mine]);

  // A conversation come back to - after a restart, from Past chats, from
  // the Library - has the pins its first message went with on the box
  // again (`soundPinsRead.ts`). Only as the conversation changes: a pin the
  // member takes off or adds while in it stays as they left it.
  const firstText = mine?.entries.find((entry) => entry.kind === 'me')?.text;
  const outputName = t('soundChat.pin.output');
  useEffect(() => {
    if (firstText === undefined) {
      return;
    }
    const pins = pinsOfMessage(firstText).map((pin) =>
      pin.kind === 'output' ? { ...pin, name: outputName } : pin,
    );
    if (pins.length > 0) {
      setSoundPins(pins);
    }
  }, [firstText, outputName]);

  // Asked for a record - from the Library, or the DSP bar's key while a song
  // plays: its own chat comes back, or a new one starts, once
  // (`soundChatResume.ts`).
  useEffect(() => {
    // Not before Claude Code is known to be there: a first message sent to
    // nobody is a conversation that seems to have ignored the press.
    if (!asked) {
      return;
    }
    // A record is tuned in its own tab, beside any other at work
    // (Ivan, 2026-12-16: "it needs to show and work parallel for
    // different albums"): the pane goes there first.
    const key = soundTuningFor(asked.pin, isStudioChatBusy);
    if (key !== front) {
      showSoundTuning(key);
      return;
    }
    if (!isFront || !mine || !ready) {
      return;
    }
    askSoundChatFor(undefined);
    // The assistant starts by itself (Ivan, 2026-12-10: "shall not the
    // agent start working with a nice prompt?"): pressing Tune with AI on a
    // record already says what is wanted. So does pressing it on a record
    // tuned before: its conversation comes back and is asked to tune it
    // again ("agent needs to work auto if user wants to retune"), where
    // it used to come back and wait. Only a conversation a reply is running
    // in is left as it is.
    startAskedSoundChat(asked, mine, {
      opening: soundStartWords(asked.pin.kind, t),
      again: t('soundChat.start.again'),
    }).catch(() => undefined);
  }, [asked, front, isFront, mine, ready, t]);

  // A reference picked from the opening screen starts the assistant, as
  // one sent from the Library does (Ivan, 2026-12-10: "also if user
  // selects any of these options"). Only on an empty conversation, with
  // Claude Code there, and once: a pin added later is the member's own.
  useEffect(() => {
    if (startsAt === undefined || pins.length <= startsAt) {
      return;
    }
    setStartsAt(undefined);
    if (!ready || !mine || mine.busy || mine.entries.length > 0) {
      return;
    }
    const [first] = pins;
    // A record picked on the general tab is tuned in its own, as a press
    // on it in the Library would.
    if (
      first &&
      !soundTabOf(front)?.pin &&
      soundTuningFor(first, isStudioChatBusy) !== front
    ) {
      askSoundChatFor({ pin: first, again: true });
      return;
    }
    sendToStudioChat(withPins(pins, soundStartWords(first.kind, t))).catch(
      () => undefined,
    );
  }, [front, mine, pins, ready, startsAt, t]);

  let body;
  if (view === 'accounts') {
    // Claude's alone: Higgsfield makes a scene's pictures, and nothing here.
    body = (
      <StudioChatAccounts
        closeRef={accounts.closeRef}
        onClose={accounts.close}
      />
    );
  } else if (!ready) {
    body = (
      <>
        <SoundChatSetupFold>
          <StudioChatSetup
            availability={availability}
            missingTitle={t('soundChat.missingTitle')}
            missingBody={t('soundChat.missingBody')}
            fine={t('soundChat.fine')}
          />
          {/* With no AI at all, FluidEQ makes the preset by its own rules.
              The quiet key: installing is what this screen recommends. */}
          <p className="sound-chat__no-ai">
            <button
              type="button"
              className="button small subtle"
              onClick={() => setSmartMode('smart')}
            >
              {t('smartPreset.noAi')}
            </button>
          </p>
        </SoundChatSetupFold>
        {/* Without Claude Code the tools are still there for an AI of the
            member's own. */}
        <SoundAgentPane />
      </>
    );
  } else if (view === 'own') {
    body = <SoundAgentPane />;
  } else if (view === 'past') {
    body = <StudioChatPast onOpened={() => setView('chat')} />;
  } else {
    body = (
      <>
        <SoundDraftLine />
        {/* An AI of the member's own at work, a press from its view. */}
        <SoundAgentStrip onOpen={() => setView('own')} />
        {started ? (
          <StudioChatThread
            chat={shown}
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
          <SoundChatEmpty
            onKind={(kind) => {
              // A reference chosen from here is the whole ask: once it is
              // pinned the assistant starts (the effect above).
              setStartsAt(readSoundChat().pins.length);
              picker.current?.pick(kind);
            }}
          />
        )}
        <SoundOutputWait chat={front} />
        <SoundProgressLine chat={front} />
        {ask && ask.projectId === front && (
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
          onDone={() => {
            // Shut with nothing pinned: nothing is waited for any more.
            if (readSoundChat().pins.length === startsAt) {
              setStartsAt(undefined);
            }
            pane.current
              ?.querySelector<HTMLTextAreaElement>('textarea')
              ?.focus();
          }}
        />
        <SoundPinRow onPin={() => picker.current?.open()} />
        <StudioChatComposer
          chatKey={front}
          draft={draft.text}
          onDraft={setDraft}
          stage={draft.stage}
          onStage={(stage) => setChatDraftStage(front, stage)}
          busy={mine?.busy ?? false}
          placeholder={t(
            started ? 'soundChat.placeholder' : 'soundChat.placeholderFirst',
          )}
          // The pins go as the message's first line and stay on the box:
          // what a conversation is about goes with every message of it, so
          // the assistant never loses what it is working on.
          onSend={(text, stage) => {
            const { pins } = readSoundChat();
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
      {(ready || view === 'accounts') && (
        <header className="sound-chat__head">
          <span
            className={`studio-chat__lamp is-${availability.state}`}
            aria-hidden="true"
          />
          {/* Whose plan this runs on is a press away, as in the Studio
              (Ivan, 2026-12-11: "same options as in Studio to change Claude
              account and all that"). */}
          <button
            ref={accounts.where}
            type="button"
            className="studio-chat__where sound-chat__plan"
            aria-pressed={view === 'accounts'}
            title={t('studioChat.accounts.open')}
            onClick={(event) => {
              if (view === 'accounts') {
                accounts.close();
              } else {
                accounts.open(event.currentTarget);
              }
            }}
          >
            {plan ? t('studioChat.wherePlan', { plan }) : t('studioChat.where')}
          </button>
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
          {view === 'chat' && started && (
            <button
              type="button"
              className="studio-chat__icon"
              title={t('studioChat.new')}
              aria-label={t('studioChat.new')}
              disabled={mine?.busy}
              onClick={() => {
                // A record's new chat is still about that record.
                const record = soundTabOf(front)?.pin;
                if (record) {
                  setSoundPins([record]);
                } else {
                  clearSoundPins();
                }
                newStudioChat().catch(() => undefined);
              }}
            >
              <Glyph name="plus" />
            </button>
          )}
          {/* The text size, the accounts, and the same tools for an
              assistant of the member's own. */}
          <StudioChatMenu
            onAccounts={accounts.open}
            otherAi={view === 'own'}
            onOtherAi={() =>
              setView((shown) => (shown === 'own' ? 'chat' : 'own'))
            }
            otherAiWord={t('soundChat.own.title')}
            fine={t('soundChat.fine')}
          />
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
      {ready && view === 'chat' && tabs.length > 1 && <SoundTuningTabs />}
      {body}
    </section>
  );
}
