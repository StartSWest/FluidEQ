/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ideaLetter } from '../../../../common/studioIdeas';
import type { TStudioSkillPick } from '../../../../common/studioSkillPicks';
import Glyph from '../../../community/Glyph';
import { HelpStudioChat } from '../../../help/live/studioBench';
import STUDIO_SKILL_NAMES from '../../../studio/chat/studioSkillNames';
import IdeaPicture from '../../../studio/ideas/IdeaPicture';
import StudioQuestionCard from '../../../studio/ideas/StudioQuestionCard';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourMenuAt from './window/TourMenuAt';
import TourStudioKnobs from './window/TourStudioKnobs';
import TourStudioPage, { TourStudioWelcome } from './window/TourStudioPage';
import { AURORA, FERRO, ORGAN, STRING } from './tourIdeas';
import neonCity from '../../../../../assets/tour/scene-neon-city.jpg';
import '../../../styles/StudioChat.scss';
import '../../../styles/StudioChatAdd.scss';
import '../../../styles/StudioIdeaBoard.scss';

/**
 * The Studio's chat before it builds, walked: ideas asked for from the + in
 * its box, the four of them - each a small scene of its own, as the chat
 * writes them (`tourIdeas.ts`) - drawn by the chat's own painter
 * (`IdeaPicture`), the one pointed at moving to the demo song nobody
 * hears, and the question it asks when what is wanted is open
 * (`StudioQuestionCard`). The + menu and the tiles are `StudioChatAdd`'s and
 * `StudioIdeaBoard`'s markup: theirs act on the member's own chat.
 */
const ADD = '.studio-chat__add';
const BOX = '.studio-chat__composer, .studio-chat-pop';
const cardAt = (at: number) => `.studio-idea-card:nth-child(${at})`;
export const IDEAS_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: '.studio-chat' },
  { point: 1, seconds: 2.2, focus: BOX, spot: ADD, press: 'left' },
  {
    point: 1,
    seconds: 2.8,
    focus: BOX,
    spot: '[data-tour="ideas"]',
    press: 'left',
  },
  { point: 2, seconds: 3, focus: '.studio-ideas', spot: cardAt(1) },
  { point: 2, seconds: 3, focus: '.studio-ideas', spot: cardAt(2) },
  {
    point: 2,
    seconds: 2.6,
    focus: '.studio-ideas',
    spot: `${cardAt(2)} .studio-idea-card__acts .button:first-child`,
    press: 'left',
  },
  { point: 3, seconds: 2.6, focus: '.studio-chat', spot: '.studio-question' },
  {
    point: 3,
    seconds: 3.4,
    focus: '.studio-chat__mine, .studio-question',
    spot: '.studio-question__answer:nth-child(2)',
    press: 'left',
  },
];
const MENU = 2;
const BOARD = 3;
const SECOND = 4;
const QUESTION = 6;
/** The four ideas, the second one moving. */
export const IDEAS_STILL = SECOND;

/** The chat dragged wide, where the four ideas stand two by two. */
const CHAT = 600;

const nothing = () => undefined;

/** Four made-up ideas: the spectrum each time, made of something else each time. */
const IDEAS = [
  {
    key: 'string',
    source: STRING,
    colours: ['#efe9dc', '#2b3a67', '#c0502a'],
  },
  {
    key: 'aurora',
    source: AURORA,
    colours: ['#04121a', '#38ff94', '#9e4cf2'],
  },
  {
    key: 'organ',
    source: ORGAN,
    colours: ['#ff3b2f', '#ffb02e', '#c7dcff'],
  },
  {
    key: 'ferro',
    source: FERRO,
    colours: ['#2b2050', '#050508', '#fff1d6'],
  },
] as const;

const ANSWERS: readonly TStudioSkillPick[] = [
  'columns',
  'waves',
  'leds',
  'scope',
];

/** What opens behind the + in the box. */
const AddMenu = () => {
  const { t } = useTranslation();
  const rows = [
    ['camera', 'studioChat.attach'],
    ['image', 'studioChat.attachPicture'],
    ['feature-requests', 'studioChat.ideas.start'],
    ['studio', 'studioChat.skills'],
  ] as const;
  return (
    <div className="studio-chat-pop studio-chat-pop--add">
      {rows.map(([glyph, word]) => (
        <button
          key={word}
          type="button"
          className="studio-chat-pop__item"
          data-tour={glyph === 'feature-requests' ? 'ideas' : undefined}
        >
          <Glyph name={glyph} />
          <span>{t(word)}</span>
          {word === 'studioChat.skills' && (
            <Glyph name="next" className="studio-chat-pop__on" />
          )}
        </button>
      ))}
    </div>
  );
};

/** The four ideas, the one pointed at moving. */
const Board = ({ playing }: { playing: number }) => {
  const { t } = useTranslation();
  return (
    <div className="studio-ideas">
      <p className="studio-ideas__hint">{t('studioChat.ideas.hint')}</p>
      <ul className="studio-ideas__cards">
        {IDEAS.map(({ key, source, colours }, index) => {
          const isPlaying = playing === index;
          const name = t(`tour.v27.ideas.${key}`);
          return (
            <li
              key={key}
              className={`studio-idea-card${isPlaying ? ' is-playing' : ''}`}
            >
              <button type="button" className="studio-idea-card__picture">
                <IdeaPicture
                  card={{
                    name,
                    line: '',
                    colours: [...colours],
                    source,
                  }}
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
      <div className="studio-ideas__foot">
        <button type="button" className="button small subtle">
          {t('studioChat.ideas.mix')}
        </button>
        <button type="button" className="button small subtle">
          {t('studioChat.ideas.four')}
        </button>
      </div>
    </div>
  );
};

/** What the member wrote. */
const Said = ({ children }: { children: string }) => (
  <div className="studio-chat__mine">
    <div className="studio-chat__me">
      <p>{children}</p>
    </div>
  </div>
);

const Conversation = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  if (shot >= QUESTION) {
    return (
      <>
        <Said>{t('tour.v27.ideas.ask')}</Said>
        <StudioQuestionCard
          question={{
            question: t('tour.v27.ideas.question'),
            answers: ANSWERS.map((id) => ({
              label: t(STUDIO_SKILL_NAMES[id]),
            })),
          }}
          onSay={nothing}
        />
      </>
    );
  }
  return (
    <>
      <Said>{t('studioChat.ideas.say.four')}</Said>
      <Board playing={shot >= SECOND ? 1 : 0} />
    </>
  );
};

export default function IdeasLive({ shot }: IWalkDrawingProps) {
  return (
    <TourStudioPage
      still={neonCity}
      chatWidth={CHAT}
      tab="tune"
      work={<TourStudioKnobs />}
      chat={
        <HelpStudioChat>
          {shot >= BOARD ? (
            <div className="studio-chat__thread tour-window__thread">
              <Conversation shot={shot} />
            </div>
          ) : (
            <TourStudioWelcome />
          )}
        </HelpStudioChat>
      }
      over={
        shot === MENU && (
          <TourMenuAt target={ADD} at="above">
            <AddMenu />
          </TourMenuAt>
        )
      }
    />
  );
}
