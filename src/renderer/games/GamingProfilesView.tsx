/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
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
import { openForumTopic } from '../forum/presetTopic';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqContext } from '../utils/FluidEqContext';
import { deleteGamingProfile, renameGamingProfile } from '../utils/gamingApi';
import { useTranslation } from '../utils/I18nContext';
import IconButton, { IconName } from '../widgets/IconButton';
import { GAMING_GROUP_LABEL_KEYS } from './gamingCatalog';
import GamingProfileCard from './GamingProfileCard';
import GamingProfileGlyph from './GamingProfileGlyph';
import GamingProfilesBar, { type TFilter } from './GamingProfilesBar';
import { matchesSearch } from './gamingProfileFacts';
import GamingPeopleSection from './people/GamingPeopleSection';
import GamingPeopleActions, {
  type IGamingTryTarget,
} from './people/GamingCardActions';
import GamingImportDialog from './people/GamingImportDialog';
import GamingShareMenu from './people/GamingShareMenu';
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
 * and by title. Each card carries every press its profile has — Share on
 * one of Yours, Add and Try on a shared one — and nothing opens beside the
 * list (Ivan, 2026-12-03, of the details panel: "remove", "only put buttons
 * on the cards to share"); a search finds one by anything its card says.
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

  const nothing =
    !showsYours && !showsCommunity && !showsPicks && groupsShown.length === 0;

  // A profile of Yours is the only copy of a sound somebody tuned, so its
  // Delete asks once, in place, with the name still on the card above.
  const ownActions = (own: IYoursGamingProfile, users: readonly string[]) =>
    deleting === own.id ? (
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
    ) : (
      <>
        {/* Glyphs, so Share and Use stand on the same line as them. */}
        <IconButton
          icon={IconName.EDIT}
          isDisabled={false}
          ariaLabel="gaming.profiles.rename"
          handleClick={() => setRenaming(own)}
        />
        <IconButton
          icon={IconName.TRASH}
          isDisabled={false}
          className="is-danger"
          ariaLabel="gaming.profiles.delete"
          handleClick={() => setDeleting(own.id)}
        />
        <GamingShareMenu profile={own} usedBy={users} />
      </>
    );

  const cardOf = (card: TGamingProfileCard) => {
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
              {/* Its post in the Forum, where it is liked, commented on and
                  reported. */}
              <button
                type="button"
                className="gaming-profile__replies"
                onClick={() => openForumTopic(one.post)}
              >
                {one.replies === 1
                  ? t('presetCommunity.comments.one')
                  : t('presetCommunity.comments', {
                      count: count.format(one.replies),
                    })}
              </button>
            </span>
          }
          actions={
            <GamingPeopleActions
              shared={one}
              yours={yours}
              tryTarget={tryTarget}
              onUseShared={onUseShared}
              onUse={onUse}
            />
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
        actions={
          <>
            {own && ownActions(own, card.users)}
            {!(own && deleting === own.id) && (
              <button
                type="button"
                className="button small subtle"
                onClick={() => onUse(card.entry.id)}
              >
                {t('gaming.profiles.use')}
              </button>
            )}
          </>
        }
      />
    );
  };

  const grid = (list: TGamingProfileCard[]) => (
    <div className="gaming-profiles__grid">{list.map(cardOf)}</div>
  );

  return (
    <div className="gaming-profiles">
      <GamingProfilesBar
        filter={filter}
        onFilter={setFilter}
        query={query}
        onQuery={setQuery}
        counts={counts}
        onImport={() => setImporting(true)}
      />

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

      {renaming && (
        <DspPresetSaveDialog
          existing={[]}
          initialName={renaming.name}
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
          onAdded={() => {
            setImporting(false);
            setFilter('all');
          }}
          onClose={() => setImporting(false)}
        />
      )}
    </div>
  );
};

export default GamingProfilesView;
