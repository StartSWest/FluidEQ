/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import DressPanel, { DressHead } from 'renderer/dress/DressPanel';
import DressStage from 'renderer/dress/DressStage';
import {
  closeDress,
  dressView,
  openDress,
  useDressView,
} from 'renderer/dress/dressView';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The panel of "Dress your FluidEQ" with an account: what stands on its
 * shelves, what it says in each case of the free week, and the week starting
 * from the look on view, which goes on the moment it is the account's.
 */

const DAY = 86_400_000;
const mockWear = jest.fn();
const WEEK = { signedIn: true, offerable: true, days: 7 };
const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const mock: {
  listing: ILookListing[];
  known: boolean;
  plusMember: boolean;
  state: string;
  trial?: ITrialState;
  plus?: ISubscriptionState;
  /** The window kept from before the week, when this computer has one. */
  before?: object;
  failure?: string;
} = {
  listing: [],
  known: true,
  plusMember: false,
  state: 'ready',
  trial: WEEK,
  plus: FREE,
};
const mockStart = jest.fn();
const mockAskStore = jest.fn();
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  openLookStore: () => mockAskStore(),
  useLookStore: () => ({
    known: mock.known,
    listing: mock.listing,
    packs: [],
    newer: [],
    plusMember: mock.plusMember,
  }),
}));
jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual('renderer/plus/galleryStore'),
  useGalleryList: () => ({ list: { scenes: [] } }),
}));
jest.mock('renderer/store/lookWear', () => ({
  useLookWear: () =>
    mock.state === 'worn'
      ? { state: 'worn' }
      : { state: 'ready', wearHere: mockWear, wear: jest.fn() },
  useWearOnArrival: () => undefined,
  wearWhenHere: jest.fn(),
  buyLook: jest.fn(),
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => mock.trial,
}));
jest.mock('renderer/plus/plusSubscriptionStore', () => ({
  ...jest.requireActual('renderer/plus/plusSubscriptionStore'),
  usePlusSubscription: () => mock.plus,
}));
jest.mock('renderer/dress/beforeWeek', () => ({
  readBeforeWeek: () => mock.before,
}));
jest.mock('renderer/plus/PlusTrialOffer', () => ({
  useStartTrial: () => ({
    starting: false,
    failure: mock.failure,
    startedNow: false,
    start: mockStart,
  }),
}));
jest.mock('renderer/account/accountStore', () => ({
  ...jest.requireActual('renderer/account/accountStore'),
  useAccount: () => ({ status: 'signed-in', identity: { id: 'me' } }),
}));

const look = (id: string, more: Partial<ILookListing> = {}): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  parts: [],
  owned: false,
  onSale: true,
  plusFrom: Date.now() - DAY,
  ...more,
});
/** The week with this many hours of it left. */
const running = (hours: number): Partial<typeof mock> => {
  const endsAt = new Date(Date.now() + hours * 3_600_000).toISOString();
  return {
    trial: {
      signedIn: true,
      offerable: false,
      days: 7,
      active: { endsAt, daysLeft: 99, reminder: false },
    },
    plus: { ...FREE, subscribed: true, trial: { endsAt } },
  };
};

const Window = () => {
  const view = useDressView();
  return (
    <I18nProvider>
      {view && <DressHead view={view} />}
      <DressPanel isShown />
      <DressStage />
    </I18nProvider>
  );
};
const show = async () => {
  act(() => openDress());
  let shown: ReturnType<typeof render> | undefined;
  await act(async () => {
    shown = render(<Window />);
  });
  return shown;
};
const names = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.classList.contains('dress-tile'))
    .map((button) => button.querySelector('.dress-tile__name')?.textContent);
const panel = () => screen.getByRole('region', { name: 'Dress your FluidEQ' });
const press = (name: string | RegExp) =>
  userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  HTMLImageElement.prototype.decode = () => Promise.reject(new Error('jsdom'));
  Object.assign(mock, {
    plusMember: false,
    known: true,
    state: 'ready',
    listing: [look('cathedral')],
    trial: WEEK,
    plus: FREE,
    before: undefined,
    failure: undefined,
  });
});
afterEach(() => {
  act(() => closeDress());
  cleanup();
});

describe('the shelves', () => {
  it('show what Plus brings today, the ones that come with the app first', async () => {
    mock.listing = [
      look('zinc'),
      look('later', { plusFrom: Date.now() + DAY }),
      look('off-sale', { onSale: false }),
      look('everybodys', { isDefault: true }),
      look('cathedral'),
      look('jukebox'),
    ];
    await show();
    expect(names()).toEqual(['jukebox', 'cathedral', 'zinc']);
  });

  it('call a piece as its theme is called, and say what it is', async () => {
    mock.listing = [
      look('jukebox', { names: { en: 'Jukebox' } }),
      look('knob-jukebox', { kind: 'knob', names: { en: 'Jukebox knob' } }),
    ];
    await show();
    expect(names()).toEqual(['Jukebox', 'Jukebox']);
    expect(panel()).toHaveTextContent('JukeboxKnob');
  });

  it('open one whole, and come back', async () => {
    mock.listing = Array.from({ length: 9 }, (_, at) => look(`theme-${at}`));
    await show();
    expect(names()).toHaveLength(6);
    await press('See all: Window themes');
    expect(names()).toHaveLength(9);
    await press('See others');
    expect(names()).toHaveLength(6);
  });
});

