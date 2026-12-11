/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { ideaLetter, type IStudioIdeaCard } from 'common/studioIdeas';
import Glyph from '../../community/Glyph';
import { LookTileSoundScope } from '../../graph/lookTileSound';
import { useTranslation } from '../../utils/I18nContext';
import { useOnePlaying, useTileAttention } from '../../utils/onePlaying';
import useReducedMotion from '../../utils/useReducedMotion';
import IdeaPicture from './IdeaPicture';
import '../../styles/StudioIdeaBoard.scss';

function IdeaTile({
  card,
  index,
  picked,
  mixing,
  onSay,
  onPick,
  onPlay,
}: {
  card: IStudioIdeaCard;
  index: number;
  /** Chosen as one of the two to mix. */
  picked: boolean;
  mixing: boolean;
  onSay: (text: string) => void;
  onPick: () => void;
  /** It has been pointed at, so the board may need the music. */
  onPlay: () => void;
}) {
  const { t } = useTranslation();
  const letter = ideaLetter(index);
  const { attention, handlers } = useTileAttention();
  const reduced = useReducedMotion();
  const playing = useOnePlaying(attention && !reduced);
  const named = { letter, name: card.name };
  return (
    <li
      className={`studio-idea-card${playing ? ' is-playing' : ''}${picked ? ' is-picked' : ''}`}
      onPointerEnter={() => {
        handlers.onPointerEnter();
        if (!reduced) {
          onPlay();
        }
      }}
      onPointerLeave={handlers.onPointerLeave}
      onFocus={(event) => {
        handlers.onFocus(event);
        if (!reduced) {
          onPlay();
        }
      }}
      onBlur={handlers.onBlur}
    >
      <button
        type="button"
        className="studio-idea-card__picture"
        aria-label={mixing ? card.name : t('studioChat.ideas.say.make', named)}
        aria-pressed={mixing ? picked : undefined}
        onClick={() =>
          mixing ? onPick() : onSay(t('studioChat.ideas.say.make', named))
        }
      >
        <IdeaPicture card={card} index={index} playing={playing} />
        <span className="studio-idea-card__letter" aria-hidden="true">
          {picked ? <Glyph name="check" /> : letter}
        </span>
      </button>
      <h4>{card.name}</h4>
      <p>{card.line}</p>
      {/* Always there, so two cards side by side keep their presses level. */}
      <span className="studio-idea-card__sound">{card.sound}</span>
      {!mixing && (
        <div className="studio-idea-card__acts">
          <button
            type="button"
            // Loud on the one being looked at alone: four loud presses in a
            // column shout each other down.
            className={`button small${attention ? '' : ' subtle'}`}
            onClick={() => onSay(t('studioChat.ideas.say.make', named))}
          >
            {t('studioChat.ideas.make')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={() => onSay(t('studioChat.ideas.say.more', named))}
          >
            {t('studioChat.ideas.more')}
          </button>
        </div>
      )}
    </li>
  );
}

/**
 * Ideas for a scene, in the chat, each one drawn and moving when pointed at
 * (Ivan, 2026-12: "generate mockups with ideas"). Every press is said as the
 * member's own message, so what they picked reads back in the conversation;
 * they may also answer in words, which is what the box is for.
 */
export default function StudioIdeaBoard({
  ideas,
  onSay,
}: {
  ideas: readonly IStudioIdeaCard[];
  onSay: (text: string) => void;
}) {
  const { t } = useTranslation();
  const [listening, setListening] = useState(false);
  // The two being mixed, in the order they were pressed; none while not.
  const [mix, setMix] = useState<readonly number[]>();
  const [first, second] = mix ?? [];
  const ready = first !== undefined && second !== undefined;
  const pick = (index: number) =>
    setMix((was = []) =>
      was.includes(index)
        ? was.filter((each) => each !== index)
        : [...was.slice(-1), index],
    );
  return (
    <LookTileSoundScope listening={listening}>
      <div
        className="studio-ideas"
        role="group"
        aria-label={t('studioChat.ideas.board')}
      >
        <p className="studio-ideas__hint" aria-live="polite">
          {t(mix ? 'studioChat.ideas.mixPick' : 'studioChat.ideas.hint')}
        </p>
        <ul className="studio-ideas__cards">
          {ideas.map((card, index) => (
            <IdeaTile
              // Two of one board never share a name (`ideaTools.ts`).
              key={card.name}
              card={card}
              index={index}
              picked={mix?.includes(index) ?? false}
              mixing={mix !== undefined}
              onSay={onSay}
              onPick={() => pick(index)}
              onPlay={() => setListening(true)}
            />
          ))}
        </ul>
        <div className="studio-ideas__foot">
          {ready && (
            <button
              type="button"
              className="button small"
              onClick={() => {
                setMix(undefined);
                onSay(
                  t('studioChat.ideas.say.mix', {
                    a: `${ideaLetter(first)} “${ideas[first].name}”`,
                    b: `${ideaLetter(second)} “${ideas[second].name}”`,
                  }),
                );
              }}
            >
              {t('studioChat.ideas.mixGo', {
                a: ideaLetter(first),
                b: ideaLetter(second),
              })}
            </button>
          )}
          <button
            type="button"
            className="button small subtle"
            aria-pressed={mix !== undefined}
            onClick={() => setMix((was) => (was ? undefined : []))}
          >
            {t('studioChat.ideas.mix')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={() => onSay(t('studioChat.ideas.say.four'))}
          >
            {t('studioChat.ideas.four')}
          </button>
        </div>
      </div>
    </LookTileSoundScope>
  );
}
