/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import NewLookNotice from 'renderer/store/NewLookNotice';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * What is new in Plus, in the corner, for somebody whose free week ended
 * (Ivan, 2026-12-25, who picked this card): the pictures of what joined, one
 * press to see it, one to be told no more, and an unticked box for the emails.
 */

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const WEEK_ENDED = new Date(NOW - 20 * DAY).toISOString();

const mockShelf: { known: boolean; listing: ILookListing[] } = {
  known: true,
  listing: [],
};
const mockPlace = jest.fn();
const mockPlusTab = jest.fn();
// One list for good: the drawn styles are read again when it is another.
const mockNoPacks: never[] = [];
jest.mock('renderer/store/lookStoreState', () => ({
  useLookStore: () => ({
    ...mockShelf,
    packs: [],
    newer: [],
    plusMember: false,
  }),
  requestLookPage: () => undefined,
  watchLookStore: () => () => undefined,
  ownedLookPack: () => undefined,
  ownedLookPacks: () => mockNoPacks,
  refreshLookStore: () => Promise.resolve(),
  clearLookPageRequest: () => undefined,
  useRequestedLook: () => undefined,
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/utils/noticeTurn', () => ({
  useNoticeTurn: (_claim: string, wants: boolean) => wants,
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  ...jest.requireActual('renderer/plus/plusNavigation'),
  openPlusPlace: (place: string) => mockPlace(place),
}));
jest.mock('renderer/plus/plusTabRequest', () => ({
  requestPlusTab: () => mockPlusTab(),
}));

const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const NEWS: ITrialState = {
  signedIn: true,
  offerable: false,
  days: 7,
  spent: 'ended',
  news: { since: WEEK_ENDED },
  mail: { enabled: true, on: false },
};
const { news: _news, ...NO_NEWS } = NEWS;

const look = (
  id: string,
  name: string,
  more: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 5,
  names: { en: name },
  previews: [],
  parts: ['colours'],
  owned: false,
  onSale: true,
  soldSince: NOW - 40 * DAY,
  plusFrom: NOW - 2 * DAY,
  ...more,
});

let trialChanged: (state: ITrialState) => void = () => undefined;
const bridge = {
  getPlusState: jest.fn(),
  getPlusTrialState: jest.fn(),
  onPlusTrialChanged: (listener: (state: ITrialState) => void) => {
    trialChanged = listener;
    return () => undefined;
  },
  dismissPlusTrial: jest.fn(),
  setPlusNewsMail: jest.fn(),
};

const open = async ({
  plus = FREE,
  trial = NEWS,
}: { plus?: ISubscriptionState; trial?: ITrialState } = {}) => {
  bridge.getPlusState.mockResolvedValue(plus);
  bridge.getPlusTrialState.mockResolvedValue(trial);
  await act(async () => {
    render(
      <I18nProvider>
        <NewLookNotice />
      </I18nProvider>,
    );
  });
};
const card = (name: string | RegExp) => screen.queryByRole('dialog', { name });

let visible: DocumentVisibilityState = 'visible';

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  visible = 'visible';
  jest
    .spyOn(document, 'visibilityState', 'get')
    .mockImplementation(() => visible);
  mockShelf.known = true;
  mockShelf.listing = [
    look('synthwave', 'Synthwave'),
    look('washi', 'Washi', { plusFrom: NOW - DAY }),
  ];
  bridge.dismissPlusTrial.mockResolvedValue(undefined);
  bridge.setPlusNewsMail.mockResolvedValue(true);
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
  jest.restoreAllMocks();
});

