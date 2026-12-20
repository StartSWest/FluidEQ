/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId } from 'react';
import { FOOTSTEPS_PRESET_GROUPS } from '../../common/dsp/footstepsPresets';
import type { Translate } from '../../common/i18n';
import OverflowArrow from '../components/OverflowArrow';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { useOverflowScroll } from '../utils/useOverflowScroll';
import { GAMING_GROUP_LABEL_KEYS } from './gamingCatalog';

export type TFilter =
  | 'all'
  | 'yours'
  | 'featured'
  | 'community'
  | (typeof FOOTSTEPS_PRESET_GROUPS)[number];

/**
 * The pills in the mockup's order: everything, the listener's own, the two
 * people groups, then FluidEQ's ready-made ones by kind and by title, the
 * people pills set apart from FluidEQ's by a rule.
 */
const FILTERS: readonly TFilter[] = [
  'all',
  'yours',
  'featured',
  'community',
  ...FOOTSTEPS_PRESET_GROUPS,
];

const filterLabel = (id: TFilter, t: Translate): string => {
  if (id === 'all') {
    return t('gaming.profiles.filter.all');
  }
  if (id === 'yours') {
    return t('gaming.profiles.filter.yours');
  }
  if (id === 'featured' || id === 'community') {
    return t(
      id === 'featured' ? 'gaming.pick.featured' : 'gaming.pick.community',
    );
  }
  return t(GAMING_GROUP_LABEL_KEYS[id]);
};

interface IGamingProfilesBarProps {
  filter: TFilter;
  onFilter: (filter: TFilter) => void;
  query: string;
  onQuery: (query: string) => void;
  counts: Readonly<Record<TFilter, number>>;
  /** Opens the door for a pasted code or a `.fluideq-gaming` file. */
  onImport: () => void;
}

/**
 * The profiles page's search, its filters on one line beside it (Ivan,
 * 2026-11-04: "filters on same line") — what does not fit scrolls behind the
 * app's round arrows rather than wrap — and Import at the line's end.
 */
const GamingProfilesBar = ({
  filter,
  onFilter,
  query,
  onQuery,
  counts,
  onImport,
}: IGamingProfilesBarProps) => {
  const { t, locale } = useTranslation();
  const searchId = useId();
  const filterScroll = useOverflowScroll();
  const count = new Intl.NumberFormat(locale);
  const searching = query.trim() !== '';

  return (
    <div className="gaming-profiles__bar">
      <label className="gaming-profiles__search" htmlFor={searchId}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
        <input
          id={searchId}
          type="search"
          placeholder={t('gaming.profiles.search')}
          aria-label={t('gaming.profiles.search')}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query !== '') {
              event.stopPropagation();
              onQuery('');
            }
          }}
        />
        {searching && (
          <button
            type="button"
            className="gaming-profiles__clear"
            aria-label={t('gaming.profiles.searchClear')}
            title={t('gaming.profiles.searchClear')}
            onClick={() => onQuery('')}
          >
            <MenuIcon name="clear" />
          </button>
        )}
      </label>
      <div className="gaming-profiles__filter-row">
        {filterScroll.canScrollBack && (
          <OverflowArrow
            direction="back"
            onPress={() => filterScroll.scrollBy(-1)}
          />
        )}
        <div
          ref={filterScroll.ref}
          onScroll={filterScroll.onScroll}
          className={`gaming-profiles__filters${
            filterScroll.canScrollBack ? ' has-back' : ''
          }${filterScroll.canScrollForward ? ' has-forward' : ''}`}
          role="group"
          aria-label={t('gaming.profiles.filterLabel')}
        >
          {FILTERS.map((id) => (
            <button
              key={id}
              type="button"
              className={`gaming-filter${filter === id ? ' is-on' : ''}${
                id === 'featured' || id === FOOTSTEPS_PRESET_GROUPS[0]
                  ? ' starts-group'
                  : ''
              }`}
              aria-pressed={filter === id}
              onClick={(event) => {
                onFilter(id);
                event.currentTarget.scrollIntoView({
                  block: 'nearest',
                  inline: 'nearest',
                });
              }}
            >
              {filterLabel(id, t)}
              <span className="gaming-filter__count">
                {count.format(counts[id])}
              </span>
            </button>
          ))}
        </div>
        {filterScroll.canScrollForward && (
          <OverflowArrow
            direction="forward"
            onPress={() => filterScroll.scrollBy(1)}
          />
        )}
      </div>
      <button
        type="button"
        className="button small subtle gaming-profiles__import"
        title={t('gamingShare.import.hint')}
        onClick={onImport}
      >
        <MenuIcon name="import" />
        <span>{t('gamingShare.import.button')}</span>
      </button>
    </div>
  );
};

export default GamingProfilesBar;
