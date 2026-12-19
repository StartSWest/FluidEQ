/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The listener's own Gaming profile coming back from Community (Ivan,
 * 2026-12-08): "if that preset is mine why needs to add to yours", and
 * "after deleted it from the forums still showing there". A post that is one
 * of Yours is that profile — never a trial, never a second copy, never a
 * second row in the picker — and a post deleted from the forum leaves the
 * Lab at once.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DSP_DEFAULTS } from '../../../common/dsp/chain';
import {
  type IYoursGamingProfile,
  yoursGamingProfileId,
} from '../../../common/gaming';
import { translate } from '../../../common/i18n';
import type { IGamingProfileEntry } from '../../../renderer/games/gamingCatalog';
import GamingPeopleActions from '../../../renderer/games/people/GamingCardActions';
import { forgetGamingPost } from '../../../renderer/games/people/gamingListing';
import {
  addPostedGamingProfile,
  ensureGamingPeople,
  findGamingPeople,
  gamingPeopleId,
  type IGamingPeopleProfile,
  resetGamingPeople,
  yoursOfPost,
} from '../../../renderer/games/people/gamingPeople';
import { gamingPickEntries } from '../../../renderer/games/people/gamingPickGroups';
import {
  markGamingProfile,
  addGamingProfile,
} from '../../../renderer/utils/gamingShareApi';
import { readGamingProfiles } from '../../../renderer/utils/gamingApi';
import { tryOnGame } from '../../../renderer/games/people/gamingTrial';

const t = (
  key: Parameters<typeof translate>[1],
  vars?: Record<string, string | number>,
) => translate('en', key, vars);

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t }),
}));
jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  useFluidEqContext: () => ({ setGlobalError: jest.fn() }),
}));
jest.mock('../../../renderer/dsp/store', () => ({
  useDspSettings: () => ({}),
}));
jest.mock('../../../renderer/games/useGamingData', () => ({
  sayGamingProfilesChanged: jest.fn(),
}));
jest.mock('../../../renderer/utils/gamingShareApi', () => ({
  addGamingProfile: jest.fn(() => Promise.resolve()),
  markGamingProfile: jest.fn(() => Promise.resolve(true)),
  gamingProfileCode: jest.fn(),
}));
jest.mock('../../../renderer/utils/gamingApi', () => ({
  readGamingProfiles: jest.fn(),
}));
jest.mock('../../../renderer/games/people/gamingTrial', () => ({
  tryOnGame: jest.fn(() => Promise.resolve()),
  useGamingTrial: () => undefined,
}));

const shared = (post: number, author: string): IGamingPeopleProfile => ({
  id: gamingPeopleId(post),
  post,
  url: '',
  title: `Post ${post}`,
  author,
  at: '2026-12-08T10:00:00Z',
  votes: 0,
  replies: 0,
  latest: [],
  featured: false,
  code: `code-${post}`,
  profile: {
    name: `Post ${post}`,
    dsp: DSP_DEFAULTS,
    madeFor: ['Heroes of the Storm'],
  },
});

const mine = shared(9001, 'StartSWest');
const theirs = shared(9002, 'someone');

const postedFrom: IYoursGamingProfile = {
  id: 'p-posted',
  name: 'Heroes of the Storm (copy)',
  from: 'Heroes of the Storm',
  savedAt: 0,
  forumPost: { post: 9001, own: true },
};

