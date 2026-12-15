/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * A look bought without enough credits says what it is and what it costs
 * beside the packs (Ivan, 2026-12-15, a pack dialog over a 3-credit graph
 * style saying "You need a credit, each credit keeps a scene": "it needs to
 * clearly say get a package of coins to get much more and show the price of
 * the thing user is buying").
 */

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import type { ISceneStore } from 'common/sceneStore';
import BuyLookDialog from 'renderer/store/BuyLookDialog';

let mockStore: ISceneStore | undefined;

jest.mock('renderer/plus/sceneStore', () => ({
  useSceneStore: () => ({ loading: false, store: mockStore }),
  refreshSceneStore: () => Promise.resolve(),
}));
jest.mock('renderer/plus/PackPurchase', () => ({
  __esModule: true,
  default: () => <div data-testid="packs" />,
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

const look: ILookListing = {
  id: 'graph-holo',
  kind: 'graph',
  version: 1,
  price: 3,
  names: { en: 'Holographic' },
  previews: [],
  parts: ['graph'],
  owned: false,
  onSale: true,
};

const store = (balance: number): ISceneStore => ({
  balance,
  starterClaimed: true,
  owned: [],
  packs: [{ id: 'pack-5', credits: 5, priceCents: 499 }],
});

const open = () =>
  render(
    <BuyLookDialog
      look={look}
      onBuy={() => Promise.resolve({ ok: true })}
      onClose={() => undefined}
    />,
  );

describe('buying a look without enough credits', () => {
  it('names the look, its price and the balance, shows the look, then the packs', () => {
    mockStore = store(1);
    open();
    expect(
      screen.getByText('lookStore.packs.title:Holographic'),
    ).toBeInTheDocument();
    // Its price and what there is, said in the lead.
    expect(
      screen.getByText(
        'lookStore.packs.lead:Holographic,store.credit.other:3,store.credit.one:1',
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(document.querySelector('.store-receipt__name')).toHaveTextContent(
      'Holographic',
    );
    expect(screen.getByTestId('packs')).toBeInTheDocument();
    // Never the scenes' "you need a credit".
    expect(screen.queryByText('store.packs.title')).toBeNull();
  });

  // The control: with the credits for it, the dialog buys it, no packs.
  it('offers to spend the credits when there are enough', () => {
    mockStore = store(5);
    open();
    expect(screen.queryByTestId('packs')).toBeNull();
    expect(document.querySelector('.store-receipt__name')).toHaveTextContent(
      'Holographic',
    );
  });
});
