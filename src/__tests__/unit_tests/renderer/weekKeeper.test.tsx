/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, cleanup, render } from '@testing-library/react';
import type { ISubscriptionState } from 'common/subscription';
import type { ITrialState } from 'common/plusTrial';
import { closeDress, openDress } from 'renderer/dress/dressView';
import WeekKeeper from 'renderer/dress/WeekKeeper';
import { readWeekOutfit, writeWeekOutfit } from 'renderer/dress/weekOutfit';
import { dropWeek } from 'renderer/dress/weekStore';

/**
 * The window dressed in the free week is kept while the week runs, and put
 * back on once the answer at its end was yes and the account has Plus.
 */

const ACCOUNT = '11111111-2222-4333-8444-555555555555';
const ENDS = '2026-12-28T12:00:00.000Z';
const WORN = {
  theme: 'cathedral',
  rack: undefined,
  graph: 'store-look:cathedral',
  wave: undefined,
  meter: undefined,
  slider: 'pack:cathedral',
  knob: 'classic',
};
const mock: {
  plus: Partial<ISubscriptionState>;
  trial?: Partial<ITrialState>;
  packs: { id: string }[];
  isDressed: boolean;
} = { plus: {}, packs: [], isDressed: true };
const mockWear = jest.fn();
const mockBring = jest.fn();
jest.mock('renderer/plus/plusSubscriptionStore', () => ({
  usePlusSubscription: () => mock.plus,
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => mock.trial,
}));
jest.mock('renderer/account/accountStore', () => ({
  useAccount: () => ({
    status: 'signed-in',
    identity: { id: '11111111-2222-4333-8444-555555555555' },
  }),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  useLookStore: () => ({ packs: mock.packs, plusMember: true }),
}));
jest.mock('renderer/store/lookFetch', () => ({
  bringLook: (id: string) => mockBring(id),
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en' }),
}));
jest.mock('renderer/dress/useWornChoices', () => ({
  __esModule: true,
  default: () => WORN,
}));
jest.mock('renderer/dress/bringScene', () => ({
  __esModule: true,
  default: jest.fn(),
  sceneHint: () => undefined,
}));
jest.mock('renderer/dress/wearOutfit', () => ({
  isDressed: () => mock.isDressed,
  isSceneLook: () => false,
  packsOfOutfit: () => ['cathedral'],
  wearOutfit: (...worn: unknown[]) => mockWear(...worn),
}));

const PICTURE = {
  picture: 'data:image/jpeg;base64,YQ==',
  width: 16,
  height: 10,
};
const bridge = {
  keepWeekWindow: jest.fn(async () => true),
  readWeekWindow: jest.fn(async () => PICTURE),
  dropWeekWindow: jest.fn(async () => undefined),
};
const mount = () =>
  act(async () => {
    render(<WeekKeeper />);
  });
const leaveWindow = () =>
  act(async () => {
    window.dispatchEvent(new Event('blur'));
  });

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  document.body.innerHTML = '<div class="graph-wrapper"></div>';
  Object.assign(mock, {
    plus: { subscribed: true, trial: { endsAt: ENDS } },
    trial: { active: { endsAt: ENDS, daysLeft: 5, reminder: false } },
    packs: [],
    isDressed: true,
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});
afterEach(() => {
  act(() => {
    closeDress();
    dropWeek();
  });
  cleanup();
});

describe('while the week runs', () => {
  it('keeps the window as the focus leaves it, once for the same outfit', async () => {
    await mount();
    expect(bridge.keepWeekWindow).not.toHaveBeenCalled();
    await leaveWindow();
    expect(bridge.keepWeekWindow).toHaveBeenCalledWith(ACCOUNT);
    expect(readWeekOutfit(ACCOUNT)?.worn).toEqual(WORN);
    await leaveWindow();
    expect(bridge.keepWeekWindow).toHaveBeenCalledTimes(1);
  });

  it('keeps no picture with the panel or a dialog over the window', async () => {
    act(() => openDress({ step: 'shelf' }));
    await mount();
    await leaveWindow();
    act(() => closeDress());
    document.body.insertAdjacentHTML('beforeend', '<i aria-modal="true"></i>');
    await leaveWindow();
    expect(bridge.keepWeekWindow).not.toHaveBeenCalled();
  });

  it('keeps nothing of a window in FluidEQ’s own looks', async () => {
    mock.isDressed = false;
    await mount();
    await leaveWindow();
    expect(bridge.keepWeekWindow).not.toHaveBeenCalled();
  });
});

describe('once they have Plus', () => {
  const paid = (isWanted: boolean) => {
    mock.plus = { subscribed: true };
    mock.trial = {};
    writeWeekOutfit({
      account: ACCOUNT,
      endsAt: ENDS,
      worn: WORN,
      ...(isWanted ? { isWanted: true } : {}),
    });
  };

  it('brings the missing looks first, and only then puts the window back on', async () => {
    paid(true);
    await mount();
    expect(mockBring).toHaveBeenCalledWith('cathedral');
    expect(mockWear).not.toHaveBeenCalled();
    cleanup();
    mock.packs = [{ id: 'cathedral' }];
    await mount();
    expect(mockWear).toHaveBeenCalledWith(WORN, true);
    expect(readWeekOutfit(ACCOUNT)).toBeUndefined();
  });

  it('changes nothing they did not ask for', async () => {
    paid(false);
    await mount();
    expect(mockWear).not.toHaveBeenCalled();
    expect(readWeekOutfit(ACCOUNT)).toBeUndefined();
  });
});
