/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { resolveSceneName } from 'common/scenePacks';
import type { IStudioProject } from 'main/ipc/studioProjectTypes';
import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import { AI_CHANGES } from '../aiIdeas';
import StudioMaker from '../StudioMaker';
import StudioStartHere from '../StudioStartHere';
import { useStarterGuide } from '../studioStarterGuide';
import { takeAskFocus, useSceneChatAsked } from './askSceneChat';
import StudioChatAccounts from './StudioChatAccounts';
import StudioChatAdd from './StudioChatAdd';
import StudioChatAsk from './StudioChatAsk';
import StudioChatComposer from './StudioChatComposer';
import StudioChatContext from './StudioChatContext';
import StudioChatMenu from './StudioChatMenu';
import StudioChatPast from './StudioChatPast';
import StudioChatQueue from './StudioChatQueue';
import StudioChatSetup from './StudioChatSetup';
import StudioChatMemberCopy from './StudioChatMemberCopy';
import StudioChatOutside from './StudioChatOutside';
import StudioChatElsewhere from './StudioChatElsewhere';
import StudioChatThread from './StudioChatThread';
import useChatZoomWheel from './useChatZoomWheel';
import {
  setChatDraftStage,
  setChatDraftText,
  useChatDraft,
} from './chatDraftStore';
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
} from './studioChatStore';
import { checkStudioMakers } from './studioMakersStore';
import { useStudioChatModels } from './studioChatModels';
import { planShown } from './studioChatPlan';
import '../../styles/StudioChat.scss';

interface IStudioChatProps {
  /** The open project; none before the first one. */
  project?: IStudioProject;
  /** The version the stage plays, so its card says it is playing. */
  version?: number;
  /** A picture of the stage as it is now; absent while nothing plays. */
  captureStage?: () => Promise<Uint8Array | undefined>;
  /** Folds the pane into its rail; absent where the chat is a tab. */
  onFold?: () => void;
}

/**
 * The Studio's chat with the member's own Claude Code (Ivan, 2026-10-09:
 * "a side pane instead for the chat"): the whole height of the bench beside
 * the stage, so the scene and the conversation that makes it are in view
 * together. Claude Code missing or signed out, it says how to fix that; and
 * "Use another AI" keeps the Studio's prompt for any assistant, which is how
 * every scene was made before the chat.
 */
