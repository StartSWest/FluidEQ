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
  known: boolean;
  plusMember: boolean;
} = { plus: {}, packs: [], isDressed: true, known: true, plusMember: true };
const mockBefore = jest.fn();
jest.mock('renderer/dress/beforeWeek', () => ({
  keepBeforeWeek: () => mockBefore('keep'),
  noteWeekWorn: () => mockBefore('note'),
  putBackBeforeWeek: () => mockBefore('back'),
  forgetBeforeWeek: () => mockBefore('forget'),
}));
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
  ...jest.requireActual('renderer/store/lookStoreState'),
  useLookStore: () => ({
    packs: mock.packs,
    plusMember: mock.plusMember,
    known: mock.known,
  }),
}));
/** The looks that would not come. */
const mockFailed = new Map<string, string>();
jest.mock('renderer/store/lookFetch', () => ({
  bringLook: (id: string) => mockBring(id),
  lookFetch: (id: string) =>
    mockFailed.has(id)
      ? { state: 'failed', reason: mockFailed.get(id) }
      : undefined,
  useFailedLooks: () => mockFailed.size,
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
  mockFailed.clear();
  jest.clearAllMocks();
  window.localStorage.clear();
  document.body.innerHTML = '<div class="graph-wrapper"></div>';
  Object.assign(mock, {
    plus: { subscribed: true, trial: { endsAt: ENDS } },
    trial: { active: { endsAt: ENDS, daysLeft: 5, reminder: false } },
    packs: [],
    isDressed: true,
    known: true,
    plusMember: true,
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

describe('the window before the week', () => {
  const done = async (state: Partial<typeof mock>) => {
    Object.assign(mock, state);
    await mount();
    return mockBefore.mock.calls.flat();
  };
  const OVER = {
    plus: { subscribed: false },
    trial: { offerable: false, spent: 'ended' as const },
  };

  it('is kept while a week may start', async () => {
    expect(
      await done({
        plus: { subscribed: false },
        trial: { offerable: true },
        plusMember: false,
      }),
    ).toEqual(['keep']);
  });

  it('stands while the week runs, which only notes what is worn', async () => {
    expect(await done({})).toEqual(['note']);
  });

  it('goes back on once the week is over and its looks are gone', async () => {
    expect(await done({ ...OVER, plusMember: false })).toEqual(['back']);
  });

  it('waits for the looks to be read, and for them to go', async () => {
    expect(await done({ ...OVER, plusMember: false, known: false })).toEqual(
      [],
    );
    expect(await done({ ...OVER, plusMember: true, known: true })).toEqual([]);
  });

  it('is forgotten once Plus is paid for', async () => {
    expect(
      await done({ plus: { subscribed: true }, trial: { offerable: false } }),
    ).toEqual(['forget']);
  });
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

  it('keeps the window for later when a look did not come this time', async () => {
    paid(true);
    // Failed earlier in the session: asked for again all the same.
    mockFailed.set('cathedral', 'failed');
    let view: ReturnType<typeof render> | undefined;
    await act(async () => {
      view = render(<WeekKeeper />);
    });
    expect(mockBring).toHaveBeenCalledTimes(1);
    await act(async () => view?.rerender(<WeekKeeper />));
    expect(mockWear).not.toHaveBeenCalled();
    expect(readWeekOutfit(ACCOUNT)?.isWanted).toBe(true);
    // Once, until something changes: online again is asked about.
    expect(mockBring).toHaveBeenCalledTimes(1);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
    });
    expect(mockBring).toHaveBeenCalledTimes(2);
  });

  it('puts back the rest when one look will never come', async () => {
    paid(true);
    let view: ReturnType<typeof render> | undefined;
    await act(async () => {
      view = render(<WeekKeeper />);
    });
    expect(mockWear).not.toHaveBeenCalled();
    mockFailed.set('cathedral', 'not-theirs');
    await act(async () => view?.rerender(<WeekKeeper />));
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
