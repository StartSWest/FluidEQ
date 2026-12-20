/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useState } from 'react';
import { cleanMadeFor } from '../../common/gamingShare/gamingShareCode';
import GamingShareCard from '../games/people/GamingShareCard';
import { useTranslation } from '../utils/I18nContext';
import ForumGlyph from './ForumGlyph';
import type { ITopicGaming } from './gamingTopic';
import type { TGamingTopicCode } from './useGamingTopicCode';

interface IGamingTopicAttachmentProps {
  gaming: ITopicGaming;
  code: TGamingTopicCode | undefined;
  disabled: boolean;
  onChange: (next: ITopicGaming) => void;
  onRemove: () => void;
}

/** The games as typed, one name per comma; Enter never posts from here. */
const gamesOf = (text: string): string[] => cleanMadeFor(text.split(','));

/**
 * A Gaming profile attached to a new topic (frame 4 of the approved
 * mockup): the card of exactly what the post will hold, the games it was
 * made for — what lets somebody search "Valorant" and find it — and the two
 * choices. The headphone correction is left out by default (Ivan accepted
 * the call on 2026-12-03): it fits the poster's headphones only, and the
 * person taking the profile has their own.
 */
const GamingTopicAttachment = ({
  gaming,
  code,
  disabled,
  onChange,
  onRemove,
}: IGamingTopicAttachmentProps) => {
  const { t } = useTranslation();
  const gamesId = useId();
  const roomId = useId();
  const correctionId = useId();
  const [gamesText, setGamesText] = useState(gaming.madeFor.join(', '));

  return (
    <>
      <div className="forum__field">
        <span className="forum__label">{t('gamingShare.forum.attached')}</span>
        {code?.state === 'ready' && (
          <GamingShareCard
            profile={code.profile}
            aside={
              <button
                type="button"
                className="forum__icon-button preset-share-card__remove"
                aria-label={t('gamingShare.forum.remove')}
                title={t('gamingShare.forum.remove')}
                disabled={disabled}
                onClick={onRemove}
              >
                <ForumGlyph name="close" />
              </button>
            }
          />
        )}
        {code?.state === 'reading' && (
          <div
            className="preset-share-card gaming-share-card is-reading"
            aria-busy="true"
          >
            <span className="preset-share-card__words">
              <strong>{gaming.name}</strong>
              <span>{t('gamingShare.forum.reading')}</span>
            </span>
          </div>
        )}
        {code?.state === 'failed' && (
          <p className="preset-share-card__problem">
            {t('gamingShare.forum.failed')}
          </p>
        )}
      </div>

      <label className="forum__field" htmlFor={gamesId}>
        <span className="forum__label">{t('gamingShare.forum.madeFor')}</span>
        <input
          id={gamesId}
          value={gamesText}
          placeholder={t('gamingShare.forum.madeForPlaceholder')}
          disabled={disabled}
          maxLength={700}
          onChange={(event) => setGamesText(event.target.value)}
          onBlur={() => {
            const madeFor = gamesOf(gamesText);
            setGamesText(madeFor.join(', '));
            onChange({ ...gaming, madeFor });
          }}
        />
        <span className="forum__aside">
          {t('gamingShare.forum.madeForHint')}
        </span>
      </label>

      {/* Not a `forum__field`: its rule widens every input to the column,
          and these are checkboxes. */}
      <div className="gaming-topic__includes">
        <label className="gaming-topic__include" htmlFor={roomId}>
          <input
            id={roomId}
            type="checkbox"
            checked={gaming.room}
            disabled={disabled}
            onChange={(event) =>
              onChange({ ...gaming, room: event.target.checked })
            }
          />
          <span>
            <strong>{t('gamingShare.forum.includeRoom')}</strong>
            <small>{t('gamingShare.forum.includeRoomHint')}</small>
          </span>
        </label>
        <label className="gaming-topic__include" htmlFor={correctionId}>
          <input
            id={correctionId}
            type="checkbox"
            checked={gaming.headphone}
            disabled={disabled}
            onChange={(event) =>
              onChange({ ...gaming, headphone: event.target.checked })
            }
          />
          <span>
            <strong>{t('gamingShare.forum.includeCorrection')}</strong>
            <small>{t('gamingShare.forum.includeCorrectionHint')}</small>
          </span>
        </label>
      </div>
    </>
  );
};

export default GamingTopicAttachment;
