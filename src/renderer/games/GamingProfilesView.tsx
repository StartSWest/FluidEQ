/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState, type ReactNode } from 'react';
import type { ErrorDescription } from '../../common/errors';
import { FOOTSTEPS_PRESET_GROUPS } from '../../common/dsp/footstepsPresets';
import type { IGameProfile } from '../../common/games';
import {
  GAMING_PROFILE_NAME_MAX,
  IYoursGamingProfile,
} from '../../common/gaming';
import {
  sortCommunity,
  type TCommunitySort,
} from '../../common/presetShare/presetCommunity';
import DspPresetSaveDialog from '../dsp/DspPresetSaveDialog';
import PeopleLikes from '../eq/people/PeopleLikes';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqContext } from '../utils/FluidEqContext';
import { deleteGamingProfile, renameGamingProfile } from '../utils/gamingApi';
import { useTranslation } from '../utils/I18nContext';
import { GAMING_GROUP_LABEL_KEYS } from './gamingCatalog';
import GamingProfileCard from './GamingProfileCard';
import GamingProfileGlyph from './GamingProfileGlyph';
import GamingProfilesBar, { type TFilter } from './GamingProfilesBar';
import { matchesSearch } from './gamingProfileFacts';
import GamingPeopleSection from './people/GamingPeopleSection';
import GamingDetailsActions, {
  type IGamingTryTarget,
} from './people/GamingDetailsActions';
import GamingImportDialog from './people/GamingImportDialog';
import GamingProfileDetails from './people/GamingProfileDetails';
import {
  ensureGamingPeople,
  type IGamingPeopleProfile,
  useGamingPeople,
} from './people/gamingPeople';
import { isGamingProfileListed } from './people/gamingListing';
import useGamingProfileCards, {
  type TGamingProfileCard,
} from './useGamingProfileCards';
import {
  sayGamingProfilesChanged,
  useYoursGamingProfiles,
} from './useGamingData';

interface IGamingProfilesViewProps {
  games: readonly IGameProfile[];
  onUse: (profileId: string) => void;
  /** A shared profile kept for a game the listener is about to pick. */
  onUseShared: (shared: IGamingPeopleProfile) => void;
  /** The game being played, which a shared profile can be tried on. */
  tryTarget?: IGamingTryTarget;
}

/**
 * Every profile a game can start from (Ivan, 2026-11-02; the split page of
 * the mockup he approved on 2026-12-03): the listener's own, the ones people
 * shared on the forum's Gaming presets board — FluidEQ's picks first, then
 * Community in the order asked for — and the ready-made ones by kind of game
 * and by title. A card picked opens the whole profile beside the list, with
 * what can be done with it; a search finds one by anything its card says.
 */
