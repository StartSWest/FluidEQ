/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import { PLUS_TERMS_VERSION } from 'common/plusTerms';
import type { ISceneStore } from 'common/sceneStore';
import GetPlusButton from 'renderer/plus/GetPlusButton';
import PackPurchase from 'renderer/plus/PackPurchase';
import { closePlusSheet } from 'renderer/plus/plusSheet';
import PlusSheetHost from 'renderer/plus/PlusSheetHost';
import { resetPlusSubscriptionStore } from 'renderer/plus/plusSubscriptionStore';
import { resetPlusTrialStore } from 'renderer/plus/plusTrialStore';
import SaleFrom from 'renderer/plus/saleFrom';
import LookCard from 'renderer/store/LookCard';
import LookPage from 'renderer/store/LookPage';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The Store's anonymous counts and where a sale starts (premium 0194), from
 * the window's side: a page opened, Buy, Get Plus; and the place that goes
 * with each of the three ways to pay or to try.
 */

const look = (over: Partial<ILookListing> = {}): ILookListing => ({
  id: 'walnut',
  kind: 'rack',
  version: 1,
  price: 3,
  names: { en: 'Walnut' },
  previews: [],
  parts: ['rack'],
  owned: false,
  onSale: true,
  ...over,
});

const FROM = { place: 'look-page', item: 'look:walnut' } as const;
const plans = [
  { id: 'monthly', interval: 'month', priceCents: 499, currency: 'USD' },
];

const bridge = {
  noteStoreStep: jest.fn(),
  getPlusState: jest.fn(),
  getPlusTrialState: jest.fn(),
  getPlus: jest.fn(),
  startPlusTrial: jest.fn(),
  checkoutCreditPack: jest.fn(),
};

const show = async (node: React.ReactNode, offerable = false) => {
  bridge.getPlusTrialState.mockResolvedValue({
    signedIn: true,
    offerable,
    days: 7,
  });
  await act(async () => {
    render(
      <I18nProvider>
        {node}
        <PlusSheetHost />
      </I18nProvider>,
    );
  });
};
const press = (name: string | RegExp) =>
  userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  bridge.getPlusState.mockResolvedValue({
    signedIn: true,
    plans,
    subscribed: false,
    manageable: false,
  });
  bridge.getPlus.mockResolvedValue('opened');
  bridge.startPlusTrial.mockResolvedValue('failed');
  bridge.checkoutCreditPack.mockResolvedValue({ ok: true });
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

describe('the steps counted on a look', () => {
  it('counts its page opened once, and Buy when pressed', async () => {
    await show(
      <LookPage look={look()} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(bridge.noteStoreStep.mock.calls).toEqual([
      [{ step: 'opened', item: 'look:walnut' }],
    ]);
    await press(/^Buy/);
    expect(bridge.noteStoreStep).toHaveBeenLastCalledWith({
      step: 'buy',
      item: 'look:walnut',
    });
  });

  it('counts nothing for a look the account has', async () => {
    await show(
      <LookPage
        look={look({ owned: true })}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(bridge.noteStoreStep).not.toHaveBeenCalled();
  });

  it('counts Buy pressed on its card, whose picture in a shelf counts nothing', async () => {
    await show(<LookCard look={look()} onOpen={jest.fn()} />);
    expect(bridge.noteStoreStep).not.toHaveBeenCalled();
    await press(/^Buy/);
    expect(bridge.noteStoreStep.mock.calls).toEqual([
      [{ step: 'buy', item: 'look:walnut' }],
    ]);
  });

  it('counts Get Plus on a look, and not on a place that is no look', async () => {
    const key = <GetPlusButton label="Get Plus" className="button" />;
    await show(<SaleFrom place="account">{key}</SaleFrom>);
    await press('Get Plus');
    expect(bridge.noteStoreStep).not.toHaveBeenCalled();
    act(() => closePlusSheet());
    cleanup();
    await show(
      <SaleFrom place={FROM.place} item={FROM.item}>
        {key}
      </SaleFrom>,
    );
    await press('Get Plus');
    expect(bridge.noteStoreStep.mock.calls).toEqual([
      [{ step: 'plus', item: 'look:walnut' }],
    ]);
  });
});

describe('where a sale started', () => {
  const inPlace = (node: React.ReactNode) => (
    <SaleFrom place={FROM.place} item={FROM.item}>
      {node}
    </SaleFrom>
  );

  it('goes with the Plus checkout, through the sheet', async () => {
    await show(inPlace(<GetPlusButton label="Get Plus" className="button" />));
    await press('Get Plus');
    await press(/4\.99/);
    expect(bridge.getPlus).toHaveBeenCalledWith(
      'monthly',
      'en',
      PLUS_TERMS_VERSION,
      FROM,
    );
  });

  it('goes with the free week', async () => {
    await show(
      inPlace(<GetPlusButton label="Get Plus" className="button" />),
      true,
    );
    await press(/Try Plus free/);
    await press('Start my free week');
    expect(bridge.startPlusTrial).toHaveBeenCalledWith(
      'en',
      PLUS_TERMS_VERSION,
      FROM,
    );
  });

  it('goes with a credit pack, and is absent where no place names itself', async () => {
    const store: ISceneStore = {
      balance: 0,
      owned: [],
      packs: [{ id: 'pack-12', credits: 12, priceCents: 999 }],
      starterClaimed: true,
    } as unknown as ISceneStore;
    await show(inPlace(<PackPurchase store={store} />));
    await press(/9\.99/);
    expect(bridge.checkoutCreditPack).toHaveBeenLastCalledWith(
      'pack-12',
      'en',
      FROM,
    );
    cleanup();
    await show(<PackPurchase store={store} />);
    await press(/9\.99/);
    expect(bridge.checkoutCreditPack).toHaveBeenLastCalledWith(
      'pack-12',
      'en',
      undefined,
    );
  });
});
