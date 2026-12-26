/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import type {
  IStudioChatMade,
  IStudioChatStep,
  TStudioChatEntry,
  TStudioChatRestart,
  TStudioChatRestore,
} from 'common/studioChat';
import type { TranslationKey } from 'common/i18n';
import Glyph from '../../community/Glyph';
import SoundStepCard from '../../soundChat/SoundStepCard';
import StudioIdeaBoard from '../ideas/StudioIdeaBoard';
import StudioQuestionCard from '../ideas/StudioQuestionCard';
import { useTranslation } from '../../utils/I18nContext';
import ChatText from './ChatText';
import StudioChatCopy from './StudioChatCopy';
import StudioChatFableLimit from './StudioChatFableLimit';
import StudioChatStopped from './StudioChatStopped';
import { isCutOut, pictureKey, stepLabel } from './chatPictureList';
import '../../styles/StudioChatReply.scss';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;

/** What the line over a reply says of how it came to be. */
const RESTARTED: Record<TStudioChatRestart, TranslationKey> = {
  'went-on': 'studioChat.restartedWentOn',
  'sent-again': 'studioChat.restartedSentAgain',
  'new-conversation': 'studioChat.newConversation',
};

/**
 * A draft of Tune with AI's that FluidEQ measured on the song and sent back
 * to be adjusted: too loud, or over the peak it may reach. Nothing failed -
 * it is the check at work, and the assistant tries again - so it is not
 * marked as a failure (Ivan, 2026-12-11: "is this a failure? what does this
 * icon mean?").
 */
const isSentBack = ({ sound, state }: IStudioChatStep) =>
  sound?.tool === 'try_draft' && state === 'failed';

/**
 * Steps that would read the same twice in a row - the scene file changed in
 * six edits - shown once, with how many there were (Ivan, 2026-10-18: "WTF
 * is that same file"), running while any of them runs. Reads and searches
 * fold whatever their file: what was read is never the point. Looks never
 * fold: each is a picture of its own, and seeing every one is the point
 * (2026-10-09: "so I can see all the time what is looking at").
 */
const shownSteps = (steps: readonly IStudioChatStep[]) =>
  steps.reduce<{ step: IStudioChatStep; count: number }[]>((shown, step) => {
    const last = shown[shown.length - 1];
    const quiet = step.kind === 'read' || step.kind === 'search';
    // Nor does any step with a picture: a picture file Claude opened would
    // otherwise fold into the reads before it and never be seen. Nor one
    // with a Higgsfield job's card, whose picture is still on its way.
    if (
      last &&
      step.kind !== 'look' &&
      !step.picture &&
      !last.step.picture &&
      !step.made &&
      !last.step.made &&
      // Nor a card of its own: ideas, a question.
      !step.ideas &&
      !step.question &&
      // Nor one of the sound chat's: each measurement and draft is its own,
      // but for the drafts sent back one after another (`isSentBack`).
      (!step.sound || (isSentBack(step) && isSentBack(last.step))) &&
      last.step.kind === step.kind &&
      (quiet || last.step.file === step.file)
    ) {
      const running = last.step.state === 'running' || step.state === 'running';
      return [
        ...shown.slice(0, -1),
        {
          step: running ? { ...step, state: 'running' } : step,
          count: last.count + 1,
        },
      ];
    }
    return [...shown, { step, count: 1 }];
  }, []);

/**
 * A Higgsfield job's card while there is no picture on it yet (Ivan,
 * 2026-11-29: "it's kind of showing that black loader but then after
 * nothing shows"): the frame the picture will fill, saying what is
 * happening, or why the picture is not coming.
 */
function MadeCard({
  made,
  replyWorking,
}: {
  made: IStudioChatMade;
  replyWorking: boolean;
}) {
  const { t } = useTranslation();
  if (made.state === 'done') {
    // Made, with no picture kept: the step's line says it was.
    return null;
  }
  if (made.state === 'failed') {
    const words = t(
      made.reason === 'unreadable'
        ? 'studioChat.made.unreadable'
        : 'studioChat.made.refused',
    );
    return (
      <div className="studio-chat__made is-failed" role="alert">
        <span className="studio-chat__made-mark" aria-hidden="true">
          <Glyph name="alert" />
        </span>
        <span className="studio-chat__made-words">
          <strong>{words}</strong>
          {made.said && (
            <span className="studio-chat__made-said">{made.said}</span>
          )}
        </span>
      </div>
    );
  }
  if (made.state === 'working' && !replyWorking) {
    // The reply ended before Higgsfield did: nothing waits on it here.
    return (
      <div className="studio-chat__made is-unfinished" role="note">
        <span className="studio-chat__made-words">
          {t('studioChat.made.unfinished')}
        </span>
      </div>
    );
  }
  const words = t(
    made.state === 'fetching'
      ? 'studioChat.made.fetching'
      : 'studioChat.made.working',
  );
  return (
    <div
      className={`studio-chat__made is-${made.state}`}
      role="status"
      aria-label={words}
    >
      {/* The picture to come, faint at the frame's heart: a frame with
          nothing in it read as an empty black box (the bug). */}
      <span className="studio-chat__made-picture" aria-hidden="true">
        <Glyph name="image" />
      </span>
      <span className="studio-chat__made-words" aria-hidden="true">
        <span className="studio-chat__made-spin" />
        {words}
      </span>
    </div>
  );
}

