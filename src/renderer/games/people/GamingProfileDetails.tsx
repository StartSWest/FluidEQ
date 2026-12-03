/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import { REPOSITORY_URL } from '../../../common/branding';
import type { IYoursGamingProfile } from '../../../common/gaming';
import type { Translate } from '../../../common/i18n';
import ForumPostPanel from '../../eq/people/ForumPostPanel';
import shareDay from '../../eq/people/peopleText';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import type { IGamingProfileEntry } from '../gamingCatalog';
import GamingProfileCurve from '../GamingProfileCurve';
import GamingProfileGlyph from '../GamingProfileGlyph';
import {
  gamingProfileGlyph,
  type IGamingProfileFacts,
  sharedRackStages,
} from '../gamingProfileFacts';
import type { IGamingPeopleProfile } from './gamingPeople';
import { choicesOf, isGamingProfileListed } from './gamingListing';
import useGamingPostSource from './useGamingPostSource';

/** What the panel is about: one of the Lab's own profiles, or somebody's. */
export type TGamingDetailsSubject =
  | {
      kind: 'catalog';
      entry: IGamingProfileEntry;
      facts?: IGamingProfileFacts;
      chainName?: string;
      /** The games whose copies started from it. */
      users: readonly string[];
      /** The saved profile behind an entry of Yours. */
      own?: IYoursGamingProfile;
    }
  | {
      kind: 'people';
      shared: IGamingPeopleProfile;
      facts: IGamingProfileFacts;
      chainName?: string;
    };

/** A subject's key in the page's selection: its entry's id or its post's. */
export const detailsKeyOf = (subject: TGamingDetailsSubject): string =>
  subject.kind === 'people' ? subject.shared.id : subject.entry.id;

const reachText = (value: number, locale: string): string =>
  `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(value)}${String.fromCodePoint(0x202f)}dB`;

/**
 * "What it switches on": every part a game's copy would start with, in the
 * order the sound goes through them — the curve, the Game filter's three
 * reaches, the rack's chain and its stages, the Room, the correction.
 */
const stagesOf = (
  subject: TGamingDetailsSubject,
  t: Translate,
  locale: string,
): string[] => {
  const { facts, chainName } = subject;
  const parts: string[] = [];
  if (facts?.showsCurve) {
    parts.push(
      facts.curve
        ? `${t('gaming.stage.curve')} · ${t(facts.curve.labelKey)}`
        : t('gaming.profiles.noCurve'),
    );
  }
  if (facts?.filter) {
    // A part at 0 dB is a part the profile leaves alone: listed under "what
    // it switches on", it read as one it turns on.
    const { footstepsDb, dialogueDb, environmentDb } = facts.filter;
    const reaches: [string, number][] = [
      [t('dsp.game.footsteps'), footstepsDb],
      [t('dsp.game.dialogue'), dialogueDb],
      [t('dsp.game.environment'), environmentDb],
    ];
    parts.push(
      ...reaches
        .filter(([, db]) => db !== 0)
        .map(([label, db]) => `${label} ${reachText(db, locale)}`),
    );
  }
  if (chainName) {
    parts.push(chainName);
  }
  if (subject.kind === 'people') {
    parts.push(...sharedRackStages(subject.shared.profile.dsp, t));
  }
  if (facts?.roomNote) {
    parts.push(facts.roomNote);
  }
  if (subject.kind === 'people' && subject.shared.profile.headphone) {
    parts.push(t('gamingShare.card.correction'));
  }
  return parts;
};

/** A post's counts from the Gaming Lab's own file, for the presets' panel. */
const PostPanel = ({
  post,
  url,
  isOwn,
}: {
  post: number;
  url?: string;
  isOwn: boolean;
}) => {
  const source = useGamingPostSource(post);
  return <ForumPostPanel post={post} url={url} isOwn={isOwn} source={source} />;
};

interface IGamingProfileDetailsProps {
  subject: TGamingDetailsSubject;
  /** The presses, by kind (`GamingDetailsActions`). */
  actions: ReactNode;
  /** The quiet links under them: Rename, Delete on one of Yours. */
  links?: ReactNode;
  /** Closes the panel where it covers the list (narrow windows). */
  onClose: () => void;
}

/**
 * One profile, whole, beside the list (frame 2 of the mockup Ivan approved
 * on 2026-12-03): who made it and when, its curve drawn large, the games it
 * was made for, everything it switches on, then what can be done with it and
 * — for a post — what people made of it: its 👍, its comments, Report.
 */
