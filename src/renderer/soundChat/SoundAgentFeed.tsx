/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { memo, useMemo } from 'react';
import type {
  ISoundAgentActivity,
  ISoundAgentStep,
} from '../../common/soundChat/soundAgentActivity';
import {
  SOUND_CHAT_KEY,
  type TSoundCard,
} from '../../common/soundChat/soundChat';
import { useTranslation } from '../utils/I18nContext';
import SoundAgentCurve from './SoundAgentCurve';
import { SoundProgressLine } from './SoundChatParts';
import SoundStepCard from './SoundStepCard';
import {
  SOUND_AGENT_TONE,
  SOUND_AGENT_WHY,
  soundAgentLine,
  type TSoundAgentTone,
} from './soundAgentWords';
import { soundPresetName } from './soundReads';

/**
 * What the member's own AI does through FluidEQ, as a timeline like the
 * built-in chat's, the newest at the foot (Ivan, 2026-12-15: "display the
 * result as it goes in the app ... not the chat since we don't have a
 * legal way"). Each call is a line the moment it comes and is answered in
 * place: a measurement draws its spectrum, a draft its curve, its changes
 * and its own Before / Draft and Keep, from the very answer the assistant
 * was given. Its chat stays in its own window: only the calls are here.
 *
 * Drawn from the activity main pushes (`soundAgentStore.ts`): a line
 * renders again only when its own step changes, so nothing here moves
 * while music plays or a measurement counts up.
 */

const MARK: Record<TSoundAgentTone, string> = {
  read: 'M4 10v4h4l5 4V6L8 10z M17 9a4 4 0 0 1 0 6',
  measured: 'M5 20V11 M10 20V5 M15 20v-8 M20 20v-4',
  draft: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 5v4 M9 15v4',
  saved: 'M7 4h10v16l-5-4-5 4z',
  live: 'M12 4v16',
};
const FAILED_MARK = 'M12 4l9 16H3z M12 10v4 M12 17v.5';

function Mark({ step }: { step: ISoundAgentStep }) {
  const tone = SOUND_AGENT_TONE[step.tool];
  return (
    <span className="sound-agent-step__mark" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={step.state === 'failed' ? FAILED_MARK : MARK[tone]} />
      </svg>
    </span>
  );
}

function StepCard({ card }: { card: TSoundCard }) {
  return (
    <div className="sound-agent-step__card">
      <SoundStepCard
        card={card}
        figure={
          card.card === 'draft' ? (
            <SoundAgentCurve curve={card.profile?.curve} />
          ) : undefined
        }
      />
    </div>
  );
}

/** One call: answered in place, drawn again only when it changes. */
const Step = memo(function Step({
  step,
  time,
}: {
  step: ISoundAgentStep;
  time: string;
}) {
  const { t } = useTranslation();
  const line = useMemo(
    () => soundAgentLine(step, t, (id) => soundPresetName(id, t)),
    [step, t],
  );
  return (
    <li
      className={`sound-agent-step is-${SOUND_AGENT_TONE[step.tool]} is-${step.state}`}
      aria-busy={step.state === 'running'}
    >
      <Mark step={step} />
      <span className="sound-agent-step__title">{line.title}</span>
      <time
        className="sound-agent-step__time"
        dateTime={new Date(step.at).toISOString()}
      >
        {step.state === 'running' ? t('soundChat.feed.now') : time}
      </time>
      {step.state === 'failed' && (
        <span className="sound-agent-step__detail is-why">
          {t(SOUND_AGENT_WHY[step.why ?? 'other'])}
        </span>
      )}
      {line.detail && (
        <span className="sound-agent-step__detail">{line.detail}</span>
      )}
      {line.card && <StepCard card={line.card} />}
    </li>
  );
});

function SoundAgentFeed({ activity }: { activity: ISoundAgentActivity }) {
  const { t, locale } = useTranslation();
  const clock = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
    [locale],
  );
  const { steps } = activity;
  return (
    <section
      className="sound-agent-feed"
      aria-label={t('soundChat.feed.title')}
    >
      <h3 className="sound-agent-feed__title">{t('soundChat.feed.title')}</h3>
      <ol className="sound-agent-feed__steps">
        {steps.map((step) => (
          <Step key={step.id} step={step} time={clock.format(step.at)} />
        ))}
      </ol>
      {/* The measurement under way, with its Cancel: the chat's own line. */}
      {/* The member's own AI measures as the general tuning. */}
      <SoundProgressLine chat={SOUND_CHAT_KEY} />
      <p className="sound-agent-feed__note">{t('soundChat.feed.note')}</p>
    </section>
  );
}

export default memo(SoundAgentFeed);
