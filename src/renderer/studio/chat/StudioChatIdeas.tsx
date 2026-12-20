/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import { useTranslation } from '../../utils/I18nContext';
import type { IStudioIdea } from '../aiIdeas';

interface IStudioChatIdeasProps {
  /** What the group is: its caption, and its name to a screen reader. */
  label: string;
  ideas: readonly IStudioIdea[];
  /** The idea's whole request, into the message box. */
  onIdea: (idea: string) => void;
}

/**
 * The suggestions in an empty chat, under a caption that says what they
 * are: a chip each, its whole request shown on hover and put in the message
 * box on a press, to be sent as it is or changed first. The same chips for
 * a new scene and for a change to the open one (`aiIdeas.ts`).
 */
export default function StudioChatIdeas({
  label,
  ideas,
  onIdea,
}: IStudioChatIdeasProps) {
  const { t } = useTranslation();
  const captionId = useId();
  return (
    <div
      className="studio-chat__ideas"
      role="group"
      aria-labelledby={captionId}
    >
      <span className="studio-chat__ideas-caption" id={captionId}>
        {label}
      </span>
      {ideas.map((entry) => (
        <button
          key={entry.label}
          type="button"
          className="studio-idea"
          title={t(entry.idea)}
          onClick={() => onIdea(t(entry.idea))}
        >
          {t(entry.label)}
        </button>
      ))}
    </div>
  );
}
