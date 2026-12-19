/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { IGameProfile } from '../../common/games';
import type { IYoursGamingProfile } from '../../common/gaming';
import type { Translate } from '../../common/i18n';
import DspBarIcon from '../dsp/DspBarIcon';
import PeopleLikes from '../eq/people/PeopleLikes';
import { useTranslation } from '../utils/I18nContext';
import RichPick from '../widgets/RichPick';
import GameIcon from './GameIcon';
import {
  GAMING_GROUP_LABEL_KEYS,
  GAMING_KIND_LABEL_KEYS,
  gamingProfileEntries,
  gamingProfileEntry,
} from './gamingCatalog';
import { gamingStageLabelKey, TGamingStage } from './gamingStages';
import { type IGamingPeopleProfile, yoursOfPost } from './people/gamingPeople';
import {
  gamingPickEntries,
  type IGamingPickEntry,
} from './people/gamingPickGroups';

/*
 * The parts of a game's page in the Gaming Lab that only show what they are
 * given — its header, its profile picker, the line saying what was tuned —
 * so the page (`GamingGamePanel`) and its Help drawing
 * (`help/live/gamingFigures`) draw the same ones.
 */

const GamepadGlyph = () => (
  <svg
    className="rich-pick__glyph"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M8 7.5h8a5 5 0 0 1 5 5v1a3.6 3.6 0 0 1-6.3 2.4l-.7-.8h-4l-.7.8A3.6 3.6 0 0 1 3 13.5v-1a5 5 0 0 1 5-5z" />
    <path d="M7.4 11.4v2.4M6.2 12.6h2.4" />
  </svg>
);

interface IGamingProfilePickProps {
  profileId: string;
  yours: readonly IYoursGamingProfile[];
  onPick: (id: string) => void;
  disabled: boolean;
  /**
   * The game's copy has been tuned away from the profile. Absent where no
   * copy is drawn: Help's figure and the tour show a profile as it comes.
   */
  isModified?: boolean;
  /** The copy made again from the profile, as Reset in its menu does. */
  onRevert?: () => void;
  /**
   * The game the picker is for and the shared profiles it offers, where the
   * picker is a real game's (`GamingGamePanel`): its groups then run For this
   * game, Yours, Community, Featured, FluidEQ (`gamingPickGroups.ts`). Help's
   * figure and the tour leave them out and show the Lab's own list.
   */
  community?: {
    gameName: string;
    people: readonly IGamingPeopleProfile[];
    /** A shared profile being tried on this game, named in the trigger. */
    trying?: IGamingPeopleProfile;
    /** The picker opened: Community is fetched the first time. */
    onOpen: () => void;
  };
}

const groupLabelOf = (group: string, t: Translate): string => {
  if (group === 'forGame') {
    return t('gaming.pick.forGame');
  }
  if (group === 'community' || group === 'featured') {
    return t(
      group === 'community' ? 'gaming.pick.community' : 'gaming.pick.featured',
    );
  }
  return group === 'yours'
    ? t('gaming.profile.kind.yours')
    : t(GAMING_GROUP_LABEL_KEYS[group as keyof typeof GAMING_GROUP_LABEL_KEYS]);
};

/**
 * Which Gaming profile a game's copy starts from: the listener's own, then
 * the ready-made ones by kind and by title, the kind worn as a chip. A
 * profile the list no longer has (one of Yours deleted) is still named, at
 * the top, rather than shown as nothing.
 */
