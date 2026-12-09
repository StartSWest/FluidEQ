/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo, useState } from 'react';
import { readyGamingProfileId } from '../../../../common/gaming';
import { dspPresetCatalog } from '../../../dsp/dspPresetCatalog';
import PeopleLikes from '../../../eq/people/PeopleLikes';
import GamingProfileCard from '../../../games/GamingProfileCard';
import { gamingProfileEntry } from '../../../games/gamingCatalog';
import { gamingProfileFacts } from '../../../games/gamingProfileFacts';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';

/**
 * Two profiles members shared, made up for this picture: each plays one
 * of FluidEQ's ready-made kinds, so its curve, Game filter and chain are
 * real ones, under a name and a member nobody has.
 */
const SHARED = [
  { kind: 'tactical', name: 'Night raid', author: 'kestrel', votes: 214 },
  { kind: 'battleRoyale', name: 'Drop zone', author: 'mira.fps', votes: 167 },
] as const;
const COMMENTS = [23, 11];
/** The game being played, which a shared profile is tried on. */
const GAME = 'DayZ';
/** How long each shared profile is tried before the next. */
const TRY_SECONDS = 3.6;

/**
 * The Gaming Lab's profiles page as 2.7 has it: a Featured profile being
 * tried on the game in front, with the bar that says so over the page, the
 * Featured profiles FluidEQ picks with their likes and comments, and one of
 * the listener's own, shown in Community, with its Share menu and what the
 * last press came to.
 *
 * The cards are the page's own (`GamingProfileCard`), with its facts read
 * from the ready-made profiles; the trying bar, the presses and the Share
 * button are their markup, class for class (`GamingTryingBar`,
 * `GamingPeopleActions`, `GamingShareMenu`), because the real ones read the
 * listener's trial, rack and forum feed. The trial walks from one profile
 * to the next, as a listener trying each would.
 */
export default function GamingShareLive() {
  const { t, locale } = useTranslation();
  const [trying, setTrying] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / TRY_SECONDS) % SHARED.length;
      setTrying((before) => (before === next ? before : next));
    },
    { fps: 4, still: 0 },
  );
  const chains = useMemo(
    () => new Map(dspPresetCatalog(t).map((chain) => [chain.id, chain.name])),
    [t],
  );
  const count = new Intl.NumberFormat(locale);
  const tried = SHARED[trying];

  const yours = gamingProfileEntry(readyGamingProfileId('competitive'), [], t);
  const yoursFacts = gamingProfileFacts(yours.id, t);

  return (
    <div className="gaming-profiles tour-live27-gaming">
      <div className="gaming-trying" role="status">
        <span className="gaming-trying__mark">{t('gaming.trying.mark')}</span>
        <p className="gaming-trying__text">
          {t('gaming.trying.text', {
            name: tried.name,
            author: tried.author,
            game: GAME,
          })}
        </p>
        <span className="gaming-trying__actions">
          <button type="button" className="button small subtle">
            {t('gaming.trying.stop')}
          </button>
          <button type="button" className="button small">
            {t('gaming.trying.use', { game: GAME })}
          </button>
        </span>
      </div>

      <div className="gaming-profiles__list tour-live27-gaming__row">
        <section className="gaming-profiles__section">
          <h3 className="gaming-cap">{t('gaming.profiles.picks')}</h3>
          <div className="gaming-profiles__grid">
            {SHARED.map((one, at) => {
              const id = readyGamingProfileId(one.kind);
              const facts = gamingProfileFacts(id, t);
              const isTrying = at === trying;
              return (
                <GamingProfileCard
                  key={one.kind}
                  entry={{
                    id: `tour-${one.kind}`,
                    name: one.name,
                    hint: t('gaming.people.by', { author: one.author }),
                    group: 'yours',
                    kind: 'community',
                  }}
                  facts={facts}
                  chainName={
                    facts?.chainId ? chains.get(facts.chainId) : undefined
                  }
                  users={[]}
                  isYours={false}
                  mark={
                    <span className="gaming-mark is-pick">
                      {t('gaming.details.pick')}
                    </span>
                  }
                  byline={
                    <span className="gaming-profile__used gaming-profile__people">
                      <PeopleLikes count={one.votes} />
                      <span className="gaming-profile__replies">
                        {t('presetCommunity.comments', {
                          count: count.format(COMMENTS[at] ?? 0),
                        })}
                      </span>
                    </span>
                  }
                  actions={
                    <>
                      <button type="button" className="button small subtle">
                        {t('gaming.details.add')}
                      </button>
                      {/* Held while it is the one tried, as on the card. */}
                      <button
                        type="button"
                        className="button small subtle tour-live27-gaming__try"
                        disabled={isTrying}
                      >
                        {isTrying
                          ? t('gaming.details.tryingOn', { game: GAME })
                          : t('gaming.details.tryOn', { game: GAME })}
                      </button>
                    </>
                  }
                />
              );
            })}
          </div>
        </section>

        <section className="gaming-profiles__section">
          <h3 className="gaming-cap">{t('gaming.profiles.yours')}</h3>
          <div className="gaming-profiles__grid">
            <GamingProfileCard
              entry={{
                ...yours,
                id: 'tour-yours',
                name: 'Ranked nights',
                kind: 'yours',
                group: 'yours',
                hint: t('gaming.profiles.savedFrom', {
                  game: 'Counter-Strike 2',
                }),
              }}
              facts={yoursFacts && { ...yoursFacts, glyph: 'yours' }}
              chainName={
                yoursFacts?.chainId ? chains.get(yoursFacts.chainId) : undefined
              }
              users={['Counter-Strike 2']}
              isYours
              mark={
                <span className="gaming-mark is-listed">
                  {t('presetCommunity.listed')}
                </span>
              }
              actions={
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
                  <span className="gaming-share__said is-done" role="status">
                    {t('presetShare.linkCopied')}
                  </span>
                </span>
              }
            />
          </div>
        </section>
      </div>
    </div>
  );
}
