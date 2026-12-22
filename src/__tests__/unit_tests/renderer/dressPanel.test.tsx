/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import DressPanel from 'renderer/dress/DressPanel';
import { closeDress, dressView, openDress } from 'renderer/dress/dressView';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The panel of "Dress your FluidEQ": what stands on its shelves, and the free
 * week starting from one look, which goes on the moment it is the account's.
 */

const DAY = 86_400_000;
const mockWear = jest.fn();
const mock: { listing: ILookListing[]; plusMember: boolean; state: string } = {
  listing: [],
  plusMember: false,
  state: 'ready',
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
  usePlusTrial: () => ({ signedIn: true, offerable: true, days: 7 }),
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
  useAccount: () => ({ status: 'signed-in' }),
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

const panel = () => (
  <I18nProvider>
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
  Object.assign(mock, { plusMember: false, state: 'ready', listing: [] });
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
