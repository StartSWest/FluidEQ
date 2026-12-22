/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { PLUS_TERMS_VERSION } from 'common/plusTerms';
import { askWeekOver, dropWeek, loadWeek } from 'renderer/dress/weekStore';
import { readWeekOutfit, writeWeekOutfit } from 'renderer/dress/weekOutfit';
import WeekOver from 'renderer/dress/WeekOver';
import PlusTrialEndedCard from 'renderer/plus/PlusTrialEndedCard';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The free week has ended, and the app asks whether to go on (Ivan,
 * 2026-12-21), beside the window dressed in it: once, never beside the
 * Scenes page's own card, never to somebody with Plus.
 */

const ACCOUNT = '11111111-2222-4333-8444-555555555555';
const ENDED = '2026-12-20T12:00:00.000Z';
const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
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
const PICTURE = {
  picture: 'data:image/jpeg;base64,YQ==',
  width: 16,
  height: 10,
};

let plusChanged: (state: ISubscriptionState) => void = () => undefined;
const bridge = {
  getPlusState: jest.fn(),
  onPlusChanged: (listener: (state: ISubscriptionState) => void) => {
    plusChanged = listener;
    return () => undefined;
  },
  getPlusTrialState: jest.fn(),
  reportPlusTrialExit: jest.fn(),
  dismissPlusTrial: jest.fn(),
  getPlus: jest.fn(),
  readWeekWindow: jest.fn(),
  weekWindowNow: jest.fn(),
  dropWeekWindow: jest.fn(),
};

const open = async ({
  plus = FREE,
  trial = trialEnded(),
  onScenes = false,
  dressed = true,
}: {
  plus?: ISubscriptionState;
  trial?: ITrialState;
  onScenes?: boolean;
  dressed?: boolean;
} = {}) => {
  bridge.getPlusState.mockResolvedValue(plus);
  bridge.getPlusTrialState.mockResolvedValue(trial);
  bridge.readWeekWindow.mockResolvedValue(dressed ? PICTURE : false);
  if (dressed) {
    writeWeekOutfit({
      account: ACCOUNT,
      endsAt: ENDED,
      worn: {
        theme: 'cathedral',
        rack: undefined,
        graph: 'store-look:cathedral',
        wave: undefined,
        meter: undefined,
        slider: 'pack:cathedral',
        knob: 'classic',
      },
    });
  }
  await act(async () => {
    await loadWeek(ACCOUNT);
    render(
      <I18nProvider>
        {onScenes && <PlusTrialEndedCard />}
        <WeekOver />
      </I18nProvider>,
    );
  });
};

const question = () =>
  screen.queryByRole('dialog', { name: 'Do you want to keep your window?' });

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  bridge.reportPlusTrialExit.mockResolvedValue(true);
  bridge.dismissPlusTrial.mockResolvedValue(undefined);
  bridge.dropWeekWindow.mockResolvedValue(undefined);
  bridge.weekWindowNow.mockResolvedValue(PICTURE);
  bridge.getPlus.mockResolvedValue('opened');
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  act(() => {
    askWeekOver(false);
    dropWeek();
  });
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
});

describe('the free week ended', () => {
  it('asks beside the window they dressed, and the line between the two moves', async () => {
    await open();
    expect(question()).toBeVisible();
    expect(screen.getByAltText('Yours')).toBeVisible();
    expect(screen.getByAltText('Now')).toBeVisible();
    expect(
      screen.getByRole('slider', { name: 'Compare the window now with yours' }),
    ).toHaveValue('42');
  });

  it('takes the keyboard as it opens, though its picture came first', async () => {
    await open();
    expect(question()).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).not.toBe(document.body);
  });

  it('says it has ended where no window was kept', async () => {
    await open({ dressed: false });
    expect(
      screen.getByRole('dialog', { name: 'Your free week has ended' }),
    ).toBeVisible();
    expect(screen.queryByAltText('Yours')).toBeNull();
  });

  it('pays on yes, says where it was pressed, and keeps the window to put back', async () => {
    await open();
    await userEvent.click(
      screen.getByRole('button', { name: 'Yes, I want my window' }),
    );
    expect(bridge.getPlus).toHaveBeenCalledWith(
      'monthly',
      'en',
      PLUS_TERMS_VERSION,
      { place: 'trial-ended-notice' },
    );
    expect(readWeekOutfit(ACCOUNT)?.isWanted).toBe(true);
    act(() => plusChanged({ ...FREE, subscribed: true }));
    expect(screen.getByRole('dialog', { name: 'Plus is on' })).toBeVisible();
  });

  it('asks why on no, and is put away for good after it', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'No, thanks' }));
    expect(bridge.dismissPlusTrial).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'The price' }));
    expect(bridge.reportPlusTrialExit).toHaveBeenCalledWith('price');
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(bridge.dismissPlusTrial).toHaveBeenCalledWith('ended');
    expect(screen.queryByRole('dialog')).toBeNull();
    // The window is still theirs to come back for.
    expect(readWeekOutfit(ACCOUNT)).toBeDefined();
  });

  it('is not back by itself once answered, and is when asked for', async () => {
    await open({ trial: trialEnded(true) });
    expect(question()).toBeNull();
    await act(async () => askWeekOver(true));
    expect(question()).toBeVisible();
  });

  it('stands down for the card on the Scenes page', async () => {
    await open({ onScenes: true });
    expect(question()).toBeNull();
  });

  it.each([
    ['has Plus', { subscribed: true }],
    ['is suspended', { suspended: true as const }],
    ['has just paid', { confirming: true as const }],
  ])('asks nothing of an account that %s', async (_said, more) => {
    await open({ plus: { ...FREE, ...more } });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
