/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { PLUS_TERMS_VERSION } from 'common/plusTerms';
import { closePlusSheet } from 'renderer/plus/plusSheet';
import PlusSheetHost from 'renderer/plus/PlusSheetHost';
import PlusTrialEndedCard from 'renderer/plus/PlusTrialEndedCard';
import PlusTrialEndedNotice from 'renderer/plus/PlusTrialEndedNotice';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The free week has ended, said on whichever tab FluidEQ opens on (Ivan,
 * 2026-12-21), with its one question: once, never beside the Scenes page's
 * own card, and never again once answered.
 */

const ENDED = '2026-12-20T12:00:00.000Z';
const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 499, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const trialEnded = (answered = false): ITrialState => ({
  signedIn: true,
  offerable: false,
  days: 7,
  ended: { endsAt: ENDED, answered },
});

let trialChanged: (state: ITrialState) => void = () => undefined;
const bridge = {
  getPlusState: jest.fn(),
  getPlusTrialState: jest.fn(),
  onPlusTrialChanged: (listener: (state: ITrialState) => void) => {
    trialChanged = listener;
    return () => undefined;
  },
  reportPlusTrialExit: jest.fn(),
  dismissPlusTrial: jest.fn(),
  getPlus: jest.fn(),
};

const open = async ({
  plus = FREE,
  trial = trialEnded(),
  onScenes = false,
}: {
  plus?: ISubscriptionState;
  trial?: ITrialState;
  onScenes?: boolean;
} = {}) => {
  bridge.getPlusState.mockResolvedValue(plus);
  bridge.getPlusTrialState.mockResolvedValue(trial);
  await act(async () => {
    render(
      <I18nProvider>
        {onScenes && <PlusTrialEndedCard />}
        <PlusTrialEndedNotice />
        <PlusSheetHost />
      </I18nProvider>,
    );
  });
};

const notice = () =>
  screen.queryByRole('dialog', { name: 'Your free week has ended' });

beforeEach(() => {
  jest.clearAllMocks();
  bridge.reportPlusTrialExit.mockResolvedValue(true);
  bridge.dismissPlusTrial.mockResolvedValue(undefined);
  bridge.getPlus.mockResolvedValue('opened');
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  act(() => closePlusSheet());
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
});

describe('the free week ended, wherever FluidEQ opens', () => {
  it('asks the one question, and thanks for as long as it is up', async () => {
    await open();
    expect(notice()).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'The price' }));
    expect(bridge.reportPlusTrialExit).toHaveBeenCalledWith('price');
    // Main says at once that it is answered: the thanks must outlive that.
    act(() => trialChanged(trialEnded(true)));
    expect(notice()).toHaveTextContent('Thank you, that helps.');
  });

  it('is not back at the next launch once answered', async () => {
    await open({ trial: trialEnded(true) });
    expect(notice()).toBeNull();
  });

  it('is put away for good by Not now', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(bridge.dismissPlusTrial).toHaveBeenCalledWith('ended');
  });

  it('stands down for the card on the Scenes page, which says the same', async () => {
    await open({ onScenes: true });
    expect(notice()).toBeNull();
    expect(
      screen.getByRole('region', { name: 'Your free week has ended' }),
    ).toBeInTheDocument();
  });

  it('says nothing to an account that has Plus, or is suspended', async () => {
    await open({ plus: { ...FREE, subscribed: true } });
    expect(notice()).toBeNull();
    cleanup();
    resetPlusTrialStore();
    resetPlusSubscriptionStore();
    await open({ plus: { ...FREE, suspended: true } });
    expect(notice()).toBeNull();
  });

  it('does not ask somebody who has just paid, while that is confirmed', async () => {
    await open({ plus: { ...FREE, confirming: true } });
    expect(notice()).toBeNull();
  });

  // Every notice leaves for a dialog: the sheet must not leave with it.
  it('opens the Get Plus sheet, which stays, and says where it was pressed', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Get Plus' }));
    expect(notice()).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Get Plus' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: /4\.99/ }));
    expect(bridge.getPlus).toHaveBeenCalledWith(
      'monthly',
      'en',
      PLUS_TERMS_VERSION,
      { place: 'trial-ended-notice' },
    );
  });
});
