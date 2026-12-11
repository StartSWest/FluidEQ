/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import {
  ideaLetter,
  type IStudioIdeaCard,
} from '../../../../common/studioIdeas';
import type { TStudioSkillPick } from '../../../../common/studioSkillPicks';
import Glyph from '../../../community/Glyph';
import StudioSkillGlyph from '../../../studio/chat/StudioSkillGlyph';
import STUDIO_SKILL_NAMES from '../../../studio/chat/studioSkillNames';
import IdeaPicture from '../../../studio/ideas/IdeaPicture';
import StudioQuestionCard from '../../../studio/ideas/StudioQuestionCard';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import '../../../styles/StudioChat.scss';
import '../../../styles/StudioChatAdd.scss';
import '../../../styles/StudioIdeaBoard.scss';

const nothing = () => undefined;

/** Four made-up ideas, each a different analyzer in its own material. */
const IDEAS: readonly (Omit<IStudioIdeaCard, 'name' | 'line'> & {
  named: TStudioSkillPick;
})[] = [
  {
    named: 'leds',
    form: 'leds',
    material: 'light',
    colours: ['#39e27a', '#ffd24a', '#ff4a3d'],
    ground: '#0a0d0c',
    paint: 'up',
  },
  {
    named: 'glass',
    form: 'tubes',
    material: 'glass',
    colours: ['#5fd4ff', '#8a7bff'],
    ground: '#0b1020',
    paint: 'across',
  },
  {
    named: 'needles',
    form: 'needles',
    material: 'metal',
    colours: ['#f3e3bd', '#d9643a'],
    ground: '#17120d',
    paint: 'across',
  },
  {
    named: 'scope',
    form: 'scope',
    material: 'light',
    colours: ['#7dffb0', '#3ad17a'],
    ground: '#06110b',
    paint: 'across',
  },
];

const SKILLS: readonly TStudioSkillPick[] = [
  'columns',
  'waves',
  'leds',
  'needles',
  'glass',
  'metal',
  'beat',
  'peaks',
];
const ANSWERS: readonly TStudioSkillPick[] = [
  'columns',
  'waves',
  'leds',
  'scope',
];

const IDEA_SECONDS = 3;

/**
 * The Studio's chat before it builds: four ideas, each drawn by the chat's
 * own painter (`IdeaPicture`) and moving in turn, one at a time, to the demo
 * song nobody hears; the question it may ask (`StudioQuestionCard`); and
 * the skills behind its +. The tiles and the list are `StudioIdeaBoard`'s
 * and `StudioChatAdd`'s markup: theirs act on the member's own chat.
 */
export default function IdeasLive() {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / IDEA_SECONDS) % IDEAS.length;
      setPlaying((before) => (before === next ? before : next));
    },
    { fps: 4, still: 0 },
  );
  return (
    <div className="tour-live27-ideas">
      <div className="studio-ideas">
        <ul className="studio-ideas__cards">
          {IDEAS.map(({ named, ...idea }, index) => {
            const isPlaying = playing === index;
            const name = t(STUDIO_SKILL_NAMES[named]);
            return (
              <li
                key={named}
                className={`studio-idea-card${isPlaying ? ' is-playing' : ''}`}
              >
                <button type="button" className="studio-idea-card__picture">
                  <IdeaPicture
                    card={{ ...idea, name, line: '' }}
                    index={index}
                    playing={isPlaying}
                  />
                  <span className="studio-idea-card__letter">
                    {ideaLetter(index)}
                  </span>
                </button>
                <h4>{name}</h4>
                <div className="studio-idea-card__acts">
                  <button
                    type="button"
                    className={`button small${isPlaying ? '' : ' subtle'}`}
                  >
                    {t('studioChat.ideas.make')}
                  </button>
                  <button type="button" className="button small subtle">
                    {t('studioChat.ideas.more')}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="tour-live27-ideas__side">
        <StudioQuestionCard
          question={{
            question: t('tour.v27.ideas.question'),
            answers: ANSWERS.map((id) => ({
              label: t(STUDIO_SKILL_NAMES[id]),
            })),
          }}
          onSay={nothing}
        />
        <div className="studio-chat-pop studio-chat-pop--add tour-live27-ideas__skills">
          <button
            type="button"
            className="studio-chat-pop__item studio-chat-pop__back"
          >
            <Glyph name="add" />
            <span>{t('studioChat.skills')}</span>
          </button>
          <div className="studio-skills">
            <div className="studio-skills__picks">
              {SKILLS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="studio-skills__pick"
                  aria-pressed={id === 'glass'}
                >
                  <StudioSkillGlyph id={id} />
                  <span>{t(STUDIO_SKILL_NAMES[id])}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
