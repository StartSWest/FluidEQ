/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A search on every looks shelf, at the top right of its head (Ivan,
 * 2026-12-17: "We need search on the graph style, knobs, sliders, top wave,
 * meters, as the DSP skin, and Windows theme. Put the search bar on the top
 * right"): typing narrows the shelf's cards by name; nothing matching says so
 * with the Scenes page's words and a way back; another shelf opens
 * unsearched. Yours has one too ("We need a search on the yours to that
 * page"); Featured has none.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import StoreLooks, { type TStoreLookPlace } from 'renderer/store/StoreLooks';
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
  look('handle-alu', 'Alu handle', 'slider'),
  look('handle-console', 'Console handle', 'slider'),
  look('handle-walnut', 'Walnut handle', 'slider'),
  look('knob-alu', 'Alu knob', 'knob'),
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

beforeEach(async () => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing: LISTING, packs: [], newer: [], plusMember: true },
  });
  await act(() => refreshLookStore());
});

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const show = async (place: TStoreLookPlace) => {
  const view = render(<StoreLooks place={place} />);
  await act(async () => undefined);
  return view;
};

const field = () => screen.queryByRole('searchbox', { name: 'Search by name' });
const gridCards = () =>
  document.querySelectorAll('.look-store__grid > *').length;
const type = (text: string) =>
  fireEvent.change(field() as HTMLElement, { target: { value: text } });

describe("a looks shelf's search", () => {
  it('stands in the head beside the title and narrows the cards by name', async () => {
    await show('sliders');
    const head = document.querySelector('.look-store__head');
    expect(head).toContainElement(field());
    expect(gridCards()).toBe(3);
    type('walnut');
    expect(gridCards()).toBe(1);
    expect(document.querySelector('.look-store__grid')).toHaveTextContent(
      'Walnut handle',
    );
    // The control: the knob on another shelf never joins this one.
    type('alu');
    expect(gridCards()).toBe(1);
    expect(document.querySelector('.look-store__grid')).toHaveTextContent(
      'Alu handle',
    );
  });

  it('says nothing matches, with the way back to every card', async () => {
    await show('sliders');
    type('brass');
    expect(document.querySelector('.look-store__grid')).toBeNull();
    expect(
      screen.getByRole('heading', { name: 'Nothing matches "brass".' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(field()).toHaveValue('');
    expect(gridCards()).toBe(3);
  });

  it('opens another shelf unsearched', async () => {
    const view = await show('sliders');
    type('walnut');
    view.rerender(<StoreLooks place="knobs" />);
    await act(async () => undefined);
    expect(field()).toHaveValue('');
    expect(gridCards()).toBe(1);
  });

  it.each([
    'graphs',
    'knobs',
    'sliders',
    'waves',
    'meters',
    'rack',
    'theme',
    'yours',
  ] as const)('the %s shelf has it', async (place) => {
    await show(place);
    expect(field()).toBeInTheDocument();
  });

  it.each(['featured'] as const)('%s has none', async (place) => {
    await show(place);
    expect(field()).toBeNull();
  });
});