describe('the free week on offer', () => {
  it('says how much it brings where it starts', async () => {
    await show();
    expect(panel()).toHaveTextContent('Up to 40 scenes and 40 looks in Plus');
  });

  it('says nothing of it to an account with no week', async () => {
    mock.trial = { signedIn: true, offerable: false, days: 7 };
    await show();
    expect(panel()).toHaveTextContent('Dress it with Plus');
    expect(panel()).not.toHaveTextContent('Up to 40 scenes');
  });
});

describe('before the Store has answered, or with no way to it', () => {
  it('shows what comes with the app in its place, and waits for the week', async () => {
    Object.assign(mock, { known: false, listing: [], trial: undefined });
    await show();
    expect(names()?.[0]).toBe('Jukebox');
    expect(
      screen.getByRole('button', { name: 'Looking for your free week…' }),
    ).toBeDisabled();
  });

  it('says so, and asks again when it is told to', async () => {
    mock.listing = [];
    await show();
    expect(
      screen.getByRole('heading', { name: 'No connection' }),
    ).toBeInTheDocument();
    expect(names()?.[0]).toBe('Jukebox');
    mockAskStore.mockClear();
    await press('Try again');
    expect(mockAskStore).toHaveBeenCalledTimes(1);
  });
});

describe('what it says first, and the one thing to do', () => {
  const spent = (reason: 'ended' | 'had'): ITrialState => ({
    signedIn: true,
    offerable: false,
    days: 7,
    spent: reason,
  });
  it.each<[string, Partial<typeof mock>, string, string]>([
    [
      'the week to start',
      {},
      'Your window could look like this today',
      'Start my free week',
    ],
    ['mid-week', running(80), '4 days left', 'Keep my window'],
    [
      'the last two days',
      running(30),
      'Your window goes in 2 days',
      'Keep my window',
    ],
    [
      'the week long over',
      { trial: spent('ended') },
      'Dress it with Plus',
      'Get Plus',
    ],
    [
      'Plus had, and left',
      { trial: spent('had'), plus: { ...FREE, manageable: true } },
      'Your looks are waiting for you',
      'Back to Plus',
    ],
    ['no week', { trial: spent('had') }, 'Dress it with Plus', 'Get Plus'],
  ])('%s', async (_case, more, title, button) => {
    Object.assign(mock, more);
    await show();
    expect(within(panel()).getAllByRole('heading')[0]).toHaveTextContent(title);
    expect(
      within(panel()).getByRole('button', { name: button }),
    ).toBeInTheDocument();
  });

  it('says why there is no week when it was refused one', async () => {
    mock.trial = spent('had');
    await show();
    expect(
      screen.getByText('The free week is once per person.'),
    ).toBeInTheDocument();
  });

  it('says that nothing is charged beside the button that starts it', async () => {
    await show();
    expect(
      screen.getByText('No card, and nothing is charged when it ends.'),
    ).toBeInTheDocument();
  });

  it('gives the hour of the last day, and never a count of zero', async () => {
    Object.assign(mock, running(0.02));
    await show();
    expect(within(panel()).getAllByRole('heading')[0]).toHaveTextContent(
      /^Your window goes to(day|morrow) at \d+:\d\d/,
    );
  });

  it.each([
    ['their usual window, where it was kept', {}, true],
    ['nothing, where none was', undefined, false],
  ])('promises back %s', async (_name, before, isPromised) => {
    Object.assign(mock, running(30), { before });
    await show();
    expect(screen.queryByText(/your usual one comes back/) !== null).toBe(
      isPromised,
    );
    expect(screen.queryByText(/You are in your free week/) !== null).toBe(
      !isPromised,
    );
  });
});

describe('in the week', () => {
  it('has no picture over the window: a press puts the look on it', async () => {
    Object.assign(mock, running(80), { plusMember: true });
    await show();
    expect(screen.queryByRole('figure')).toBeNull();
    await press(/^cathedral/);
    expect(mockWear).toHaveBeenCalledTimes(1);
  });

  it('shows the plans when they ask to stay, and the looks when they go back', async () => {
    Object.assign(mock, running(80), { plusMember: true });
    await show();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    await press('Keep my window');
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    await press('See others');
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });
});

describe('the look on view', () => {
  it('goes on by itself once the week it started has begun, and not before', async () => {
    const shown = await show();
    await press('Start my free week');
    expect(mockStart).toHaveBeenCalledTimes(1);
    // Not theirs yet: nothing is worn on the press alone.
    expect(mockWear).not.toHaveBeenCalled();
    Object.assign(mock, running(167), { plusMember: true });
    await act(async () => shown?.rerender(<Window />));
    expect(mockWear).toHaveBeenCalled();
    expect(screen.queryByRole('figure')).toBeNull();
  });

  it('stays off when it was theirs already and nothing was pressed', async () => {
    mock.listing = [look('cathedral', { owned: true })];
    await show();
    expect(mockWear).not.toHaveBeenCalled();
  });

  it('is forgotten when the week would not start', async () => {
    const shown = await show();
    await press('Start my free week');
    mock.failure = 'subscription.error.needsEmail';
    await act(async () => shown?.rerender(<Window />));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Confirm your email address first, then try again.',
    );
    mock.plusMember = true;
    await act(async () => shown?.rerender(<Window />));
    expect(mockWear).not.toHaveBeenCalled();
  });

  it('may be kept alone, with credits', async () => {
    await show();
    expect(
      screen.getByRole('button', { name: /Just this one/ }),
    ).toBeInTheDocument();
  });
});

it('closes from its head', async () => {
  await show();
  await press('Close');
  expect(dressView()).toBeUndefined();
});
