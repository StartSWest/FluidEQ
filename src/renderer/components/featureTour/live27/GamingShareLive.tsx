/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo, type ReactNode } from 'react';
import { readyGamingProfileId } from '../../../../common/gaming';
import { DSP_PRESETS } from '../../../../common/dsp/presets';
import { FOOTSTEPS_PRESET_GROUPS } from '../../../../common/dsp/footstepsPresets';
import { dspPresetName } from '../../../dsp/dspPresetCatalog';
import PeopleLikes from '../../../eq/people/PeopleLikes';
import GamingProfileCard from '../../../games/GamingProfileCard';
import GamingProfilesBar, {
  type TFilter,
} from '../../../games/GamingProfilesBar';
import { gamingProfileEntry } from '../../../games/gamingCatalog';
import { gamingProfileFacts } from '../../../games/gamingProfileFacts';
import { HELP_GAME, HelpGamingPage } from '../../../help/live/gamingFigures';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import IconButton, { IconName } from '../../../widgets/IconButton';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourBandMenu from './window/TourBandMenu';
import TourMenuAt from './window/TourMenuAt';
import TourWindow, { TOUR_COLUMN } from './window/TourWindow';

/**
 * Gaming profiles shared, walked in the Gaming Lab: the profiles' own view,
 * one that a member shared tried on the game being played and kept, and one
 * of the listener's own sent out from its Share menu.
 *
 * The page's frame and cards are its own (`GamingLabFrame`,
 * `GamingProfileCard`), with their facts read from FluidEQ's ready-made
 * profiles; the trying bar, the presses and the menu are their markup
 * (`GamingTryingBar`, `GamingPeopleActions`, `GamingShareMenu`), because
 * those read the listener's trial, rack and forum feed.
 */
const SHARE = '.gaming-share__button';
export const GAMING_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: '[data-place="games"]' },
  {
    point: 1,
    seconds: 2.4,
    focus: '.gaming-lab__views, .gaming-panel',
    spot: '.gaming-lab__view:last-child',
    press: 'left',
  },
  { point: 1, seconds: 3.2, spot: '.gaming-profiles__bar' },
  {
    point: 2,
    seconds: 3,
    focus: '[data-tour="shared-one"]',
    spot: '[data-tour="try"]',
    press: 'left',
  },
  {
    point: 2,
    seconds: 3.4,
    focus: '.gaming-trying',
    spot: '.gaming-trying__actions .button:last-child',
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.6,
    focus: '[data-tour="yours"]',
    spot: SHARE,
    press: 'left',
  },
  {
    point: 3,
    seconds: 3,
    focus: '[data-tour="yours"], .gaming-share-menu',
    spot: '[data-tour="link"]',
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.6,
    focus: '[data-tour="yours"]',
    spot: '.gaming-share__said',
  },
];
const PROFILES = 2;
const TRY = 3;
const TRYING = 4;
const MENU = 6;
const COPIED = 7;
/** The Share menu open on one of the listener's own. */
export const GAMING_STILL = MENU;

/**
 * Profiles members shared, made up for this picture: each plays one of
 * FluidEQ's ready-made kinds, so its curve, Game filter and chain are real
 * ones, under a name and a member nobody has.
 */
const SHARED = [
  { kind: 'tactical', name: 'Night raid', author: 'kestrel', votes: 214 },
  { kind: 'battleRoyale', name: 'Drop zone', author: 'mira.fps', votes: 167 },
  { kind: 'story', name: 'Quiet streets', author: 'solveig', votes: 98 },
] as const;
const COMMENTS = [23, 11, 6];
const NIGHT_RAID = SHARED[0];

const COUNTS: Record<TFilter, number> = {
  all: 46,
  yours: 1,
  featured: SHARED.length,
  community: 12,
  ...FOOTSTEPS_PRESET_GROUPS.reduce(
    (counts, group, at) => ({ ...counts, [group]: 12 - at * 2 }),
    {} as Record<(typeof FOOTSTEPS_PRESET_GROUPS)[number], number>,
  ),
};

const nothing = () => undefined;

/** The bar over the page while a shared profile is tried on a game. */
const TryingBar = () => {
  const { t } = useTranslation();
  return (
    <div className="gaming-trying">
      <span className="gaming-trying__mark">{t('gaming.trying.mark')}</span>
      <p className="gaming-trying__text">
        {t('gaming.trying.text', {
          name: NIGHT_RAID.name,
          author: NIGHT_RAID.author,
          game: HELP_GAME,
        })}
      </p>
      <span className="gaming-trying__actions">
        <button type="button" className="button small subtle">
          {t('gaming.trying.stop')}
        </button>
        <button type="button" className="button small">
          {t('gaming.trying.use', { game: HELP_GAME })}
        </button>
      </span>
    </div>
  );
};

const Press = ({
  name,
  isHeld = false,
  children,
}: {
  name?: string;
  isHeld?: boolean;
  children: ReactNode;
}) => (
  <button
    type="button"
    className="button small subtle"
    data-tour={name}
    disabled={isHeld}
  >
    {children}
  </button>
);

