/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../common/errors';
import { findGamingShareCode } from '../../common/gamingShare/gamingShareCode';
import GamingShareCard from '../games/people/GamingShareCard';
import useSharedGamingProfile from '../games/people/useSharedGamingProfile';
import { sayGamingProfilesChanged } from '../games/useGamingData';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { addGamingProfile } from '../utils/gamingShareApi';
import { useTranslation } from '../utils/I18nContext';

interface IPostGamingCardProps {
  /** The post's HTML as GitHub rendered it: only its code is read. */
  html: string;
  author: string;
  /**
   * The topic's number, on its opening post alone: the profile added from
   * there remembers the post it came from (its likes, its comments).
   */
  topic?: number;
}

/**
 * The Gaming profile a post carries, as a card under the post with Add to
 * my Gaming profiles (frame 5 of the approved mockup). Found by its code
 * anywhere in the post and drawn from the code alone.
 */
const GamingInPost = ({ html, author, topic }: IPostGamingCardProps) => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqLayers();
  const read = useSharedGamingProfile(html);
  const [state, setState] = useState<'idle' | 'adding' | 'added'>('idle');

  if (!read) {
    return null;
  }
  if (!read.ok) {
    return read.problem === 'newer' || read.problem === 'damaged' ? (
      <p className="preset-share-card__problem">
        {t(
          read.problem === 'newer'
            ? 'gamingShare.import.newer'
            : 'gamingShare.import.damaged',
        )}
      </p>
    ) : null;
  }
  const code = findGamingShareCode(html);
  return (
    <GamingShareCard
      profile={read.profile}
      byline={t('presetShare.card.by', { author })}
    >
      <button
        type="button"
        className={`button small${state === 'adding' ? ' is-running' : ''}`}
        disabled={state !== 'idle' || !code}
        onClick={() => {
          if (!code) {
            return;
          }
          setState('adding');
          addGamingProfile(
            `FQG${code.version}.${code.payload}`,
            topic ? { post: topic, author } : undefined,
          )
            .then(() => {
              setState('added');
              sayGamingProfilesChanged();
              return true;
            })
            .catch((error: unknown) => {
              setState('idle');
              setGlobalError(error as ErrorDescription);
            });
        }}
      >
        <MenuIcon name={state === 'added' ? 'check' : 'download'} />
        {state === 'added'
          ? t('gamingShare.card.added')
          : t('gamingShare.card.add')}
      </button>
    </GamingShareCard>
  );
};

const PostGamingCard = ({ html, author, topic }: IPostGamingCardProps) =>
  // Most posts carry none: they read nothing.
  findGamingShareCode(html) ? (
    <GamingInPost html={html} author={author} topic={topic} />
  ) : null;

export default PostGamingCard;