export const GamingProfilePick = ({
  profileId,
  yours,
  onPick,
  disabled,
  isModified = false,
  onRevert,
  community,
}: IGamingProfilePickProps) => {
  const { t } = useTranslation();
  const profile = gamingProfileEntry(profileId, yours, t);
  const entries = gamingProfileEntries(yours, t);
  const listed = entries.some((entry) => entry.id === profileId);
  const kindKey = GAMING_KIND_LABEL_KEYS[profile.kind];
  const picks: IGamingPickEntry[] = community
    ? gamingPickEntries({
        gameName: community.gameName,
        entries,
        people: community.people,
        now: Date.now(),
        byline: (one) => t('gaming.people.by', { author: one.author }),
        isYoursPost: (post) => yoursOfPost(yours, post) !== undefined,
      })
    : entries;
  const trying = community?.trying;
  let placeholder = profile.name;
  if (trying) {
    placeholder = trying.profile.name;
  } else if (isModified) {
    placeholder = t('dsp.chainModified', { name: profile.name });
  }
  let chip: string | undefined = kindKey ? t(kindKey) : undefined;
  if (trying) {
    chip = t('gaming.trying.chip');
  }
  return (
    <div className="gaming-panel__profile">
      <span className="gaming-cap">{t('gaming.profile.label')}</span>
      <RichPick
        className="gaming-panel__pick"
        menuClassName="gaming-profile-menu"
        entries={[...(listed ? [] : [profile]), ...picks].map((entry) => ({
          id: entry.id,
          name: entry.name,
          hint: entry.hint,
          group: entry.group,
          icon: <GamepadGlyph />,
          ...('votes' in entry && entry.votes !== undefined
            ? {
                trailing: <PeopleLikes count={entry.votes} />,
              }
            : {}),
        }))}
        groupLabel={(group) => groupLabelOf(group, t)}
        // A copy tuned away from its profile is no longer that profile as it
        // is: named as the DSP page names a changed rack, "Pop (modified)"
        // (Ivan, 2026-12-02, "One Curve filter"). A trial is no profile of
        // the game's yet: nothing in the list is lit for it.
        activeId={isModified || trying ? (trying?.id ?? '') : profileId}
        onPick={onPick}
        onOpen={community?.onOpen}
        placeholder={placeholder}
        placeholderIcon={<GamepadGlyph />}
        triggerAriaLabel={t('gaming.profile.label')}
        triggerTitle={t('gaming.profile.pickHint')}
        triggerExtra={
          chip ? (
            <span className={`gaming-kind${trying ? ' is-trying' : ''}`}>
              {chip}
            </span>
          ) : undefined
        }
        disabled={disabled}
      />
      {/* Right after the name, its place kept while nothing is changed so
          the row does not shift the moment a dial moves. */}
      {isModified ? (
        <button
          type="button"
          className="dsp-eq-step dsp-chain-restore"
          aria-label={t('wavePreset.resetHint', { name: profile.name })}
          title={t('wavePreset.resetHint', { name: profile.name })}
          disabled={disabled || !onRevert}
          onClick={onRevert}
        >
          <DspBarIcon name="revert" />
        </button>
      ) : (
        <span className="dsp-eq-step dsp-chain-restore is-idle" aria-hidden />
      )}
    </div>
  );
};

interface IGamingGameHeadProps {
  game: IGameProfile;
  /** Where its sound plays: the launcher and the output, in words. */
  where: string;
  isPlaying: boolean;
  pick: ReactNode;
  actions: ReactNode;
}

/** A game's name and where it plays, its profile, and what can be done. */
export const GamingGameHead = ({
  game,
  where,
  isPlaying,
  pick,
  actions,
}: IGamingGameHeadProps) => {
  const { t } = useTranslation();
  return (
    <header className="gaming-panel__head">
      <div className="gaming-panel__game">
        <span className="gaming-panel__icon">
          <GameIcon program={game} />
        </span>
        <div className="gaming-panel__names">
          <h2 className="gaming-panel__name">
            {game.name}
            {isPlaying && (
              <span className="gaming-game__playing">
                <span className="gaming-dot" aria-hidden="true" />
                {t('gaming.list.playing')}
              </span>
            )}
          </h2>
          <span className="gaming-panel__where">{where}</span>
        </div>
      </div>
      {pick}
      <div className="gaming-panel__actions">{actions}</div>
    </header>
  );
};

interface IGamingGameStatusProps {
  tuned: readonly TGamingStage[];
  profileName: string;
  /** The name the listener gave this game's copy, if any. */
  copyName?: string;
  /** The profile the copy started from was deleted (one of Yours). */
  isGone?: boolean;
}

/**
 * What this game's copy is, and every part of it tuned away from its
 * profile, named in the reader's language and joined as that language joins
 * a list.
 */
export const GamingGameStatus = ({
  tuned,
  profileName,
  copyName,
  isGone = false,
}: IGamingGameStatusProps) => {
  const { t, locale } = useTranslation();
  const parts = new Intl.ListFormat(locale, {
    style: 'long',
    type: 'conjunction',
  }).format(tuned.map((part) => t(gamingStageLabelKey(part))));
  let status: string;
  if (isGone) {
    // Nothing to be the same as or tuned away from: "Same as the profile"
    // over a copy of a deleted one named a profile nobody can open.
    status = t('gaming.status.gone');
  } else if (tuned.length === 0) {
    // A name given to the copy is said here too: kept for the tuned line
    // alone, a rename showed nothing until something was tuned.
    status = copyName
      ? t('gaming.status.sameNamed', { copy: copyName })
      : t('gaming.status.same');
  } else if (copyName) {
    status = t('gaming.status.tunedNamed', {
      copy: copyName,
      profile: profileName,
      parts,
    });
  } else {
    status = t('gaming.status.tuned', { profile: profileName, parts });
  }
  return (
    <p className={`gaming-panel__status${tuned.length > 0 ? ' is-tuned' : ''}`}>
      <span className="gaming-panel__status-dot" aria-hidden="true" />
      {status}
    </p>
  );
};