const SharedCard = ({ at, shot }: { at: number; shot: number }) => {
  const { t, locale } = useTranslation();
  const one = SHARED[at];
  const facts = gamingProfileFacts(readyGamingProfileId(one.kind), t);
  const isTrying = at === 0 && shot === TRYING;
  const chain = DSP_PRESETS.find(({ id }) => id === facts?.chainId);
  return (
    <GamingProfileCard
      entry={{
        id: `tour-${one.kind}`,
        name: one.name,
        hint: t('gaming.people.by', { author: one.author }),
        group: 'yours',
        kind: 'community',
      }}
      facts={facts}
      chainName={chain && dspPresetName(chain, t)}
      users={[]}
      isYours={false}
      mark={
        <span className="gaming-mark is-pick">{t('gaming.details.pick')}</span>
      }
      byline={
        <span className="gaming-profile__used gaming-profile__people">
          <PeopleLikes count={one.votes} />
          <span className="gaming-profile__replies">
            {t('presetCommunity.comments', {
              count: new Intl.NumberFormat(locale).format(COMMENTS[at] ?? 0),
            })}
          </span>
        </span>
      }
      actions={
        <>
          <Press>{t('gaming.details.add')}</Press>
          <Press name={at === 0 ? 'try' : undefined} isHeld={isTrying}>
            {t(isTrying ? 'gaming.details.tryingOn' : 'gaming.details.tryOn', {
              game: HELP_GAME,
            })}
          </Press>
          <Press>{t('gaming.profiles.use')}</Press>
        </>
      }
    />
  );
};

/** One of the listener's own, with its Share. */
const YoursCard = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  const ready = gamingProfileEntry(readyGamingProfileId('competitive'), [], t);
  const facts = gamingProfileFacts(ready.id, t);
  const chain = DSP_PRESETS.find(({ id }) => id === facts?.chainId);
  return (
    <GamingProfileCard
      entry={{
        ...ready,
        id: 'tour-yours',
        name: MINE,
        kind: 'yours',
        group: 'yours',
        hint: t('gaming.profiles.savedFrom', { game: HELP_GAME }),
      }}
      facts={facts && { ...facts, glyph: 'yours' }}
      chainName={chain && dspPresetName(chain, t)}
      users={[HELP_GAME]}
      isYours
      actions={
        <>
          <IconButton
            icon={IconName.EDIT}
            isDisabled={false}
            ariaLabel="gaming.profiles.rename"
            handleClick={nothing}
          />
          <IconButton
            icon={IconName.TRASH}
            isDisabled={false}
            className="is-danger"
            ariaLabel="gaming.profiles.delete"
            handleClick={nothing}
          />
          <span className="gaming-share">
            <button
              type="button"
              className="button small subtle gaming-share__button"
            >
              <span>{t('gamingShare.menu.label')}</span>
              <svg
                className="gaming-share__caret"
                viewBox="0 0 12 12"
                aria-hidden="true"
              >
                <path d="M3 4.5l3 3 3-3" />
              </svg>
            </button>
            {shot >= COPIED && (
              <span className="gaming-share__said is-done">
                {t('presetShare.linkCopied')}
              </span>
            )}
          </span>
          <Press>{t('gaming.profiles.use')}</Press>
        </>
      }
    />
  );
};
const MINE = 'Ranked nights';

/** The profiles' view: the listener's own, then FluidEQ's picks. */
const Profiles = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  // The shared ones alone while one is tried, so its presses are in view.
  const isFeatured = shot === TRY || shot === TRYING;
  return (
    <div className="gaming-profiles">
      <GamingProfilesBar
        filter={isFeatured ? 'featured' : 'all'}
        onFilter={nothing}
        query=""
        onQuery={nothing}
        counts={COUNTS}
        onImport={nothing}
      />
      <div className="gaming-profiles__list">
        <p className="gaming-profiles__intro">
          <MenuIcon name="info" />
          <span>{t('gaming.profiles.intro')}</span>
        </p>
        {!isFeatured && (
          <section className="gaming-profiles__section">
            <h3 className="gaming-cap">{t('gaming.profiles.yours')}</h3>
            <div className="gaming-profiles__grid">
              <div className="tour-window__cell" data-tour="yours">
                <YoursCard shot={shot} />
              </div>
            </div>
          </section>
        )}
        <section className="gaming-profiles__section">
          <h3 className="gaming-cap">{t('gaming.profiles.picks')}</h3>
          <div className="gaming-profiles__grid">
            {SHARED.map(({ kind }, at) => (
              <div
                key={kind}
                className="tour-window__cell"
                data-tour={at === 0 ? 'shared-one' : undefined}
              >
                <SharedCard at={at} shot={shot} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

/** Every way one of the listener's own goes out (`useGamingShare`). */
const ShareMenu = () => {
  const { t } = useTranslation();
  const items = useMemo(
    () =>
      (
        [
          ['show', 'upload'],
          ['forum', 'forum'],
          ['link', 'external'],
          ['export', 'download'],
        ] as const
      ).map(([name, icon]) => ({
        name,
        icon,
        label: t(`gamingShare.menu.${name}`),
        detail: t(`gamingShare.menu.${name}Detail`),
      })),
    [t],
  );
  return (
    <TourBandMenu subject={MINE} items={items} className="gaming-share-menu" />
  );
};

export default function GamingShareLive({ shot }: IWalkDrawingProps) {
  const isProfiles = shot >= PROFILES;
  return (
    <TourWindow
      place="games"
      over={
        shot === MENU && (
          <TourMenuAt target={SHARE} at="under">
            <ShareMenu />
          </TourMenuAt>
        )
      }
    >
      <div
        className="tour-window__whole"
        style={{ height: TOUR_COLUMN.height - 2 }}
      >
        <HelpGamingPage view={isProfiles ? 'profiles' : 'games'}>
          {shot === TRYING && <TryingBar />}
          {isProfiles && <Profiles shot={shot} />}
        </HelpGamingPage>
      </div>
    </TourWindow>
  );
}