const GamingProfilesView = ({
  games,
  onUse,
  onUseShared,
  tryTarget,
}: IGamingProfilesViewProps) => {
  const { t, locale } = useTranslation();
  const count = new Intl.NumberFormat(locale);
  const { setGlobalError } = useFluidEqContext();
  const yours = useYoursGamingProfiles();
  const people = useGamingPeople();
  const [filter, setFilter] = useState<TFilter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<TCommunitySort>('top');
  /** The card picked; the first one shown while none is. */
  const [chosen, setChosen] = useState<string>();
  /** The details opened by a press: what a narrow window covers the list with. */
  const [isOpen, setOpen] = useState(false);
  const [renaming, setRenaming] = useState<IYoursGamingProfile>();
  /** The one of Yours whose Delete was pressed and is asked about. */
  const [deleting, setDeleting] = useState<string>();
  const [importing, setImporting] = useState(false);
  const { catalog, shared } = useGamingProfileCards(
    games,
    yours,
    people.profiles,
  );

  useEffect(() => {
    ensureGamingPeople().catch(() => undefined);
  }, []);

  const fail = (error: unknown) => setGlobalError(error as ErrorDescription);
  const searching = query.trim() !== '';
  const found = (list: TGamingProfileCard[]) =>
    list.filter((card) => matchesSearch(card.words, query));
  const now = Date.now();
  const sharedFound = found(shared);
  // Ordered by their posts' 👍 and dates, as Community orders presets.
  const ordered = (isFeatured: boolean, order: TCommunitySort) =>
    sortCommunity(
      sharedFound.flatMap((card) =>
        card.kind === 'people' && card.shared.featured === isFeatured
          ? [{ votes: card.shared.votes, at: card.shared.at, card }]
          : [],
      ),
      order,
      now,
    ).map((one) => one.card);
  const picks = ordered(true, 'top');
  const community = ordered(false, sort);
  const catalogFound = found(catalog);
  const inGroup = (group: string) =>
    catalogFound.filter(
      (card) => card.kind === 'catalog' && card.entry.group === group,
    );
  const yoursFound = inGroup('yours');
  const counts: Record<TFilter, number> = {
    all: catalogFound.length + sharedFound.length,
    yours: yoursFound.length,
    featured: picks.length,
    community: community.length,
    ...Object.fromEntries(
      FOOTSTEPS_PRESET_GROUPS.map((group) => [group, inGroup(group).length]),
    ),
  } as Record<TFilter, number>;

  const shows = (group: TFilter) => filter === 'all' || filter === group;
  const groupsShown = FOOTSTEPS_PRESET_GROUPS.filter(
    (group) => shows(group) && inGroup(group).length > 0,
  );
  // The empty Yours says how to fill it, unless a search is narrowing the
  // page: then an empty section is only one the search left out.
  const showsYours = shows('yours') && (!searching || yoursFound.length > 0);
  const showsPicks = shows('featured') && picks.length > 0;
  // Community says it is loading, offline or empty where it was asked for by
  // name; on All an empty Community is left out, like any empty group.
  const showsCommunity =
    filter === 'community' || (filter === 'all' && community.length > 0);

  const shownCards = [
    ...(showsYours ? yoursFound : []),
    ...(showsPicks ? picks : []),
    ...(showsCommunity ? community : []),
    ...groupsShown.flatMap((group) => inGroup(group)),
  ];
  const nothing = shownCards.length === 0 && !showsYours && !showsCommunity;
  const selected =
    shownCards.find((card) => card.key === chosen) ?? shownCards[0];

  const pick = (key: string) => {
    setChosen(key);
    setOpen(true);
    setDeleting(undefined);
  };

  const cardOf = (card: TGamingProfileCard) => {
    const isSelected = card.key === selected?.key;
    if (card.kind === 'people') {
      const one = card.shared;
      return (
        <GamingProfileCard
          key={card.key}
          entry={{
            id: one.id,
            name: one.profile.name,
            hint: t('gaming.people.by', { author: one.author }),
            group: 'yours',
            kind: 'community',
          }}
          facts={card.facts}
          chainName={card.chainName}
          users={[]}
          isYours={false}
          mark={
            one.featured ? (
              <span className="gaming-mark is-pick">
                {t('gaming.details.pick')}
              </span>
            ) : undefined
          }
          byline={
            <span className="gaming-profile__used gaming-profile__people">
              <PeopleLikes count={one.votes} />
              <span className="gaming-profile__replies">
                {one.replies === 1
                  ? t('presetCommunity.comments.one')
                  : t('presetCommunity.comments', {
                      count: count.format(one.replies),
                    })}
              </span>
            </span>
          }
          isSelected={isSelected}
          onSelect={() => pick(card.key)}
          actions={
            <button
              type="button"
              className="button small subtle"
              onClick={() => onUseShared(one)}
            >
              {t('gaming.profiles.use')}
            </button>
          }
        />
      );
    }
    const { own } = card;
    return (
      <GamingProfileCard
        key={card.key}
        entry={card.entry}
        facts={card.facts}
        chainName={card.chainName}
        users={card.users}
        isYours={own !== undefined}
        mark={
          own && isGamingProfileListed(own) ? (
            <span className="gaming-mark is-listed">
              {t('presetCommunity.listed')}
            </span>
          ) : undefined
        }
        isSelected={isSelected}
        onSelect={() => pick(card.key)}
        actions={
          <button
            type="button"
            className="button small subtle"
            onClick={() => onUse(card.entry.id)}
          >
            {t('gaming.profiles.use')}
          </button>
        }
      />
    );
  };

  // Rename and Delete live in the details panel, so Yours is laid out as
  // every other section is.
  const grid = (list: TGamingProfileCard[]) => (
    <div className="gaming-profiles__grid">{list.map(cardOf)}</div>
  );

  // A profile of Yours is the only copy of a sound somebody tuned, so its
  // Delete asks once, in place, with the name still on the panel above.
  const own = selected?.kind === 'catalog' ? selected.own : undefined;
  let links: ReactNode;
  if (own && deleting === own.id) {
    links = (
      <>
        <span className="gaming-profile__ask" role="status">
          {t('gaming.profiles.confirmDelete')}
        </span>
        <button
          type="button"
          className="button small"
          onClick={() => {
            setDeleting(undefined);
            deleteGamingProfile(own.id)
              .then(() => sayGamingProfilesChanged())
              .catch(fail);
          }}
        >
          {t('gaming.profiles.delete')}
        </button>
        <button
          type="button"
          className="button small subtle"
          onClick={() => setDeleting(undefined)}
        >
          {t('gaming.profiles.keep')}
        </button>
      </>
    );
  } else if (own) {
    links = (
      <>
        <button
          type="button"
          className="gaming-link"
          onClick={() => setRenaming(own)}
        >
          <MenuIcon name="pencil" />
          {t('gaming.profiles.rename')}
        </button>
        <button
          type="button"
          className="gaming-link is-danger"
          onClick={() => setDeleting(own.id)}
        >
          <MenuIcon name="trash" />
          {t('gaming.profiles.delete')}
        </button>
      </>
    );
  }

  return (
    <div className={`gaming-profiles${isOpen ? ' is-open' : ''}`}>
      <GamingProfilesBar
        filter={filter}
        onFilter={setFilter}
        query={query}
        onQuery={setQuery}
        counts={counts}
        onImport={() => setImporting(true)}
      />

      <div className="gaming-profiles__split">
        <div className="gaming-profiles__list">
          <p className="gaming-profiles__intro">
            <MenuIcon name="info" />
            <span>{t('gaming.profiles.intro')}</span>
          </p>

          {showsYours && (
            <section className="gaming-profiles__section">
              <h3 className="gaming-cap">{t('gaming.profiles.yours')}</h3>
              {yoursFound.length === 0 ? (
                <div className="gaming-profiles__empty">
                  <span className="gaming-profile__glyph">
                    <GamingProfileGlyph glyph="yours" />
                  </span>
                  <p>{t('gaming.profiles.yoursEmpty')}</p>
                </div>
              ) : (
                grid(yoursFound)
              )}
            </section>
          )}

          {showsPicks && (
            <section className="gaming-profiles__section">
              <h3 className="gaming-cap">{t('gaming.profiles.picks')}</h3>
              {grid(picks)}
            </section>
          )}

          {showsCommunity && (
            <GamingPeopleSection
              state={people.state}
              sort={sort}
              onSort={setSort}
              isEmpty={community.length === 0}
              isSearching={searching}
              onRetry={() => ensureGamingPeople().catch(() => undefined)}
            >
              {grid(community)}
            </GamingPeopleSection>
          )}

          {groupsShown.map((group) => (
            <section key={group} className="gaming-profiles__section">
              <h3 className="gaming-cap">
                {t('gaming.profiles.readyGroup', {
                  group: t(GAMING_GROUP_LABEL_KEYS[group]),
                })}
              </h3>
              {grid(inGroup(group))}
            </section>
          ))}

          {nothing && (
            <div className="gaming-profiles__empty is-search">
              <p>{t('gaming.profiles.noMatch', { query: query.trim() })}</p>
              <button
                type="button"
                className="button small subtle"
                onClick={() => setQuery('')}
              >
                {t('gaming.profiles.searchClear')}
              </button>
            </div>
          )}
        </div>

        {selected && (
          <GamingProfileDetails
            key={selected.key}
            subject={selected}
            onClose={() => setOpen(false)}
            links={links}
            actions={
              <GamingDetailsActions
                subject={selected}
                yours={yours}
                tryTarget={tryTarget}
                onUse={onUse}
                onUseShared={onUseShared}
              />
            }
          />
        )}
      </div>

      {renaming && (
        <DspPresetSaveDialog
          existing={[]}
          titleKey="gaming.profiles.renameTitle"
          hintKey="gaming.profiles.renameHint"
          placeholderKey="gaming.saveDialog.placeholder"
          nameMax={GAMING_PROFILE_NAME_MAX}
          onSave={(name) => {
            const { id } = renaming;
            setRenaming(undefined);
            renameGamingProfile(id, name)
              .then(() => sayGamingProfilesChanged())
              .catch(fail);
          }}
          onClose={() => setRenaming(undefined)}
        />
      )}

      {importing && (
        <GamingImportDialog
          onAdded={(key) => {
            setImporting(false);
            setFilter('all');
            pick(key);
          }}
          onClose={() => setImporting(false)}
        />
      )}
    </div>
  );
};

export default GamingProfilesView;