function Step({
  step,
  count,
  replyWorking,
  answer,
  onSay,
  onOpen,
}: {
  step: IStudioChatStep;
  /** How many steps in a row this line stands for. */
  count: number;
  /** The reply is still being written: a job may still come back in it. */
  replyWorking: boolean;
  /** What the member said after this reply, once they have. */
  answer?: string;
  onSay?: (text: string) => void;
  onOpen: () => void;
}) {
  const { t, locale } = useTranslation();
  const tokenCount = useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact' }),
    [locale],
  );
  const { made } = step;
  // A generation's call returns at once; its line is at work while its job is.
  let { state } = step;
  if (made?.state === 'working' && replyWorking) {
    state = 'running';
  } else if (made?.reason === 'refused') {
    state = 'failed';
  }
  const running = state === 'running';
  const sentBack = isSentBack(step);
  // Nothing came of a job Higgsfield refused, or one the reply ended
  // before: its line says it was asked for, never that it was made.
  const asked =
    made?.reason === 'refused' || (made?.state === 'working' && !replyWorking);
  const label = asked
    ? t('studioChat.step.makeAsked')
    : stepLabel(t, { ...step, state });
  return (
    <li
      className={`studio-chat__step is-${sentBack ? 'again' : state}`}
      title={sentBack ? t('soundChat.step.try_draftAgainHint') : undefined}
    >
      <span className="studio-chat__step-mark" aria-hidden="true">
        {state === 'done' && <Glyph name="check" />}
        {sentBack && <Glyph name="refresh" />}
        {state === 'failed' && !sentBack && <Glyph name="alert" />}
      </span>
      <span>{label}</span>
      {count > 1 && (
        <span className="studio-chat__step-note">
          {t('studioChat.step.times', { count: String(count) })}
        </span>
      )}
      {step.tokens && (
        <span className="studio-chat__step-note">
          {t('studioChat.step.compactTokens', {
            before: tokenCount.format(step.tokens.before),
            after: tokenCount.format(step.tokens.after),
          })}
        </span>
      )}
      {/* What the look is drawing, held open while it works, then the
          picture itself, the moment it comes back. A Higgsfield call has
          no frame of its own: its job's card is the one, on the step that
          started it, until the picture lands there (`MadeCard`). A frame
          on every call - a balance, each wait - was the empty loader that
          went away with nothing in it. */}
      {step.kind === 'look' && running && (
        <span className="studio-chat__seen is-drawing" aria-hidden="true" />
      )}
      {made && !step.picture && (
        <MadeCard made={made} replyWorking={replyWorking} />
      )}
      {step.picture && (
        <button
          type="button"
          className={`studio-chat__seen${isCutOut(step) ? ' is-made' : ''}`}
          aria-label={t('studioChat.seenLarger')}
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          <img src={step.picture} alt={label} />
        </button>
      )}
      {/* What a sound tool answered with: a measurement, a draft. */}
      {step.sound?.card && (
        <div className="studio-chat__sound">
          <SoundStepCard card={step.sound.card} />
        </div>
      )}
      {/* Ideas and the question before a new scene, once they are whole. */}
      {step.ideas && state === 'done' && onSay && (
        <div className="studio-chat__card">
          <StudioIdeaBoard ideas={step.ideas} onSay={onSay} />
        </div>
      )}
      {step.question && state === 'done' && onSay && (
        <div className="studio-chat__card">
          <StudioQuestionCard
            question={step.question}
            answer={answer}
            onSay={onSay}
          />
        </div>
      )}
    </li>
  );
}

