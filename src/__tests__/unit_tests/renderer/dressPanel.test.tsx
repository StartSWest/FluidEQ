/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import DressPanel, { DressHead } from 'renderer/dress/DressPanel';
import {
  closeDress,
  dressView,
  openDress,
  useDressView,
} from 'renderer/dress/dressView';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The panel of "Dress your FluidEQ": what stands on its shelves, and the free
 * week starting from one look, which goes on the moment it is the account's.
 */

const DAY = 86_400_000;
const mockWear = jest.fn();
const WEEK = { signedIn: true, offerable: true, days: 7 };
const mock: {
  listing: ILookListing[];
  plusMember: boolean;
  state: string;
  trial: ITrialState;
  plus?: ISubscriptionState;
  /** The window kept from before the week, when this computer has one. */
  before?: object;
} = {
  listing: [],
  plusMember: false,
  state: 'ready',
  trial: WEEK,
};
const mockStart = jest.fn();
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  openLookStore: jest.fn(),
  useLookStore: () => ({
    known: true,
    listing: mock.listing,
    packs: [],
    newer: [],
    plusMember: mock.plusMember,
  }),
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
    failure: undefined,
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

const Head = () => {
  const view = useDressView();
  return view ? <DressHead view={view} /> : null;
};
const panel = () => (
  <I18nProvider>
    <Head />
    <DressPanel isShown />
  </I18nProvider>
);
const show = async () => {
  let shown: ReturnType<typeof render> | undefined;
  await act(async () => {
    shown = render(panel());
  });
  return shown;
};
const names = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.classList.contains('dress-tile'))
    .map((button) => button.textContent);

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mock, {
    plusMember: false,
    state: 'ready',
    listing: [],
    trial: WEEK,
    plus: undefined,
    before: undefined,
  });
});
afterEach(() => {
  act(() => closeDress());
  cleanup();
});

describe('the shelves', () => {
  it('show what Plus brings today, the chosen themes first', async () => {
    mock.listing = [
      look('zinc'),
      look('later', { plusFrom: Date.now() + DAY }),
      look('off-sale', { onSale: false }),
      look('everybodys', { isDefault: true }),
      look('walnut-study'),
      look('cathedral'),
    ];
    act(() => openDress({ step: 'shelf' }));
    await show();
    expect(names()).toEqual(['cathedral', 'walnut-study', 'zinc']);
  });

  it('keep the other parts behind one press', async () => {
    mock.listing = [look('cathedral'), look('meter-neon', { kind: 'meter' })];
    act(() => openDress({ step: 'shelf' }));
    await show();
    expect(names()).toEqual(['cathedral']);
    await userEvent.click(screen.getByRole('button', { name: 'More parts' }));
    expect(names()).toEqual(['cathedral', 'meter-neon']);
  });
});

describe('an account whose free week is over', () => {
  const ENDED = 'Your free week has ended';

  it('is told so over the shelves and on a look, and is offered Plus', async () => {
    mock.trial = { signedIn: true, offerable: false, days: 7, spent: 'ended' };
    mock.listing = [look('cathedral')];
    act(() => openDress({ step: 'shelf' }));
    await show();
    expect(screen.getByText(ENDED)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'cathedral' }));
    expect(screen.getByRole('heading', { name: ENDED })).toBeInTheDocument();
    expect(screen.getByText('Wear it with Plus')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Put it on now' })).toBeNull();
  });

  it('says why there is no week when it was refused one', async () => {
    mock.trial = { signedIn: true, offerable: false, days: 7, spent: 'had' };
    mock.listing = [look('cathedral')];
    act(() => openDress({ step: 'shelf' }));
    await show();
    await userEvent.click(screen.getByRole('button', { name: 'cathedral' }));
    expect(
      screen.getByRole('heading', { name: 'You have already tried Plus' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(ENDED)).toBeNull();
  });

  it('control: one with no week to speak of is only offered Plus', async () => {
    mock.trial = { signedIn: true, offerable: false, days: 7 };
    mock.listing = [look('cathedral')];
    act(() => openDress({ step: 'shelf' }));
    await show();
    await userEvent.click(screen.getByRole('button', { name: 'cathedral' }));
    expect(
      screen.getByRole('heading', { name: 'Wear it with Plus' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(ENDED)).toBeNull();
  });
});

describe('the last days, left open through the end of the week', () => {
  const LAST: ITrialState = {
    signedIn: true,
    offerable: false,
    days: 7,
    active: {
      endsAt: new Date(Date.now() + DAY).toISOString(),
      daysLeft: 1,
      reminder: true,
    },
  };

  it('become the shelves, which say it has ended', async () => {
    mock.trial = LAST;
    mock.listing = [look('cathedral')];
    act(() => openDress({ step: 'ending' }));
    const shown = await show();
    // Control: while it runs, the last days are what is up.
    expect(screen.queryByText('Your free week has ended')).toBeNull();
    expect(screen.getByText('Your window goes today')).toBeInTheDocument();
    mock.trial = { signedIn: true, offerable: false, days: 7, spent: 'ended' };
    await act(async () => shown?.rerender(panel()));
    expect(screen.getByText('Your free week has ended')).toBeInTheDocument();
    expect(names()).toEqual(['cathedral']);
    expect(screen.queryByText('Your window goes today')).toBeNull();
  });
});

describe('what the last days say comes back', () => {
  it.each([
    ['their usual window, where it was kept', {}, true],
    ['nothing, where none was', undefined, false],
  ])('%s', async (_name, before, isPromised) => {
    mock.trial = {
      signedIn: true,
      offerable: false,
      days: 7,
      active: {
        endsAt: new Date(Date.now() + DAY).toISOString(),
        daysLeft: 2,
        reminder: true,
      },
    };
    mock.plus = {
      signedIn: true,
      plans: [],
      subscribed: true,
      trial: { endsAt: new Date(Date.now() + DAY).toISOString() },
      manageable: false,
    };
    mock.before = before;
    act(() => openDress({ step: 'ending' }));
    await show();
    expect(screen.queryByText(/your usual one comes back/) !== null).toBe(
      isPromised,
    );
    expect(screen.queryByText(/You are in your free week/) !== null).toBe(
      !isPromised,
    );
  });
});

describe('one look', () => {
  it('offers the free week, and goes on by itself once it is theirs', async () => {
    mock.listing = [look('cathedral')];
    act(() => openDress({ step: 'shelf' }));
    const shown = await show();
    await userEvent.click(screen.getByRole('button', { name: 'cathedral' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Put it on now' }),
    );
    expect(mockStart).toHaveBeenCalledTimes(1);
    // Not theirs yet: nothing is worn on the press alone.
    expect(mockWear).not.toHaveBeenCalled();
    mock.plusMember = true;
    const again = () => act(async () => shown?.rerender(panel()));
    await again();
    expect(mockWear).toHaveBeenCalled();
    mock.state = 'worn';
    await again();
    expect(dressView()?.step).toBe('week');
  });
});
