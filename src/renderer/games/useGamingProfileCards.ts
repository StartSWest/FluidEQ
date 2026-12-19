/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import { gamingProfileOf, type IGameProfile } from '../../common/games';
import {
  type IYoursGamingProfile,
  yoursGamingProfileId,
} from '../../common/gaming';
import { dspPresetCatalog } from '../dsp/dspPresetCatalog';
import { useTranslation } from '../utils/I18nContext';
import { gamingProfileEntries } from './gamingCatalog';
import {
  gamingProfileFacts,
  sharedProfileFacts,
  yoursProfileFacts,
} from './gamingProfileFacts';
import type { IGamingProfileEntry } from './gamingCatalog';
import type { IGamingProfileFacts } from './gamingProfileFacts';
import type { IGamingPeopleProfile } from './people/gamingPeople';

/** What a card is about: one of the Lab's own profiles, or somebody's. */
export type TGamingProfileSubject =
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

/** A card on the profiles page: what it shows, and the words a search reads. */
export type TGamingProfileCard = TGamingProfileSubject & {
  key: string;
  /** What the search reads: the same words the card shows. */
  words: string[];
};

/**
 * Every card the profiles page can show, worked out once a render: the
 * Lab's own (Yours and the ready-made ones) and the shared ones from the
 * Gaming presets board. The search reads the words each card shows, so it
 * finds what the reader can see — a shared one by its sharer and the games
 * it was made for as well.
 */
const useGamingProfileCards = (
  games: readonly IGameProfile[],
  yours: readonly IYoursGamingProfile[],
  people: readonly IGamingPeopleProfile[],
): { catalog: TGamingProfileCard[]; shared: TGamingProfileCard[] } => {
  const { t } = useTranslation();
  const chainNames = useMemo(
    () => new Map(dspPresetCatalog(t).map((chain) => [chain.id, chain.name])),
    [t],
  );
  const chainOf = (id: string | undefined) =>
    id === undefined ? undefined : chainNames.get(id);

  const catalog = gamingProfileEntries(yours, t).map(
    (entry): TGamingProfileCard => {
      const own = yours.find(
        (profile) => yoursGamingProfileId(profile.id) === entry.id,
      );
      const facts = own
        ? yoursProfileFacts(own.summary)
        : gamingProfileFacts(entry.id, t);
      const chainName = chainOf(facts?.chainId);
      const users = games
        .filter((game) => gamingProfileOf(game) === entry.id)
        .map((game) => game.name);
      return {
        kind: 'catalog',
        key: entry.id,
        entry,
        facts,
        chainName,
        users,
        ...(own ? { own } : {}),
        words: [
          entry.name,
          entry.hint,
          chainName ?? '',
          facts?.curve ? t(facts.curve.labelKey) : '',
          facts?.roomNote ?? '',
          ...users,
        ],
      };
    },
  );

  const shared = people.map((one): TGamingProfileCard => {
    const facts = sharedProfileFacts(one.profile, t);
    const chainName = chainOf(facts.chainId);
    return {
      kind: 'people',
      key: one.id,
      shared: one,
      facts,
      chainName,
      words: [
        one.profile.name,
        one.title,
        one.author,
        chainName ?? '',
        facts.curve ? t(facts.curve.labelKey) : '',
        facts.roomNote ?? '',
        ...one.profile.madeFor,
      ],
    };
  });

  return { catalog, shared };
};

export default useGamingProfileCards;