describe('the card of what joined Plus', () => {
  it('counts the themes, shows them, and See them opens their shelf in Plus', async () => {
    mockShelf.listing.push(look('brass-knob', 'Brass knob', { kind: 'knob' }));
    await open();
    // A theme is the news; the parts sold beside it are not counted as one.
    const shown = card('2 new themes in Plus');
    expect(shown).toHaveTextContent('They joined after your free week.');
    expect(shown?.querySelectorAll('.plus-news-notice__slice')).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'See them' }));
    expect(mockPlace).toHaveBeenCalledWith('theme');
    expect(mockPlusTab).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says looks when no theme joined, and opens the front when they are of several kinds', async () => {
    mockShelf.listing = [
      look('brass-knob', 'Brass knob', { kind: 'knob' }),
      look('ink-graph', 'Ink graph', { kind: 'graph' }),
    ];
    await open();
    expect(card('2 new looks in Plus')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See them' }));
    expect(mockPlace).toHaveBeenCalledWith('featured');
  });

  it('tells main once, as it is seen, and main’s answer does not take it away', async () => {
    await open();
    expect(bridge.dismissPlusTrial.mock.calls).toEqual([['news']]);
    act(() => trialChanged(NO_NEWS));
    expect(card('2 new themes in Plus')).toBeInTheDocument();
    expect(bridge.dismissPlusTrial).toHaveBeenCalledTimes(1);
  });

  it('is not spent on a window nobody can see yet', async () => {
    visible = 'hidden';
    await open();
    expect(card('2 new themes in Plus')).toBeInTheDocument();
    expect(bridge.dismissPlusTrial).not.toHaveBeenCalled();
    visible = 'visible';
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(bridge.dismissPlusTrial.mock.calls).toEqual([['news']]);
  });

  it('“Don’t remind me again” is kept for good and closes it', async () => {
    await open();
    await userEvent.click(
      screen.getByRole('button', { name: 'Don’t remind me again' }),
    );
    expect(bridge.dismissPlusTrial).toHaveBeenLastCalledWith('news-off');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('put away, the corner does not say the same looks again as new in the Store', async () => {
    mockShelf.listing = [
      look('synthwave', 'Synthwave', { soldSince: NOW - 3 * DAY }),
    ];
    await open();
    expect(card('1 new theme in Plus')).toHaveTextContent(
      'It joined after your free week.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    // Nor in the next run, which starts with an empty session.
    cleanup();
    window.sessionStorage.clear();
    act(() => trialChanged(NO_NEWS));
    await open({ trial: NO_NEWS });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('who gets the usual card instead', () => {
  const inStore = 'New in the Store: Synthwave';
  beforeEach(() => {
    mockShelf.listing = [
      look('synthwave', 'Synthwave', { soldSince: NOW - 3 * DAY }),
    ];
  });

  it.each([
    ['a member', { plus: { ...FREE, subscribed: true } }],
    ['somebody Plus is not sold to', { plus: { ...FREE, plans: [] } }],
    ['somebody with no news due', { trial: NO_NEWS }],
  ])('%s', async (_who, state) => {
    await open(state);
    expect(card(inStore)).toBeInTheDocument();
    expect(bridge.dismissPlusTrial).not.toHaveBeenCalled();
  });

  it('nothing joined since: no reminder with nothing new in it', async () => {
    mockShelf.listing = [
      look('synthwave', 'Synthwave', {
        soldSince: NOW - 3 * DAY,
        plusFrom: NOW - 25 * DAY,
      }),
    ];
    await open();
    expect(card(inStore)).toBeInTheDocument();
    expect(bridge.dismissPlusTrial).not.toHaveBeenCalled();
  });
});

describe('the box for the emails, on the card', () => {
  const box = () =>
    screen.getByRole('checkbox', { name: 'Email me what is new' });

  it('is never ticked for them; a tick is kept with the language and the place', async () => {
    await open();
    expect(box()).not.toBeChecked();
    expect(bridge.setPlusNewsMail).not.toHaveBeenCalled();
    bridge.setPlusNewsMail.mockImplementation(async (on: boolean) => {
      trialChanged({ ...NO_NEWS, mail: { enabled: true, on } });
      return true;
    });
    await userEvent.click(box());
    expect(bridge.setPlusNewsMail.mock.calls).toEqual([
      [true, 'en', 'reminder'],
    ]);
    await waitFor(() => expect(box()).toBeEnabled());
    expect(box()).toBeChecked();
  });

  it('not kept, it goes back to unticked and says so in its own words', async () => {
    bridge.setPlusNewsMail.mockResolvedValue(false);
    await open();
    await userEvent.click(box());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That was not saved. Try again.',
    );
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });
});
