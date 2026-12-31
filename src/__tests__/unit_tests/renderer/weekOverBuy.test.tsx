/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import WeekOver from 'renderer/dress/WeekOver';
import DressPanel from 'renderer/dress/DressPanel';
import { dropWeek, loadWeek } from 'renderer/dress/weekStore';
import { closeDressHere } from 'renderer/dress/windowNow';
import { writeWeekOutfit } from 'renderer/dress/weekOutfit';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * Keeping only one look as the free week ends: the dialog stays on the look
 * that was pressed while the listing changes under it, and the look goes on
 * once it is theirs. The listing is asked again before the purchase answers,
 * and the first look not theirs is by then another one.
 */

const ACCOUNT = '11111111-2222-4333-8444-555555555555';
const ENDED = '2026-12-20T12:00:00.000Z';
const look = (id: string, name: string, owned: boolean): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 5,
  names: { en: name },
  previews: [],
  parts: [],
  owned,
  onSale: true,
});
const mock: { listing: ILookListing[]; state: string } = {
  listing: [],
  state: 'downloading',
};
const mockWear = jest.fn();
const mockBring = jest.fn();
let mockAnswer: () => void = () => undefined;
const mockBuy = jest.fn(
  () =>
    new Promise((resolve) => {
      mockAnswer = () => resolve({ ok: true });
    }),
);
jest.mock('renderer/account/accountStore', () => ({
  ...jest.requireActual('renderer/account/accountStore'),
  useAccount: () => ({
    status: 'signed-in',
    identity: { id: '11111111-2222-4333-8444-555555555555' },
  }),
}));
jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual('renderer/plus/galleryStore'),
  useGalleryList: () => ({ list: { scenes: [] } }),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  useLookStore: () => ({
    known: true,
    listing: mock.listing,
    packs: [],
    newer: [],
    plusMember: false,
  }),
}));
jest.mock('renderer/store/lookWear', () => ({
  buyLook: (...asked: unknown[]) => mockBuy(...(asked as [])),
  useLookWear: () =>
    mock.state === 'downloading'
      ? { state: 'downloading', fetching: false, bring: mockBring }
      : { state: mock.state, wearHere: mockWear },
}));
jest.mock('renderer/plus/sceneStore', () => ({
  ...jest.requireActual('renderer/plus/sceneStore'),
  useSceneStore: () => ({
    store: { balance: 20, packs: [], owned: [] },
    loading: false,
  }),
}));

const page = () => (
  <I18nProvider>
    <WeekOver />
    <DressPanel isShown />
  </I18nProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  mock.listing = [
    look('cathedral', 'Cathedral', false),
    look('carbon', 'Carbon', false),
  ];
  mock.state = 'downloading';
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getPlusState: async () => ({
          signedIn: true,
          plans: [],
          subscribed: false,
          manageable: false,
        }),
        getPlusTrialState: async () => ({
          signedIn: true,
          offerable: false,
          days: 7,
          ended: { endsAt: ENDED, answered: false },
        }),
        dismissPlusTrial: async () => undefined,
        dropWeekWindow: async () => undefined,
        weekWindowNow: async () => false,
        readWeekWindow: async () => ({
          picture: 'data:image/jpeg;base64,YQ==',
          width: 16,
          height: 10,
        }),
      },
    },
  });
  writeWeekOutfit({
    account: ACCOUNT,
    endsAt: ENDED,
    worn: {
      theme: 'cathedral',
      rack: 'carbon',
      graph: 'aurora',
      wave: undefined,
      meter: undefined,
      slider: 'classic',
      knob: 'classic',
    },
  });
});

afterEach(() => {
  act(() => {
    closeDressHere();
    dropWeek();
  });
  cleanup();
  resetPlusTrialStore();
  resetPlusSubscriptionStore();
});

it('stays on the look that was pressed, puts it on, and says it is theirs', async () => {
  let view: ReturnType<typeof render> | undefined;
  await act(async () => {
    await loadWeek(ACCOUNT);
    view = render(page());
  });
  await userEvent.click(screen.getByRole('button', { name: /Cathedral/ }));
  const buying = () => screen.getByRole('dialog', { name: /Cathedral/ });
  expect(buying()).toBeVisible();
  const loud = buying().querySelector<HTMLButtonElement>(
    'button:not(.subtle):not([aria-label])',
  );
  expect(loud).not.toBeNull();
  await userEvent.click(loud as HTMLButtonElement);
  expect(mockBuy).toHaveBeenCalledTimes(1);

  // The listing says it is theirs before the purchase answers.
  mock.listing = [
    look('cathedral', 'Cathedral', true),
    look('carbon', 'Carbon', false),
  ];
  view?.rerender(page());
  expect(buying()).toBeVisible();
  expect(screen.queryByRole('dialog', { name: /Carbon/ })).toBeNull();

  await act(async () => mockAnswer());
  expect(screen.queryByRole('dialog', { name: /Cathedral/ })).toBeNull();
  expect(screen.getByText(/Cathedral · Yours for good/)).toBeVisible();
  expect(screen.queryByRole('button', { name: /Carbon/ })).toBeNull();
  expect(mockBring).toHaveBeenCalled();
  expect(mockWear).not.toHaveBeenCalled();

  mock.state = 'ready';
  view?.rerender(page());
  expect(mockWear).toHaveBeenCalled();
});
