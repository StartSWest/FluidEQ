/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { TCommunitySort } from '../../../common/presetShare/presetCommunity';
import { CommunitySort } from '../../eq/people/PeopleRail';
import { useTranslation } from '../../utils/I18nContext';
import type { TGamingPeopleState } from './gamingPeople';

interface IGamingPeopleSectionProps {
  state: TGamingPeopleState;
  sort: TCommunitySort;
  onSort: (sort: TCommunitySort) => void;
  isEmpty: boolean;
  /** A search is narrowing it: empty says so, not that nobody shared. */
  isSearching: boolean;
  onRetry: () => void;
  /** The cards, once there are any. */
  children: ReactNode;
}

/**
 * "From people · Community" on the profiles page: what members shared on the
 * forum's Gaming presets board, in Community's three orders (Top, New, This
 * week — the presets' own segment), and what it holds while the file is on
 * its way, could not be read, or has nothing in it.
 */
const GamingPeopleSection = ({
  state,
  sort,
  onSort,
  isEmpty,
  isSearching,
  onRetry,
  children,
}: IGamingPeopleSectionProps) => {
  const { t } = useTranslation();
  let body: ReactNode = children;
  if (isEmpty && (state === 'idle' || state === 'loading')) {
    body = (
      <p className="gaming-profiles__state" role="status">
        {t('presetCommunity.loading')}
      </p>
    );
  } else if (isEmpty && state === 'offline') {
    body = (
      <div className="gaming-profiles__state">
        <p>{t('gaming.people.offline')}</p>
        <button type="button" className="button small subtle" onClick={onRetry}>
          {t('presetCommunity.retry')}
        </button>
      </div>
    );
  } else if (isEmpty) {
    let empty = t('gaming.people.empty');
    if (isSearching) {
      empty = t('gaming.people.noMatch');
    } else if (sort === 'week') {
      empty = t('gaming.people.emptyWeek');
    }
    body = <p className="gaming-profiles__state">{empty}</p>;
  }
  return (
    <section className="gaming-profiles__section">
      <div className="gaming-profiles__section-head">
        <h3 className="gaming-cap">{t('gaming.profiles.community')}</h3>
        <CommunitySort sort={sort} onSort={onSort} />
      </div>
      {body}
    </section>
  );
};

export default GamingPeopleSection;
