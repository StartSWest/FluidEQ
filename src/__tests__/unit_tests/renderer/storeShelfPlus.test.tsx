/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every kind's shelf offers Plus as window themes do (Ivan, 2026-12-16: "las
 * perillas deben decir tambien hazte plus y todas las cosas"): a Plus band at
 * the shelf's head for somebody without Plus, with three of its looks in Plus
 * fanned beside it; the Plus key on the card of a look in Plus; and on the
 * page of a look joining Plus later, Plus beside Buy. A member, an admin
 * included, gets no band and wears what Plus holds. The real Get Plus key,
 * with the Plus sheet itself stood in for.
 */

import '@testing-library/jest-dom';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing, TLookListingKind } from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';
import LookPage from 'renderer/store/LookPage';
import LooksPlusBand from 'renderer/store/LooksPlusBand';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const mockState = { plusMember: false, offerable: false };

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join('|')}` : key,
  }),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  useLookStore: () => ({
    known: true,
    listing: [],
    packs: [],
    newer: [],
    plusMember: mockState.plusMember,
  }),
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/store/LookCardFace', () => ({
  __esModule: true,
  default: ({ look }: { look: { id: string } }) => <span data-face={look.id} />,
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => ({ offerable: mockState.offerable, days: 7 }),
}));
jest.mock('renderer/plus/plusSubscriptionStore', () => ({
  plusConfirming: () => false,
  usePlusSubscription: () => undefined,
}));
jest.mock('renderer/plus/GetPlusDialog', () => ({
  __esModule: true,
  default: () => <div role="dialog">plus sheet</div>,
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  openPlusPlace: jest.fn(),
}));
jest.mock('renderer/store/lookWorn', () => ({
  useLookWorn: () => false,
  useWornControls: () => ({ wear: jest.fn(), takeOff: jest.fn() }),
}));
jest.mock('renderer/store/wornLooks', () => ({
  wearWindowTheme: jest.fn(),
  wearRackSkin: jest.fn(),
}));

const look = (
  id: string,
  kind: TLookListingKind,
  change: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  parts: [],
  owned: false,
  onSale: true,
  soldSince: NOW - 40 * DAY,
  ...change,
});
const inPlus = (id: string, kind: TLookListingKind = 'knob') =>
  look(id, kind, { plusFrom: NOW - DAY });
const joinsLater = (id: string, kind: TLookListingKind = 'knob') =>
  look(id, kind, { plusFrom: NOW + 15 * DAY });

const PLUS_KEY = 'subscription.get';
const BUY = /lookStore\.card\.buyName/;

beforeEach(() => {
  mockState.plusMember = false;
  mockState.offerable = false;
});
afterEach(cleanup);

describe('the Plus band at the head of a shelf', () => {
  const shelf = [
    inPlus('knob-a'),
    inPlus('knob-b'),
    look('knob-c', 'knob', { owned: true, plusFrom: NOW - DAY }),
    inPlus('knob-d'),
    joinsLater('knob-e'),
  ];

  it('offers Plus for the kind, with three of its looks in Plus that open their pages', async () => {
    const onOpen = jest.fn();
    render(<LooksPlusBand kind="knob" looks={shelf} onOpen={onOpen} />);
    const band = screen.getByRole('region', {
      name: 'lookStore.plusBand.title.knob',
    });
    expect(
      within(band).getByText(
        'lookStore.plusBand.eyebrow:lookStore.place.knobs',
      ),
    ).toBeInTheDocument();
    expect(
      within(band).getByText(
        'lookStore.page.what.knob lookStore.plusBand.body',
      ),
    ).toBeInTheDocument();
    expect(
      within(band).getByRole('button', { name: PLUS_KEY }),
    ).toBeInTheDocument();
    // The ones Plus would bring first; never one only joining later.
    const fanned = within(band).getAllByRole('button', {
      name: /lookStore\.open/,
    });
    expect(fanned.map((key) => key.getAttribute('aria-label'))).toEqual([
      'lookStore.open:knob-a',
      'lookStore.open:knob-b',
      'lookStore.open:knob-d',
    ]);
    await userEvent.click(fanned[1]);
    expect(onOpen).toHaveBeenCalledWith('knob-b');
  });

  it('names the free week under its key while it is on offer', () => {
    mockState.offerable = true;
    render(
      <LooksPlusBand
        kind="meter"
        looks={[inPlus('m', 'meter')]}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'subscription.trial.button:7' }),
    ).toBeInTheDocument();
    expect(screen.getByText('lookStore.band.trialNote')).toBeInTheDocument();
  });

  it('says what a window theme dresses on the themes shelf', () => {
    render(
      <LooksPlusBand
        kind="theme"
        looks={[inPlus('t', 'theme')]}
        onOpen={jest.fn()}
      />,
    );
    expect(screen.getByText('lookStore.band.body')).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'lookStore.band.title' }),
    ).toBeInTheDocument();
  });

  it('is not shown to a member, nor before any of the shelf is in Plus', () => {
    // The control: the same shelf without Plus shows it (the first case).
    mockState.plusMember = true;
    const { container, unmount } = render(
      <LooksPlusBand kind="knob" looks={shelf} onOpen={jest.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
    unmount();
    mockState.plusMember = false;
    const later = render(
      <LooksPlusBand
        kind="knob"
        looks={[joinsLater('x')]}
        onOpen={jest.fn()}
      />,
    );
    expect(later.container).toBeEmptyDOMElement();
  });
});

describe('a card on the shelf', () => {
  it('of a look in Plus offers Plus, short even while the free week is on offer', () => {
    mockState.offerable = true;
    render(<LookCard look={inPlus('k')} onOpen={jest.fn()} />);
    expect(screen.getByRole('button', { name: PLUS_KEY })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: BUY })).toBeNull();
  });

  it('of a look joining Plus later still offers Buy, and not Plus', () => {
    render(<LookCard look={joinsLater('k')} onOpen={jest.fn()} />);
    expect(screen.getByRole('button', { name: BUY })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: PLUS_KEY })).toBeNull();
  });

  it('of a look in a member’s Plus offers it to wear, never Plus', () => {
    mockState.plusMember = true;
    render(<LookCard look={inPlus('k')} onOpen={jest.fn()} />);
    expect(screen.queryByRole('button', { name: PLUS_KEY })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'lookStore.card.wear:k' }),
    ).toBeInTheDocument();
  });
});

describe('the page of a look joining Plus later', () => {
  it('leads with Buy and offers Plus beside it', () => {
    render(
      <LookPage look={joinsLater('k')} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    const keys = screen
      .getAllByRole('button')
      .map((key) => key.textContent ?? '')
      .filter(
        (text) => text.startsWith('lookStore.page.buy') || text === PLUS_KEY,
      );
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^lookStore\.page\.buy/);
    expect(keys[1]).toBe(PLUS_KEY);
  });

  it('offers a member no Plus', () => {
    mockState.plusMember = true;
    render(
      <LookPage look={joinsLater('k')} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(screen.queryByRole('button', { name: PLUS_KEY })).toBeNull();
    expect(
      screen.getByRole('button', { name: /lookStore\.page\.buy/ }),
    ).toBeInTheDocument();
  });
});