interface IStudioChatReplyProps {
  reply: TReply;
  /** This reply's version is the one on the stage. */
  playing: boolean;
  /** Offered on a reply cut short, the last in the chat. */
  onCarryOn?: () => void;
  /**
   * The last reply, failed: answers it again. A sign-in from its card ends
   * with it, so the message goes on its own (Ivan, 2026-10-16: "after
   * signed in with claude it needs to auto refresh").
   */
  onRetry?: () => void;
  /** What the member said after this reply, once they have. */
  answer?: string;
  /** Says something as the member's own message, from a card's press. */
  onSay?: (text: string) => void;
  /** Opens the viewer on one of the chat's pictures, by its key. */
  onOpenPicture: (key: string) => void;
  /** Brings the project back to how this reply left it, in this reply's chat. */
  onRestore: (entryId: string) => Promise<TStudioChatRestore>;
}

export default function StudioChatReply({
  reply,
  playing,
  onCarryOn,
  onRetry,
  answer,
  onSay,
  onOpenPicture,
  onRestore,
}: IStudioChatReplyProps) {
  const { t } = useTranslation();
  const [restore, setRestore] = useState<
    'idle' | 'running' | 'done' | 'failed'
  >('idle');
  const working = reply.state === 'working';
  const steps = shownSteps(reply.steps);
  const bringBack = () => {
    setRestore('running');
    onRestore(reply.id)
      .then((answer) => {
        setRestore(answer.ok ? 'done' : 'failed');
        return undefined;
      })
      .catch(() => setRestore('failed'));
  };

  return (
    <article
      className={`studio-chat__reply is-${reply.state}`}
      // Where the member was is kept by message (`chatThreadPlace.ts`).
      data-entry={reply.id}
      aria-busy={working}
      aria-label={t('studioChat.claude')}
    >
      {/* Set as the reply opens, so it is there from its first frame. */}
      {reply.restarted && (
        <p className="studio-chat__restarted">
          <span className="studio-chat__restarted-mark" aria-hidden="true">
            <Glyph name="refresh" />
          </span>
          {t(RESTARTED[reply.restarted])}
        </p>
      )}
      {steps.length > 0 && (
        <ol className="studio-chat__steps">
          {steps.map(({ step, count }) => (
            <Step
              key={step.id}
              step={step}
              count={count}
              replyWorking={working}
              answer={answer}
              onSay={onSay}
              onOpen={() => onOpenPicture(pictureKey(reply.id, step.id))}
            />
          ))}
        </ol>
      )}
      {reply.version !== undefined && (
        <div className="studio-chat__version">
          <span className="studio-chat__version-mark" aria-hidden="true">
            <Glyph name="check" />
          </span>
          <span className="studio-chat__version-words">
            <strong>
              {t('studioChat.version', { version: reply.version })}
            </strong>
            {playing && <span>{t('studioChat.playing')}</span>}
            {restore === 'done' && (
              <span role="status">{t('studioChat.broughtBack')}</span>
            )}
            {restore === 'failed' && (
              <span role="alert">{t('studioChat.bringBackFailed')}</span>
            )}
          </span>
          {!playing && (
            <button
              type="button"
              className="button small subtle"
              disabled={restore === 'running'}
              onClick={bringBack}
            >
              {t('studioChat.bringBack')}
            </button>
          )}
        </div>
      )}
      {reply.text && (
        <div className="studio-chat__text">
          <ChatText text={reply.text} />
        </div>
      )}
      {/* Between the steps Claude is thinking, and the stream says nothing
          while it does: without this a reply with every step ticked read as
          finished, or stuck (Ivan, 2026-10-09: "I dont see is doing
          something"). Always at the reply's foot until it ends. */}
      {working && !steps.some(({ step }) => step.state === 'running') && (
        <p className="studio-chat__thinking" role="status">
          <span className="studio-chat__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {t('studioChat.thinking')}
        </p>
      )}
      {reply.state === 'stopped' && (
        <p className="studio-chat__ended">{t('studioChat.stopped')}</p>
      )}
      {reply.state === 'failed' && reply.failure === 'fable-limit' && (
        <StudioChatFableLimit canRetry={onRetry !== undefined} />
      )}
      {reply.state === 'failed' &&
        reply.failure &&
        reply.failure !== 'fable-limit' && (
          <StudioChatStopped
            reply={reply}
            failure={reply.failure}
            onRetry={onRetry}
          />
        )}
      {/* The reply's words, to copy, once it has ended. */}
      {reply.text && !working && (
        <div className="studio-chat__turn-actions">
          <StudioChatCopy text={reply.text} />
        </div>
      )}
      {onCarryOn && (
        <div className="studio-chat__carry">
          <button type="button" className="button small" onClick={onCarryOn}>
            <Glyph name="refresh" />
            {t('studioChat.carryOn')}
          </button>
        </div>
      )}
    </article>
  );
}
