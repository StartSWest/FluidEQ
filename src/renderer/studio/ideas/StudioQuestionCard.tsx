/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IStudioQuestion } from 'common/studioIdeas';
import { useTranslation } from '../../utils/I18nContext';
import '../../styles/StudioIdeaBoard.scss';

/**
 * The one question the assistant may ask before a new scene, with its
 * answers to press (Ivan, 2026-12: "ask user about which direction"). An
 * answer is sent as the member's own message. Once they have answered -
 * here or in words - it stays as it was asked, with what they chose marked.
 */
export default function StudioQuestionCard({
  question,
  answer,
  onSay,
}: {
  question: IStudioQuestion;
  /** What the member said next, once they have. */
  answer?: string;
  onSay: (text: string) => void;
}) {
  const { t } = useTranslation();
  const answered = answer !== undefined;
  const ideasFirst = t('studioChat.ideas.say.first');
  return (
    <div
      className={`studio-question${answered ? ' is-answered' : ''}`}
      role="group"
      aria-label={question.question}
    >
      <p className="studio-question__title">{question.question}</p>
      <div className="studio-question__answers">
        {question.answers.map(({ label, hint }) => (
          <button
            key={label}
            type="button"
            className={`studio-question__answer${answer === label ? ' is-chosen' : ''}`}
            disabled={answered}
            onClick={() => onSay(label)}
          >
            <span>{label}</span>
            {hint && <small>{hint}</small>}
          </button>
        ))}
        <button
          type="button"
          className={`studio-question__answer is-wide${answer === ideasFirst ? ' is-chosen' : ''}`}
          disabled={answered}
          onClick={() => onSay(ideasFirst)}
        >
          <span>{t('studioChat.ideas.firstButton')}</span>
        </button>
      </div>
    </div>
  );
}
