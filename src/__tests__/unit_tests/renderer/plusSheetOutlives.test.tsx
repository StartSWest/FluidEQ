/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import PlusGalleryHead from 'renderer/plus/PlusGalleryHead';
import { closePlusSheet } from 'renderer/plus/plusSheet';
import PlusSheetHost from 'renderer/plus/PlusSheetHost';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { subscribePlusTabRequests } from 'renderer/plus/plusTabRequest';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The moment Plus turns on, the keys that sold it go, and the sheet opened
 * from one of them stays to say so. Each key drew its own sheet until
 * 2026-12-21, so whoever had just paid, or just started the free week, saw
 * the window vanish: "Plus is on" was written and nobody had read it.
 */

const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 499, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const ENDS = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

let plusChanged: (state: ISubscriptionState) => void = () => undefined;
let trialChanged: (state: ITrialState) => void = () => undefined;

const openFromTheGallery = async (offerable: boolean) => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getPlusState: async () => FREE,
        getPlusTrialState: async () => ({
          signedIn: true,
          offerable,
          days: 7,
        }),
        onPlusChanged: (listener: typeof plusChanged) => {
          plusChanged = listener;
          return () => undefined;
        },
        onPlusTrialChanged: (listener: typeof trialChanged) => {
          trialChanged = listener;
          return () => undefined;
        },
        getPlus: async () => 'opened',
        startPlusTrial: async () => 'started',
      },
    },
  });
  await act(async () => {
    render(
      <I18nProvider>
        <PlusGalleryHead />
        <PlusSheetHost />
      </I18nProvider>,
    );
  });
  await userEvent.click(
    screen.getByRole('button', { name: /^Get Plus$|^Try Plus free/ }),
  );
};

afterEach(() => {
  act(() => closePlusSheet());
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
});

it('says Plus is on once it is paid, though the key that opened it is gone', async () => {
  await openFromTheGallery(false);
  // The control: both stand while there is something to decide.
  expect(screen.getByRole('dialog', { name: 'Get Plus' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Not now' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /4\.99/ }));
  act(() => plusChanged({ ...FREE, subscribed: true, manageable: true }));
  expect(screen.queryByRole('button', { name: 'Get Plus' })).toBeNull();
  expect(screen.getByText('Plus is on')).toBeInTheDocument();
  // Nothing is left to get, or to put off.
  expect(screen.getByRole('dialog', { name: 'Plus' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();

  // Its key shows the scenes from any tab, and closes the sheet.
  const tabAsked = jest.fn();
  const off = subscribePlusTabRequests(tabAsked);
  await userEvent.click(screen.getByRole('button', { name: 'See the scenes' }));
  off();
  expect(tabAsked).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('says the free week has started, which switches Plus on too', async () => {
  await openFromTheGallery(true);
  await userEvent.click(
    screen.getByRole('button', { name: 'Start my free week' }),
  );
  act(() => {
    trialChanged({
      signedIn: true,
      offerable: false,
      days: 7,
      active: { endsAt: ENDS, daysLeft: 7, reminder: false },
    });
    plusChanged({ ...FREE, subscribed: true, trial: { endsAt: ENDS } });
  });
  expect(screen.getByText('Your free week has started')).toBeInTheDocument();
});
