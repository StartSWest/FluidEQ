/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { INewsMail } from 'common/plusNews';
import type { ITrialState } from 'common/plusTrial';
import AccountNewsMail from 'renderer/account/AccountNewsMail';
import { PlusTrialOffer, useStartTrial } from 'renderer/plus/PlusTrialOffer';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The emails of what is new in Plus, asked beside the start of the free week
 * and in the account panel (Ivan, 2026-12-25). Nobody is written to without a
 * tick of their own: the box starts empty, a week that did not start leaves
 * no yes behind, and a yes is taken back where the account is.
 */

const bridge = {
  getPlusTrialState: jest.fn(),
  onPlusTrialChanged: () => () => undefined,
  startPlusTrial: jest.fn(),
  setPlusNewsMail: jest.fn(),
};

const stateWith = (mail?: INewsMail): ITrialState => ({
  signedIn: true,
  offerable: true,
  days: 7,
  ...(mail ? { mail } : {}),
});

/** The sheet's own two pieces, joined as `GetPlusDialog` joins them. */
function Sheet() {
  const { starting, failure, start, wantsMail, setWantsMail } = useStartTrial();
  return (
    <PlusTrialOffer
      days={7}
      starting={starting}
      failure={failure}
      wantsMail={wantsMail}
      onWantsMail={setWantsMail}
      onStart={start}
      onPlans={() => undefined}
      onReadTerms={() => undefined}
    />
  );
}

const show = async (place: 'sheet' | 'account', mail?: INewsMail) => {
  bridge.getPlusTrialState.mockResolvedValue(stateWith(mail));
  await act(async () => {
    render(
      <I18nProvider>
        {place === 'sheet' ? <Sheet /> : <AccountNewsMail />}
      </I18nProvider>,
    );
  });
};
const box = () =>
  screen.queryByRole('checkbox', { name: 'Email me what is new in Plus' });
const press = (element: HTMLElement | null) =>
  element ? userEvent.click(element) : Promise.reject(new Error('Not there'));
const startWeek = async () => {
  await userEvent.click(
    screen.getByRole('button', { name: /start my free week/i }),
  );
  await waitFor(() => expect(bridge.startPlusTrial).toHaveBeenCalledTimes(1));
};

beforeEach(() => {
  jest.clearAllMocks();
  bridge.startPlusTrial.mockResolvedValue('started');
  bridge.setPlusNewsMail.mockResolvedValue(true);
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  cleanup();
  resetPlusTrialStore();
});

describe('beside the start of the free week', () => {
  it('starts empty, and a tick is kept only once the week has started', async () => {
    await show('sheet', { enabled: true, on: false });
    expect(box()).not.toBeChecked();
    await press(box());
    expect(box()).toBeChecked();
    expect(bridge.setPlusNewsMail).not.toHaveBeenCalled();
    await startWeek();
    await waitFor(() =>
      expect(bridge.setPlusNewsMail.mock.calls).toEqual([
        [true, 'en', 'week-start'],
      ]),
    );
  });

  it('left empty, the week starts and nothing is said of emails', async () => {
    await show('sheet', { enabled: true, on: false });
    await startWeek();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /start my free week/i }),
      ).toBeEnabled(),
    );
    expect(bridge.setPlusNewsMail).not.toHaveBeenCalled();
  });

  it('a week that did not start leaves no yes behind', async () => {
    bridge.startPlusTrial.mockResolvedValue('failed');
    await show('sheet', { enabled: true, on: false });
    await press(box());
    await startWeek();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(bridge.setPlusNewsMail).not.toHaveBeenCalled();
  });

  it('is not there when no emails are offered, nor asked again of a yes', async () => {
    await show('sheet');
    expect(box()).toBeNull();
    cleanup();
    resetPlusTrialStore();
    await show('sheet', { enabled: true, on: true });
    expect(box()).toBeNull();
  });
});

describe('in the account panel', () => {
  it('shows the yes they gave, and one press takes it back', async () => {
    await show('account', { enabled: true, on: true });
    expect(box()).toBeChecked();
    await press(box());
    expect(bridge.setPlusNewsMail.mock.calls).toEqual([
      [false, 'en', 'account'],
    ]);
  });

  it('a yes can be taken back while the reminders are switched off', async () => {
    await show('account', { enabled: false, on: true });
    expect(box()).toBeEnabled();
  });

  it('is nothing at all where the server offers none', async () => {
    await show('account');
    expect(box()).toBeNull();
  });
});
