/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { ISharedGamingProfile } from '../../../common/gamingShare/gamingShareCode';
import { useTranslation } from '../../utils/I18nContext';
import GamingProfileCurve from '../GamingProfileCurve';
import GamingProfileGlyph from '../GamingProfileGlyph';
import { sharedProfileFacts, sharedRackStages } from '../gamingProfileFacts';

interface IGamingShareCardProps {
  profile: ISharedGamingProfile;
  /** Who shared it; the card says "Gaming profile" without. */
  byline?: string;
  /** The card's own end: a remove button in a post being written. */
  aside?: ReactNode;
  /** The presses under it: Add to my Gaming profiles, and so on. */
  children?: ReactNode;
}

/**
 * A shared Gaming profile as somebody about to take it sees it, in a post
 * being written and a post being read (Ivan approved the mockup on
 * 2026-12-03, frames 4 and 5): its name and the games it was made for, its
 * curve, and what it switches on as chips — the Game filter's lift, the
 * rack's stages and the Room — the presets' own card (`PresetShareCard`), so
 * the two read alike in the Forum.
 *
 * Drawn from the code's own numbers, read and clamped, never from the post.
 */
const GamingShareCard = ({
  profile,
  byline,
  aside,
  children,
}: IGamingShareCardProps) => {
  const { t, locale } = useTranslation();
  const facts = sharedProfileFacts(profile, t);
  const stages = sharedRackStages(profile.dsp, t);
  const games = new Intl.ListFormat(locale, {
    style: 'short',
    type: 'conjunction',
  }).format(profile.madeFor);
  const db = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });
  const line = [
    byline ?? t('gamingShare.card.kind'),
    profile.madeFor.length > 0 ? t('gamingShare.card.madeFor', { games }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div
      className="preset-share-card gaming-share-card"
      data-kind={facts.glyph}
    >
      <div className="preset-share-card__head">
        <span className="gaming-profile__glyph gaming-share-card__glyph">
          <GamingProfileGlyph glyph={facts.glyph} />
        </span>
        <span className="preset-share-card__words">
          <strong>{profile.name}</strong>
          <span>{line}</span>
        </span>
        {aside}
      </div>
      {facts.curve && (
        <GamingProfileCurve
          gains={facts.curve.gains}
          className="gaming-share-card__curve"
        />
      )}
      <ul className="preset-share-card__stages">
        {facts.filter && (
          <li className="preset-share-card__chip is-curve">
            {t('gamingShare.card.footsteps', {
              db: `${db.format(facts.filter.footstepsDb)}${String.fromCodePoint(0x202f)}dB`,
            })}
          </li>
        )}
        {facts.curve && (
          <li className="preset-share-card__chip">{t(facts.curve.labelKey)}</li>
        )}
        {stages.map((stage) => (
          <li key={stage} className="preset-share-card__chip">
            {stage}
          </li>
        ))}
        {facts.roomNote && (
          <li className="preset-share-card__chip">{facts.roomNote}</li>
        )}
        {profile.headphone && (
          <li className="preset-share-card__chip">
            {t('gamingShare.card.correction')}
          </li>
        )}
      </ul>
      {children && <div className="preset-share-card__actions">{children}</div>}
    </div>
  );
};

export default GamingShareCard;
