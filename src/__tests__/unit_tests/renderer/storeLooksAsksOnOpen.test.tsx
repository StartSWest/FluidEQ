/**
 * @jest-environment jsdom
 *
 * The Store's shelves ask the server every time they open (Ivan, 2026-12-13,
 * over shelves that said "Looks are on their way" while the server was
 * selling seventeen knobs and sliders: "y nada que nada"). The listing used
 * to be asked once in the window's life, so a look put on sale while FluidEQ
 * was open stayed unlisted until a restart.
 */

import '@testing-library/jest-dom';
import { cleanup, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import StoreLooks from 'renderer/store/StoreLooks';

const knob: ILookListing = {
  id: 'knob-test-brass',
  kind: 'knob',
  version: 1,
  price: 3,
  names: { en: 'Brass' },
  previews: [],
  parts: ['knob'],
  owned: false,
  onSale: true,
};

const answer = (listing: ILookListing[]): TLookStoreOutcome => ({
  ok: true,
  store: { listing, packs: [], newer: [], plusMember: false },
});

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: jest.fn(),
        getLookPreview: jest.fn(async () => null),
      },
    },
  });
});

afterEach(cleanup);

describe("the Store's shelves", () => {
  it('ask again each time they open, and list what went on sale meanwhile', async () => {
    getLookStore.mockResolvedValue(answer([]));
    const first = render(<StoreLooks place="knobs" />);
    expect(
      await screen.findByText(en['lookStore.coming.title']),
    ).toBeInTheDocument();
    // The first listener and the shelves opening share one question.
    expect(getLookStore).toHaveBeenCalledTimes(1);
    first.unmount();

    // A knob goes on sale while the window stays open, the Store closed.
    getLookStore.mockResolvedValue(answer([knob]));
    render(<StoreLooks place="knobs" />);
    expect(
      (await screen.findAllByRole('button', { name: /Brass/ })).length,
    ).toBeGreaterThan(0);
    expect(getLookStore).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText(en['lookStore.coming.title']),
    ).not.toBeInTheDocument();
  });

  it('do not ask again for moving from one shelf to the next', async () => {
    getLookStore.mockClear();
    getLookStore.mockResolvedValue(answer([knob]));
    const shelves = render(<StoreLooks place="knobs" />);
    await screen.findAllByRole('button', { name: /Brass/ });
    shelves.rerender(<StoreLooks place="sliders" />);
    expect(
      await screen.findByText(en['lookStore.coming.title']),
    ).toBeInTheDocument();
    expect(getLookStore).toHaveBeenCalledTimes(1);
  });
});