const GamingProfileDetails = ({
  subject,
  actions,
  links,
  onClose,
}: IGamingProfileDetailsProps) => {
  const { t, locale } = useTranslation();
  const { facts } = subject;
  const list = new Intl.ListFormat(locale, {
    style: 'short',
    type: 'conjunction',
  });
  const own = subject.kind === 'catalog' ? subject.own : undefined;
  const name =
    subject.kind === 'people'
      ? subject.shared.profile.name
      : subject.entry.name;
  const glyph =
    facts?.glyph ??
    (subject.kind === 'catalog'
      ? gamingProfileGlyph(subject.entry.id)
      : 'room');

  let meta: ReactNode;
  let madeFor: readonly string[] = [];
  let post: { post: number; url?: string; isOwn: boolean } | undefined;
  if (subject.kind === 'people') {
    const { shared } = subject;
    madeFor = shared.profile.madeFor;
    post = { post: shared.post, url: shared.url, isOwn: false };
    meta = (
      <>
        <span>
          {t('gaming.people.by', { author: shared.author })}
          {' · '}
          {shareDay(shared.at, locale)}
        </span>
        <span className={`gaming-mark${shared.featured ? ' is-pick' : ''}`}>
          {shared.featured
            ? t('gaming.details.pick')
            : t('gaming.profile.kind.community')}
        </span>
      </>
    );
  } else if (own) {
    const listed = isGamingProfileListed(own);
    if (listed && own.forumPost) {
      madeFor = choicesOf(own, subject.users).madeFor;
      post = { post: own.forumPost.post, isOwn: true };
    } else if (own.people) {
      post = {
        post: own.people.post,
        url: `${REPOSITORY_URL}/discussions/${own.people.post}`,
        isOwn: false,
      };
    }
    meta = (
      <>
        {/* The hint above already says where it came from; the day is new. */}
        <span>{shareDay(new Date(own.savedAt).toISOString(), locale)}</span>
        {listed && (
          <span className="gaming-mark is-listed">
            {t('presetCommunity.listed')}
          </span>
        )}
      </>
    );
  } else {
    meta = (
      <span className="gaming-mark is-ready">{t('gaming.details.ready')}</span>
    );
  }
  const users = subject.kind === 'catalog' ? subject.users : [];
  const stages = stagesOf(subject, t, locale);

  return (
    <aside
      className="gaming-details"
      data-kind={glyph}
      aria-label={t('gaming.details.label', { name })}
    >
      <header className="gaming-details__head">
        <span className="gaming-profile__glyph gaming-details__glyph">
          <GamingProfileGlyph glyph={glyph} />
        </span>
        <span className="gaming-details__names">
          <h3 className="gaming-details__name">{name}</h3>
          {subject.kind === 'catalog' && (
            <span className="gaming-details__hint">{subject.entry.hint}</span>
          )}
          <span className="gaming-details__meta">{meta}</span>
        </span>
        <button
          type="button"
          className="gaming-details__close"
          aria-label={t('gaming.details.close')}
          title={t('gaming.details.close')}
          onClick={onClose}
        >
          <MenuIcon name="clear" />
        </button>
      </header>

      {facts?.showsCurve && (
        <div className="gaming-details__curve">
          <GamingProfileCurve gains={facts.curve?.gains ?? []} />
        </div>
      )}

      {madeFor.length > 0 && (
        <section className="gaming-details__part">
          <h4 className="gaming-cap">{t('gaming.details.madeFor')}</h4>
          <ul className="gaming-details__tags">
            {madeFor.map((game) => (
              <li key={game} className="gaming-profile__tag">
                {game}
              </li>
            ))}
          </ul>
        </section>
      )}

      {stages.length > 0 && (
        <section className="gaming-details__part">
          <h4 className="gaming-cap">{t('gaming.details.switches')}</h4>
          <ul className="gaming-details__stages">
            {stages.map((stage) => (
              <li key={stage}>
                <span className="gaming-dot" aria-hidden="true" />
                {stage}
              </li>
            ))}
          </ul>
        </section>
      )}

      {users.length > 0 && (
        <p className="gaming-details__used">
          {t('gaming.profiles.usedBy', { games: list.format(users) })}
        </p>
      )}

      <div className="gaming-details__actions">{actions}</div>
      {links && <div className="gaming-details__links">{links}</div>}

      {post && <PostPanel post={post.post} url={post.url} isOwn={post.isOwn} />}
    </aside>
  );
};

export default GamingProfileDetails;