export default function StudioChat({
  project,
  version,
  captureStage,
  onFold,
}: IStudioChatProps) {
  const { t, locale } = useTranslation();
  const { availability, chat, ask, zoom, limits } = useStudioChat();
  const models = useStudioChatModels();
  const pane = useRef<HTMLElement>(null);
  useChatZoomWheel(pane);
  // Asked from another tab (`askSceneChat`): the caret in the box, after
  // the words written there, once they are rendered. On a narrow bench this
  // pane appears only after the ask brought its tab in, so it looks on
  // arriving as well.
  const [asked, setAsked] = useState(0);
  useSceneChatAsked(() => setAsked((count) => count + 1));
  useEffect(() => {
    const box = pane.current?.querySelector<HTMLTextAreaElement>('textarea');
    if (box && takeAskFocus()) {
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
    }
  }, [asked]);
  // What the pane shows: the chat, the prompt for another AI, or the
  // earlier chats.
  const [view, setView] = useState<'chat' | 'other' | 'past' | 'accounts'>(
    'chat',
  );
  // The accounts close back to the chat (Ivan, 2026-11-09: "a close button
  // there so we can close the pane and back to chat"), by their × or Escape,
  // and hand focus back to what opened them: the plan's line, or ⋯, whose
  // Accounts item has gone with its menu.
  const where = useRef<HTMLButtonElement>(null);
  const accountsClose = useRef<HTMLButtonElement>(null);
  const accountsFrom = useRef<HTMLElement | null>(null);
  const openAccounts = (from: HTMLElement | null) => {
    accountsFrom.current = from;
    setView('accounts');
  };
  const closeAccounts = useCallback(() => {
    const from = accountsFrom.current;
    accountsFrom.current = null;
    setView('chat');
    (from?.isConnected ? from : where.current)?.focus();
  }, []);
  useEffect(() => {
    const node = pane.current;
    if (view !== 'accounts' || !node) {
      return undefined;
    }
    // Opened from ⋯, focus falls to the page with the menu's item, where
    // Escape would never reach the pane: it starts on the way out instead.
    if (!node.contains(document.activeElement)) {
      accountsClose.current?.focus();
    }
    // An open ⋯ menu takes Escape before this hears it (`useChatPopover`).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeAccounts();
      }
    };
    node.addEventListener('keydown', onKeyDown);
    return () => node.removeEventListener('keydown', onKeyDown);
  }, [view, closeAccounts]);
  const otherAi = view === 'other';
  const projectId = project?.id;
  // The project's own, kept until sent, so an idea chosen in the thread
  // lands in its box and a restart gives the words back.
  const draft = useChatDraft(projectId);
  const setDraft = (text: string) => {
    if (projectId) {
      setChatDraftText(projectId, text);
    }
  };

  /** Says something as the member's own message: a card's press in the chat. */
  const say = (text: string, stage?: Uint8Array) => {
    sendToStudioChat(text, stage).catch(() => undefined);
  };
  /** Asks for ideas, with whatever is already in the box going with it. */
  const askForIdeas = () => {
    if (!projectId) {
      return;
    }
    const words = draft.text.trim();
    const ask = t('studioChat.ideas.say.first');
    const { stage } = draft;
    setDraft('');
    setChatDraftStage(projectId, undefined);
    say(words ? `${words}\n\n${ask}` : ask, stage);
  };

  useEffect(() => {
    checkStudioChat().catch(() => undefined);
    // Higgsfield checked as the Studio opens, not first when Accounts does:
    // `claude mcp` takes seconds, and the card opens on the answer.
    checkStudioMakers().catch(() => undefined);
    // Back in the window after installing or signing in elsewhere: asked
    // again, so the pane does not go on saying it is missing.
    const onFocus = () => {
      checkStudioChat().catch(() => undefined);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    loadStudioChat().catch(() => undefined);
  }, [projectId]);

  const ready = availability.state === 'ready';
  const canChat = ready && project !== undefined && !project.official;
  const plan = planShown(availability, models, limits);
  // A project that already holds a scene is named by it: its chat starts on
  // what to change, not on what to make.
  const sceneName = project?.names
    ? resolveSceneName({ names: project.names }, locale)
    : undefined;
  // A new project's guide offers its own first changes until one is asked
  // for; the empty chat under it offers none then, or the column would hold
  // two rows of suggestions for the same thing.
  const guide = useStarterGuide(project?.id);
  const guideOffersChanges =
    project?.member === undefined &&
    guide !== undefined &&
    !guide.steps.includes('asked');

  let body;
  if (view === 'accounts') {
    body = (
      <StudioChatAccounts closeRef={accountsClose} onClose={closeAccounts} />
    );
  } else if (view === 'past' && canChat) {
    body = <StudioChatPast onOpened={() => setView('chat')} />;
  } else if (otherAi) {
    body = (
      <div className="studio-chat__other">
        <StudioMaker key={projectId ?? 'draft'} project={project} />
      </div>
    );
  } else if (!ready) {
    body = <StudioChatSetup availability={availability} />;
  } else if (!project || project.official) {
    body = (
      <p className="studio-chat__note">
        {t(project ? 'studioChat.inspect' : 'studioChat.noProject')}
      </p>
    );
  } else {
    body = (
      <>
        <StudioChatThread
          chat={chat}
          sceneName={sceneName}
          changes={guideOffersChanges ? [] : AI_CHANGES}
          version={version}
          onIdea={setDraft}
          onIdeas={askForIdeas}
          onSay={say}
          onCarryOn={() => {
            sendToStudioChat(t('studioChat.carryOnMessage')).catch(
              () => undefined,
            );
          }}
          onRetry={() => {
            retryStudioChat().catch(() => undefined);
          }}
          onRestore={restoreStudioChatVersion}
          onAttachPicture={(image) => setChatDraftStage(project.id, image)}
        />
        {ask && ask.projectId === chat?.projectId && (
          <StudioChatAsk ask={ask} />
        )}
        {/* The chat is shared with FluidWallpapers, which is answering in
            it now: what is sent waits for its reply to end. */}
        {chat?.projectId === project.id &&
          chat.elsewhere === 'fluidwallpapers' && <StudioChatElsewhere />}
        <StudioChatQueue
          queued={chat?.queued ?? []}
          onSendNow={sendNowStudioChat}
          onUnqueue={unqueueStudioChat}
        />
        <StudioChatComposer
          chatKey={project.id}
          draft={draft.text}
          onDraft={setDraft}
          stage={draft.stage}
          onStage={(stage) => setChatDraftStage(project.id, stage)}
          busy={chat?.busy ?? false}
          placeholder={t(
            (chat?.entries.length ?? 0) === 0 && !sceneName
              ? 'studioChat.placeholderFirst'
              : 'studioChat.placeholder',
          )}
          onSend={sendToStudioChat}
          onStop={stopStudioChat}
          renderTools={(kit) => (
            <StudioChatAdd kit={kit} onIdeas={askForIdeas} />
          )}
          meter={<StudioChatContext />}
          captureStage={captureStage}
        />
      </>
    );
  }

  return (
    <section
      ref={pane}
      className="studio-chat"
      aria-label={t('studioChat.label')}
      style={{ '--chat-zoom': zoom } as CSSProperties}
    >
      <header className="studio-chat__head">
        <span
          className={`studio-chat__lamp is-${availability.state}`}
          aria-hidden="true"
        />
        <span className="studio-chat__who">
          <span className="studio-chat__name">{t('studioChat.title')}</span>
          {/* Whose plan the chat runs on is a press away (`StudioChatAccounts`):
              the line naming it opens the accounts, and closes them again. */}
          <button
            ref={where}
            type="button"
            className="studio-chat__where"
            aria-pressed={view === 'accounts'}
            title={t('studioChat.accounts.open')}
            onClick={(event) => {
              if (view === 'accounts') {
                closeAccounts();
              } else {
                openAccounts(event.currentTarget);
              }
            }}
          >
            {plan ? t('studioChat.wherePlan', { plan }) : t('studioChat.where')}
          </button>
        </span>
        {canChat && !otherAi && (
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
        )}
        {canChat && view === 'chat' && (chat?.entries.length ?? 0) > 0 && (
          <button
            type="button"
            className="studio-chat__icon"
            title={t('studioChat.new')}
            aria-label={t('studioChat.new')}
            disabled={chat?.busy}
            onClick={() => {
              newStudioChat().catch(() => undefined);
            }}
          >
            <Glyph name="plus" />
          </button>
        )}
        {/* "Use another AI" is behind ⋯; while it is open, the way back to
            the chat is here, where the member is looking. */}
        {otherAi && (
          <button
            type="button"
            className="studio-chat__switch"
            aria-pressed
            title={t('studioChat.backToChat')}
            onClick={() => setView('chat')}
          >
            {/* The words give way to the glyph in a narrow pane, where the
                head's buttons pushed the plan's name onto two lines; the
                title keeps them. */}
            <Glyph name="link" />
            <span>{t('studioChat.backToChat')}</span>
          </button>
        )}
        <StudioChatMenu
          onAccounts={openAccounts}
          otherAi={otherAi}
          onOtherAi={() =>
            setView((shown) => (shown === 'other' ? 'chat' : 'other'))
          }
        />
        {onFold && (
          <button
            type="button"
            className="studio-chat__icon"
            title={t('studioChat.fold')}
            aria-label={t('studioChat.fold')}
            onClick={onFold}
          >
            <Glyph name="rail-collapse" />
          </button>
        )}
      </header>
      {/* A new project's guide, over the conversation it leads into; its
          ideas go into the message box, where there is one. */}
      {view === 'chat' && project && !project.official && !project.member && (
        <StudioStartHere
          projectId={project.id}
          onIdea={canChat ? setDraft : undefined}
        />
      )}
      {/* A scene from outside FluidEQ: why its chat asks, and the one
          place the member can say it is theirs. A copy of another member's
          scene says why its chat asks, and offers nothing to press. */}
      {view === 'chat' && canChat && !otherAi && project?.member && (
        <StudioChatMemberCopy />
      )}
      {view === 'chat' &&
        canChat &&
        !otherAi &&
        project?.outside &&
        !project.member && <StudioChatOutside projectId={project.id} />}
      {body}
    </section>
  );
}
