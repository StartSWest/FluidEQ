/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from '../../../common/lookStore';
import LookCard from '../../../renderer/store/LookCard';
import { LookTerms } from '../../../renderer/store/LookParts';
import NewLookNotice from '../../../renderer/store/NewLookNotice';

// Each look sold first and joining Plus on its date (Ivan, 2026-12-12, the
// same idea as FluidWallpapers' element packs): what its price says in every
// state, the New badge, and the one quiet notice a new look gets. Plus and
// credits always say which they are.

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const mockState: {
  listing: ILookListing[];
  plusMember: boolean;
} = { listing: [], plusMember: false };
const mockRequest = jest.fn();
const mockPlace = jest.fn();
const mockPlusTab = jest.fn();

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join('|')}` : key,
  }),
}));
// One list for good: the drawn styles are read again when it is another.
const mockNoPacks: never[] = [];
jest.mock('../../../renderer/store/lookStoreState', () => ({
  useLookStore: () => ({
    known: true,
    listing: mockState.listing,
    packs: [],
    newer: [],
    plusMember: mockState.plusMember,
  }),
  requestLookPage: (id: string) => mockRequest(id),
  // What the Store's other parts ask of it as they load.
  watchLookStore: () => () => undefined,
  ownedLookPack: () => undefined,
  ownedLookPacks: () => mockNoPacks,
  refreshLookStore: () => Promise.resolve(),
  clearLookPageRequest: () => undefined,
  useRequestedLook: () => undefined,
}));
jest.mock('../../../renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('../../../renderer/utils/noticeTurn', () => ({
  useNoticeTurn: (_claim: string, wants: boolean) => wants,
}));
jest.mock('../../../renderer/plus/plusNavigation', () => ({
  openPlusPlace: (place: string) => mockPlace(place),
}));
jest.mock('../../../renderer/plus/plusTabRequest', () => ({
  requestPlusTab: () => mockPlusTab(),
}));

const look = (change: Partial<ILookListing> = {}): ILookListing => ({
  id: 'copper-dusk',
  kind: 'theme',
  version: 1,
  price: 5,
  names: { en: 'Copper dusk' },
  previews: [],
  parts: ['colours'],
  owned: false,
  onSale: true,
  soldSince: NOW - 10 * DAY,
  plusFrom: NOW + 20 * DAY,
  ...change,
});

const termsOf = (one: ILookListing, plusMember: boolean) => {
  mockState.plusMember = plusMember;
  const { container, unmount } = render(<LookTerms look={one} />);
  const text = container.textContent ?? '';
  unmount();
  return text;
};

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  mockState.listing = [];
  mockState.plusMember = false;
});

describe('what a look says beside its price', () => {
  it('before its date: the credits, and the days left until it joins Plus, to members too', () => {
    const waiting = look();
    expect(termsOf(waiting, false)).toMatch(/store\.credit\.other:5/);
    expect(termsOf(waiting, false)).toMatch(
      /lookStore\.plus\.joinsIn\.other:20/,
    );
    expect(termsOf(waiting, true)).toMatch(
      /lookStore\.plus\.joinsIn\.other:20/,
    );
    expect(termsOf(waiting, true)).not.toMatch(/lookStore\.plus\.yours/);
  });

  // A day begun counts as one: on its last day it says "in 1 day", never 0.
  it('counts the days left whole, one on the last day, and the date when further than thirty days off', () => {
    expect(termsOf(look({ plusFrom: NOW + 15 * DAY - 60_000 }), false)).toMatch(
      /lookStore\.plus\.joinsIn\.other:15/,
    );
    expect(termsOf(look({ plusFrom: NOW + 3_600_000 }), false)).toMatch(
      /lookStore\.plus\.joinsIn\.one:1/,
    );
    const far = termsOf(look({ plusFrom: NOW + 40 * DAY }), false);
    expect(far).toMatch(/lookStore\.plus\.joins:/);
    expect(far).not.toMatch(/joinsIn/);
  });

  it('from its date: in a member’s Plus with no price; included in Plus to others', () => {
    const joined = look({ plusFrom: NOW - DAY });
    expect(termsOf(joined, true)).toBe('lookStore.plus.yours');
    expect(termsOf(joined, false)).toMatch(/store\.credit\.other:5/);
    expect(termsOf(joined, false)).toMatch(/lookStore\.plus\.included$/);
  });

  it('never in Plus: the credits and yours for good; bought: yours for good, alone', () => {
    expect(termsOf(look({ plusFrom: undefined }), true)).toMatch(
      /lookStore\.buy\.keep$/,
    );
    expect(termsOf(look({ owned: true, plusFrom: NOW - DAY }), true)).toBe(
      'lookStore.owned',
    );
  });

  // Fluid Admin may make any theme on sale the default: worn by somebody who
  // never bought it, it said its price, or "yours while you have Plus".
  it('the default theme: that it is, never a price to pay for what they wear', () => {
    const standing = look({ isDefault: true });
    expect(termsOf(standing, false)).toBe('lookStore.default.chip');
    expect(termsOf({ ...standing, owned: true }, false)).toBe(
      'lookStore.owned',
    );
  });
});

describe('the New badge', () => {
  it('on a look first sold within thirty days, and not on an older one or one the account has', () => {
    const badges = (one: ILookListing) => {
      const { container, unmount } = render(
        <LookCard look={one} onOpen={() => undefined} />,
      );
      const found = container.querySelectorAll('.gallery-card__new').length;
      unmount();
      return found;
    };
    expect(badges(look())).toBe(1);
    expect(badges(look({ soldSince: NOW - 40 * DAY }))).toBe(0);
    expect(badges(look({ owned: true }))).toBe(0);
  });
});

describe("a new look's one notice", () => {
  it('says its name and the days left until it joins Plus; See it opens its page on its shelf', async () => {
    mockState.listing = [look()];
    render(<NewLookNotice />);
    expect(
      screen.getByText('lookStore.notice.title:Copper dusk'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/lookStore\.plus\.soonIn\.other:20/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText('lookStore.notice.see'));
    expect(mockRequest).toHaveBeenCalledWith('copper-dusk');
    expect(mockPlace).toHaveBeenCalledWith('theme');
    expect(mockPlusTab).toHaveBeenCalled();
    expect(screen.queryByText(/lookStore\.notice\.title/)).toBeNull();
  });

  it('shows its picture', () => {
    mockState.listing = [look()];
    const { container } = render(<NewLookNotice />);
    expect(
      container.querySelectorAll('.new-look-notice__picture'),
    ).toHaveLength(1);
  });

  // Ivan, 2026-12-15: "if there will be a lot of packs perhaps like a
  // notification all in one thing".
  it('says several new looks in one notice, with their pictures; See them opens Featured', async () => {
    mockState.listing = [
      look(),
      look({ id: 'paper-linen', names: { en: 'Paper linen' } }),
    ];
    const { container } = render(<NewLookNotice />);
    expect(
      screen.getByText('lookStore.notice.manyTitle:2'),
    ).toBeInTheDocument();
    expect(screen.getByText('Copper dusk, Paper linen')).toBeInTheDocument();
    expect(
      container.querySelectorAll('.new-look-notice__picture'),
    ).toHaveLength(2);
    await userEvent.click(screen.getByText('lookStore.notice.seeAll'));
    expect(mockPlace).toHaveBeenCalledWith('featured');
    expect(mockPlusTab).toHaveBeenCalled();
  });

  it('put away, every look it spoke of is told for good, and nothing else speaks this run', async () => {
    mockState.listing = [
      look(),
      look({ id: 'paper-linen', names: { en: 'Paper linen' } }),
    ];
    const first = render(<NewLookNotice />);
    await userEvent.click(screen.getAllByText('app.dismiss')[0]);
    expect(screen.queryByText(/lookStore\.notice\./)).toBeNull();
    first.unmount();
    // Later this run: still quiet.
    const later = render(<NewLookNotice />);
    expect(screen.queryByText(/lookStore\.notice\.manyTitle/)).toBeNull();
    later.unmount();
    // The next run tells a look that came after, never the two put away.
    window.sessionStorage.clear();
    mockState.listing = [
      look(),
      look({ id: 'paper-linen', names: { en: 'Paper linen' } }),
      look({ id: 'walnut-study', names: { en: 'Walnut study' } }),
    ];
    render(<NewLookNotice />);
    expect(
      screen.getByText('lookStore.notice.title:Walnut study'),
    ).toBeInTheDocument();
  });

  it('says nothing of an old look or one the account has (the positive control is above)', () => {
    mockState.listing = [
      look({ soldSince: NOW - 40 * DAY }),
      look({ id: 'owned-one', owned: true }),
    ];
    const { container } = render(<NewLookNotice />);
    expect(container).toBeEmptyDOMElement();
  });
});
