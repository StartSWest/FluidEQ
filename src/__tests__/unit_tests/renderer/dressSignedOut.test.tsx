/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import { subscribeAccountPanelRequests } from 'renderer/account/accountPanel';
import DressPanel, { DressHead } from 'renderer/dress/DressPanel';
import DressPreview from 'renderer/dress/DressPreview';
import { closeDress, openDress, useDressView } from 'renderer/dress/dressView';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Somebody with no account sees what they are missing (Ivan, 2026-12-21):
 * whole dressed windows, from pictures the app ships, since the server cannot
 * be asked; a press shows one large and offers the free account.
 */

const mock: { signedIn: boolean; listing: ILookListing[] } = {
  signedIn: false,
  listing: [],
};
jest.mock('renderer/account/accountStore', () => ({
  ...jest.requireActual('renderer/account/accountStore'),
  useAccount: () => ({ status: mock.signedIn ? 'signed-in' : 'signed-out' }),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  openLookStore: jest.fn(),
  useLookStore: () => ({
    known: mock.signedIn,
    listing: mock.listing,
    packs: [],
    newer: [],
    plusMember: false,
  }),
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => ({
    signedIn: mock.signedIn,
    offerable: mock.signedIn,
    days: 7,
  }),
}));

function Window() {
  const view = useDressView();
  return (
    <>
      {view && <DressHead view={view} />}
      <DressPanel isShown />
      <DressPreview />
    </>
  );
}
const page = () => (
  <I18nProvider>
    <Window />
  </I18nProvider>
);
const asked = jest.fn();
let stop: () => void;

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mock, { signedIn: false, listing: [] });
  stop = subscribeAccountPanelRequests(asked);
});
afterEach(() => {
  stop();
  act(() => closeDress());
  cleanup();
});

describe('with no account', () => {
  it('leads with whole windows, each with a picture the app ships', async () => {
    act(() => openDress({ step: 'shelf' }));
    await act(async () => {
      render(page());
    });
    const windows = screen
      .getAllByRole('button')
      .filter((button) => button.classList.contains('dress-tile'));
    expect(windows.slice(0, 4).map(({ textContent }) => textContent)).toEqual([
      'Cathedral',
      'Synthwave',
      'Spring garden',
      'Walnut study',
    ]);
    windows.forEach((button) =>
      expect(button.querySelector('img')).toHaveAttribute('src'),
    );
  });

  it('shows the one pressed large, and offers the free account, not the week', async () => {
    act(() => openDress({ step: 'shelf' }));
    await act(async () => {
      render(page());
    });
    await userEvent.click(screen.getByRole('button', { name: 'Cathedral' }));
    expect(screen.getByRole('figure')).toHaveTextContent('This is Cathedral');
    expect(screen.queryByRole('button', { name: 'Put it on now' })).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Create your free account' }),
    );
    expect(asked).toHaveBeenCalledWith('signUp');
  });

  it('goes on with the same window once they have signed in', async () => {
    act(() =>
      openDress({ step: 'item', item: { kind: 'look', id: 'cathedral' } }),
    );
    const { rerender } = render(page());
    mock.signedIn = true;
    mock.listing = [
      {
        id: 'cathedral',
        kind: 'theme',
        version: 1,
        price: 3,
        names: { en: 'Cathedral' },
        previews: [],
        parts: [],
        owned: false,
        onSale: true,
        plusFrom: 1,
      },
    ];
    await act(async () => rerender(page()));
    expect(screen.getByRole('button', { name: 'Put it on now' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Just this one/ })).toBeVisible();
  });
});
