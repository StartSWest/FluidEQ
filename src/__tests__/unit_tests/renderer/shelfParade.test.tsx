/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every shelf opens on its newest (Ivan, 2026-12-17: "show me destacados on
 * each page we have nice one for featured but I saw ones for knobs that I
 * liked"): a member, and anybody the Plus band is not for, gets the shelf's
 * newest looks in a cover flow; somebody without Plus whose shelf has a look
 * in Plus keeps the Plus band, the control. A look still to come and a shelf
 * of one get no parade.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import StoreLooks from 'renderer/store/StoreLooks';
import { refreshLookStore } from 'renderer/store/lookStoreState';

const look = (
  id: string,
  name: string,
  kind: ILookListing['kind'],
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 3,
  names: { en: name },
  previews: [],
  parts: [kind === 'knob' ? 'knob' : 'slider'],
  owned: false,
  onSale: true,
});

const LISTING = [
  look('handle-a', 'Alu handle', 'slider'),
  look('handle-b', 'Console handle', 'slider'),
  look('handle-c', 'Glass handle', 'slider'),
  look('handle-d', 'Hifi handle', 'slider'),
  look('handle-e', 'Wood handle', 'slider'),
  look('knob-a', 'Alu knob', 'knob'),
];

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

const sell = async (listing: ILookListing[], plusMember: boolean) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing, packs: [], newer: [], plusMember },
  });
  await act(() => refreshLookStore());
};

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const show = async (place: 'sliders' | 'knobs') => {
  render(<StoreLooks place={place} />);
  await act(async () => undefined);
};

const parade = () => document.querySelector('.themes-band--parade');
const plusBand = () => document.querySelector('.themes-band--shelf');
const cards = () =>
  [...document.querySelectorAll('.themes-band--parade .themes-flow__card')].map(
    (card) => card.querySelector('.themes-flow__name')?.textContent,
  );

const IN_PLUS = Date.UTC(2026, 10, 1);

describe("a shelf's parade", () => {
  it("opens a member's shelf on its newest looks, named, with what the kind changes and no key", async () => {
    await sell(LISTING, true);
    await show('sliders');
    expect(
      screen.getByRole('region', { name: 'The newest sliders' }),
    ).toBeInTheDocument();
    expect(cards()).toEqual([
      'Alu handle',
      'Console handle',
      'Glass handle',
      'Hifi handle',
      'Wood handle',
    ]);
    expect(
      within(parade() as HTMLElement).queryAllByRole('button', {
        name: /^See/,
      }),
    ).toHaveLength(0);
    expect(plusBand()).toBeNull();
  });

  it("opens the front look's page", async () => {
    await sell(LISTING, true);
    await show('sliders');
    fireEvent.click(
      document.querySelector(
        '.themes-band--parade .themes-flow__card.is-front',
      ) as HTMLElement,
    );
    expect(
      screen.getByRole('heading', { name: 'Alu handle' }),
    ).toBeInTheDocument();
  });

  it('holds the eight newest on sale, and leaves out one still to come', async () => {
    const many = [
      {
        ...look('soon', 'Soon handle', 'slider'),
        opensAt: Date.now() + 86_400_000,
      },
      { ...look('off', 'Off handle', 'slider'), onSale: false, owned: true },
      ...Array.from({ length: 10 }, (_, at) =>
        look(`h-${at}`, `Handle ${at}`, 'slider'),
      ),
    ];
    await sell(many, true);
    await show('sliders');
    expect(cards()).toEqual(
      Array.from({ length: 8 }, (_, at) => `Handle ${at}`),
    );
  });

  it('shows none for a shelf of one', async () => {
    await sell(LISTING, true);
    await show('knobs');
    expect(parade()).toBeNull();
    // Control: the shelf itself drew.
    expect(screen.getByRole('heading', { name: 'Knobs' })).toBeInTheDocument();
  });

  it('gives somebody without Plus the parade while no look of the shelf is in Plus', async () => {
    await sell(LISTING, false);
    await show('sliders');
    expect(parade()).not.toBeNull();
    expect(plusBand()).toBeNull();
  });

  it('keeps the Plus band for somebody without Plus once a look of the shelf is in Plus', async () => {
    await sell(
      LISTING.map((one) =>
        one.id === 'handle-b' ? { ...one, plusFrom: IN_PLUS } : one,
      ),
      false,
    );
    await show('sliders');
    expect(plusBand()).not.toBeNull();
    expect(parade()).toBeNull();
  });
});