describe('a Community post that is one of Yours', () => {
  it('is the profile it went out from, or the one added from it', () => {
    const added: IYoursGamingProfile = {
      ...postedFrom,
      id: 'p-added',
      forumPost: undefined,
      people: { post: 9002, author: 'someone' },
    };
    expect(yoursOfPost([postedFrom, added], 9001)).toBe(postedFrom);
    expect(yoursOfPost([postedFrom, added], 9002)).toBe(added);
    // Control: another post is nobody's in Yours.
    expect(yoursOfPost([postedFrom, added], 9003)).toBeUndefined();
    // A profile kept for a game alone is not in Yours.
    expect(
      yoursOfPost([{ ...postedFrom, listed: false }], 9001),
    ).toBeUndefined();
  });

  it('is listed in a game’s picker under Yours only', () => {
    const yoursEntry: IGamingProfileEntry = {
      id: yoursGamingProfileId(postedFrom.id),
      name: postedFrom.name,
      kind: 'yours',
      group: 'yours',
      hint: 'Heroes of the Storm',
    };
    const pick = (isYoursPost?: (post: number) => boolean) =>
      gamingPickEntries({
        gameName: 'Heroes of the Storm',
        entries: [yoursEntry],
        people: [mine, theirs],
        now: Date.parse('2026-12-08T12:00:00Z'),
        byline: (one) => one.author,
        isYoursPost,
      })
        .filter((entry) => entry.group === 'community')
        .map((entry) => entry.id);
    expect(
      pick((post) => yoursOfPost([postedFrom], post) !== undefined),
    ).toEqual([theirs.id]);
    // Control: told nothing, both posts are listed as somebody's.
    expect(pick()).toEqual([mine.id, theirs.id]);
  });

  it('offers no Add and no trial on its card, and Use takes the profile itself', async () => {
    const onUse = jest.fn();
    const onUseShared = jest.fn();
    const target = {
      game: {
        id: 'g1',
        name: 'Heroes of the Storm',
        path: '',
        source: 'steam' as const,
        presetId: '',
      },
      isLoaded: true,
    };
    const { unmount } = render(
      <GamingPeopleActions
        shared={mine}
        yours={[postedFrom]}
        tryTarget={target}
        onUseShared={onUseShared}
        onUse={onUse}
      />,
    );
    expect(
      screen.getByRole('button', { name: t('gaming.details.inYours') }),
    ).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /^Try on/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: t('gaming.profiles.use') }),
    );
    expect(onUse).toHaveBeenCalledWith(yoursGamingProfileId(postedFrom.id));
    expect(onUseShared).not.toHaveBeenCalled();
    unmount();

    // Control: somebody else's post keeps Add, Try and Use as a shared one.
    render(
      <GamingPeopleActions
        shared={theirs}
        yours={[postedFrom]}
        tryTarget={target}
        onUseShared={onUseShared}
        onUse={onUse}
      />,
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: t('gaming.details.add') }),
      );
    });
    expect(addGamingProfile).toHaveBeenCalledWith(theirs.code, {
      post: theirs.post,
      author: theirs.author,
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: t('gaming.details.tryOn', { game: 'Heroes of the Storm' }),
        }),
      );
    });
    expect(tryOnGame).toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: t('gaming.profiles.use') }),
    );
    expect(onUseShared).toHaveBeenCalledWith(theirs);
  });
});

describe('a Gaming post deleted from the forum', () => {
  beforeEach(() => {
    resetGamingPeople();
    jest.mocked(markGamingProfile).mockClear();
  });

  it('leaves Community at once and is forgotten by the profile it went out as', async () => {
    // A ready feed, as the window holds it after its first fetch.
    window.electron = {
      ipcRenderer: {
        forumGamingFeed: () => Promise.resolve({ ok: true, presets: [] }),
      },
    } as unknown as typeof window.electron;
    await ensureGamingPeople();
    addPostedGamingProfile(mine);
    addPostedGamingProfile(theirs);
    const other: IYoursGamingProfile = {
      ...postedFrom,
      id: 'p-other',
      forumPost: { post: 9002, own: true },
    };
    jest.mocked(readGamingProfiles).mockResolvedValue([postedFrom, other]);

    await forgetGamingPost(9001);

    expect(findGamingPeople(mine.id)).toBeUndefined();
    // Control: the other post stays, and so does its profile's word on it.
    expect(findGamingPeople(theirs.id)).toBe(theirs);
    expect(markGamingProfile).toHaveBeenCalledTimes(1);
    expect(markGamingProfile).toHaveBeenCalledWith(postedFrom.id, {
      forumPost: null,
    });
  });
});
