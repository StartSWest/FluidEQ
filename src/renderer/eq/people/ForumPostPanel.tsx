/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import ForumGlyph from '../../forum/ForumGlyph';
import { openForumTopic } from '../../forum/presetTopic';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import PeopleLikes from './PeopleLikes';
import shareDay from './peopleText';
import useForumPost, { type IForumPostSource } from './useForumPost';

interface IForumPostPanelProps {
  /** The discussion's number on GitHub. */
  post: number;
  /** The post's address, for Report on GitHub; none for the listener's own. */
  url?: string;
  /** The listener's own post: no Like, no Report. */
  isOwn: boolean;
  /** The board's file, where it is not Presets' (`IForumPostSource`). */
  source?: IForumPostSource;
}

/**
 * In a preset's notes, for one that is a post on the forum's Presets board —
 * a Featured or Community preset, one added from them, or the listener's own
 * in Community: what people made of it (Ivan, 2026-11-30: "likes, stars and
 * reviews → forum"). Its 👍 count and its comments, the newest few of them,
 * then the presses: Like and Review on the forum, and Report on GitHub,
 * quiet, at the end.
 *
 * Like is cast here when GitHub can be asked (signed in to GitHub in the
 * Forum); otherwise it opens the post in the Forum, where the sign-in is.
 * Review always opens the post in the Forum, whose composer is where a
 * comment is written. Report opens the post on GitHub itself, whose own
 * report is what reaches its moderators. Nothing here asks FluidEQ's server.
 */
const ForumPostPanel = ({ post, url, isOwn, source }: IForumPostPanelProps) => {
  const { t, locale } = useTranslation();
  const { shown, isSignedIn, like, ensure } = useForumPost(post, source);
  const [isVoting, setVoting] = useState(false);

  // Signed out, the counts are the community file's: asked for here too, as
  // the notes of a preset of the listener's open with no tab having asked.
  useEffect(() => {
    ensure().catch(() => undefined);
  }, [ensure]);

  const label = isOwn
    ? t('presetCommunity.yourPost')
    : t('presetCommunity.onForum');

  if (shown.state === 'gone') {
    return (
      <section className="preset-post" aria-label={label}>
        <span className="preset-post__eyebrow">{label}</span>
        <p className="preset-post__line">{t('presetCommunity.gone')}</p>
      </section>
    );
  }
  if (shown.state === 'loading') {
    // The counts' own height, held while they are asked for, so nothing
    // under them moves when the answer lands.
    return (
      <section className="preset-post" aria-label={label} aria-busy="true">
        <span className="preset-post__eyebrow">{label}</span>
        <span className="preset-post__counts is-loading" aria-hidden="true" />
      </section>
    );
  }

  const view = shown.state === 'ready' ? shown.view : undefined;
  const numbers = new Intl.NumberFormat(locale);
  const canLikeHere = isSignedIn && view?.canVote === true;
  const pressLike = async () => {
    if (!canLikeHere) {
      openForumTopic(post);
      return;
    }
    setVoting(true);
    try {
      // GitHub refused it here: the post, where the Forum says why.
      if (!(await like())) {
        openForumTopic(post);
      }
    } catch {
      openForumTopic(post);
    } finally {
      setVoting(false);
    }
  };

  return (
    <section className="preset-post" aria-label={label}>
      <span className="preset-post__eyebrow">{label}</span>
      {view ? (
        <span className="preset-post__counts">
          <PeopleLikes count={view.votes} isPill />
          <span className="preset-post__pill">
            <ForumGlyph name="reply" className="preset-post__glyph" />
            {view.replies === 1
              ? t('presetCommunity.comments.one')
              : t('presetCommunity.comments', {
                  count: numbers.format(view.replies),
                })}
          </span>
        </span>
      ) : (
        <p className="preset-post__line">{t('presetCommunity.countsLater')}</p>
      )}

      {view && view.latest.length > 0 && (
        <ul className="preset-post__comments">
          {view.latest.map((comment) => (
            <li
              key={`${comment.author}-${comment.at}`}
              className="preset-review"
            >
              <span className="preset-review__head">
                <span className="preset-review__name">{comment.author}</span>
                <span className="preset-review__time">
                  {shareDay(comment.at, locale)}
                </span>
              </span>
              <p className="preset-review__words">{comment.text}</p>
            </li>
          ))}
        </ul>
      )}
      {view && view.replies === 0 && (
        <p className="preset-post__line">{t('presetCommunity.noComments')}</p>
      )}

      <div className="preset-post__foot">
        {!isOwn && (
          <button
            type="button"
            className={`button small subtle${isVoting ? ' is-running' : ''}`}
            aria-pressed={view?.hasVoted === true}
            disabled={isVoting}
            title={canLikeHere ? undefined : t('presetCommunity.likeElsewhere')}
            onClick={() => {
              pressLike().catch(() => undefined);
            }}
          >
            <ForumGlyph name="vote" className="preset-post__glyph" />
            {view?.hasVoted
              ? t('presetCommunity.liked')
              : t('presetCommunity.like')}
          </button>
        )}
        <button
          type="button"
          className="button small subtle"
          onClick={() => openForumTopic(post)}
        >
          <ForumGlyph name="reply" className="preset-post__glyph" />
          {isOwn ? t('presetCommunity.openPost') : t('presetCommunity.review')}
        </button>
        {!isOwn && url && (
          <button
            type="button"
            className="button small plain preset-post__report"
            onClick={() => {
              window.open(url, '_blank', 'noopener');
            }}
          >
            <MenuIcon name="flag" />
            {t('presetCommunity.report')}
          </button>
        )}
      </div>
    </section>
  );
};

export default ForumPostPanel;
