/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, type ReactNode } from 'react';
import {
  COMMUNITY_SORTS,
  type TCommunitySort,
} from '../../../common/presetShare/presetCommunity';
import type { TranslationKey } from '../../../common/i18n/en';
import { useTranslation } from '../../utils/I18nContext';
import type { IPeopleList } from './peoplePresets';
import type { TPeopleGroup } from './usePeopleTab';

const GROUP_LABEL: Record<TPeopleGroup, TranslationKey> = {
  featured: 'presetCommunity.featured',
  community: 'presetCommunity.community',
};

const SORT_LABEL: Record<TCommunitySort, TranslationKey> = {
  top: 'presetCommunity.sort.top',
  new: 'presetCommunity.sort.new',
  week: 'presetCommunity.sort.week',
};

/** Community's size in the rail: 1,214 written short, 1.2K, as it grows. */
const useCount = () => {
  const { locale } = useTranslation();
  return (count: number) =>
    new Intl.NumberFormat(locale, {
      notation: count >= 1000 ? 'compact' : 'standard',
      maximumFractionDigits: 1,
    }).format(count);
};

interface IPeopleRailGroupsProps {
  groups: readonly TPeopleGroup[];
  active: TPeopleGroup | undefined;
  listOf: (group: TPeopleGroup) => IPeopleList;
  onPick: (group: TPeopleGroup) => void;
}

/**
 * "From people" under the tab's own groups: Featured and Community, as the
 * groups above them are drawn, set apart by the heading they share. A
 * group's count shows once its list has come; a dot marks Featured, the
 * picks, as the mockup Ivan chose draws it.
 */
export const PeopleRailGroups = ({
  groups,
  active,
  listOf,
  onPick,
}: IPeopleRailGroupsProps) => {
  const { t } = useTranslation();
  const headingId = useId();
  const count = useCount();
  if (groups.length === 0) {
    return null;
  }
  return (
    <div className="people-rail" role="group" aria-labelledby={headingId}>
      <span id={headingId} className="people-rail__heading">
        {t('presetCommunity.fromPeople')}
      </span>
      {groups.map((group) => {
        const list = listOf(group);
        return (
          <button
            key={group}
            type="button"
            className="eq-preset-tab__group"
            aria-pressed={group === active}
            onClick={() => onPick(group)}
          >
            <span className="people-rail__name">
              {group === 'featured' && (
                <span className="people-rail__dot" aria-hidden="true" />
              )}
              {t(GROUP_LABEL[group])}
            </span>
            {list.state === 'ready' && (
              <span className="eq-preset-tab__count">{count(list.total)}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

interface ICommunitySortProps {
  sort: TCommunitySort;
  onSort: (sort: TCommunitySort) => void;
}

/** Community's three orders, all showing: Top, New, This week. */
export const CommunitySort = ({ sort, onSort }: ICommunitySortProps) => {
  const { t } = useTranslation();
  return (
    <div
      className="segmented people-sort"
      role="group"
      aria-label={t('presetCommunity.sort.label')}
    >
      {COMMUNITY_SORTS.map((one) => (
        <button
          key={one}
          type="button"
          className={`segmented__option${one === sort ? ' is-selected' : ''}`}
          aria-pressed={one === sort}
          onClick={() => onSort(one)}
        >
          {t(SORT_LABEL[one])}
        </button>
      ))}
    </div>
  );
};

/** The head's label for a people group. */
export const peopleGroupLabel = (group: TPeopleGroup): TranslationKey =>
  GROUP_LABEL[group];

interface IPeopleListBodyProps {
  group: TPeopleGroup;
  list: IPeopleList;
  sort: TCommunitySort;
  /** The tiles, once there are any. */
  children: ReactNode;
  onRetry: () => void;
  onMore: () => void;
}

/**
 * What a people group's grid holds while its list is on its way, failed, or
 * empty; and its tiles, with More under them while the server holds more.
 */
export const PeopleListBody = ({
  group,
  list,
  sort,
  children,
  onRetry,
  onMore,
}: IPeopleListBodyProps) => {
  const { t } = useTranslation();
  if (list.state === 'idle' || list.state === 'loading') {
    return (
      <p className="eq-preset-tab__empty people-list__state" role="status">
        {t('presetCommunity.loading')}
      </p>
    );
  }
  if (list.state !== 'ready') {
    return (
      <div className="people-list__state">
        <p className="eq-preset-tab__empty">{t('presetCommunity.offline')}</p>
        <button type="button" className="button small subtle" onClick={onRetry}>
          {t('presetCommunity.retry')}
        </button>
      </div>
    );
  }
  if (list.presets.length === 0) {
    return (
      <p className="eq-preset-tab__empty people-list__state">
        {group === 'community' && sort === 'week'
          ? t('presetCommunity.emptyWeek')
          : t('presetCommunity.empty')}
      </p>
    );
  }
  const hasMore = group === 'community' && list.fetched < list.total;
  return (
    <>
      {children}
      {hasMore && (
        <div className="people-list__more">
          <button
            type="button"
            className={`button small subtle${
              list.isLoadingMore ? ' is-running' : ''
            }`}
            disabled={list.isLoadingMore}
            onClick={onMore}
          >
            {t('presetCommunity.more')}
          </button>
        </div>
      )}
    </>
  );
};
