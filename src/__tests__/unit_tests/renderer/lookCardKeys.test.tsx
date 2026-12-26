/**
 * @jest-environment jsdom
 *
 * A look is put on, or bought, from its card on a shelf (Ivan, 2026-12-15:
 * "if the elements are mine already lets add a button to try right there or
 * buy"): the account's own look has Wear it, one on sale it does not have has
 * Buy, and each does what the look's page would.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ILookPack } from 'common/lookPack';
import type { ILookListing } from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';

const look = (id: string, owned: boolean, onSale = true): ILookListing => ({
  id,
  kind: 'rack',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  parts: ['rack'],
  owned,
  onSale,
});

const store: { packs: Pick<ILookPack, 'id'>[]; newer: string[] } = {
  packs: [],
  newer: [],
};
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  useLookStore: () => ({
    known: true,
    listing: [],
    packs: store.packs,
    newer: store.newer,
    plusMember: false,
  }),
}));

const worn: { rack?: string } = {};
const wearRackSkin = jest.fn();
jest.mock('renderer/store/wornLooks', () => ({
  ...jest.requireActual<object>('renderer/store/wornLooks'),
  useWornLooks: () => worn,
  wearRackSkin: (id: string | undefined) => wearRackSkin(id),
}));

afterEach(() => {
  cleanup();
  store.packs = [];
  store.newer = [];
  worn.rack = undefined;
  wearRackSkin.mockClear();
});

const show = (listing: ILookListing) =>
  render(<LookCard look={listing} onOpen={jest.fn()} />);

describe("a look's card", () => {
  it('puts on a look the account has, from the card', () => {
    store.packs = [{ id: 'walnut' }];
    show(look('walnut', true));
    fireEvent.click(screen.getByRole('button', { name: 'Wear walnut' }));
    expect(wearRackSkin).toHaveBeenCalledWith('walnut');
    expect(screen.queryByRole('button', { name: /^Buy/ })).toBeNull();
  });

  it('keeps the key in its place, unpressable, while the file is on its way', async () => {
    // A look of the account's with no file here is brought when Wear is
    // pressed (263276e3d), never all at once: the key stays pressable until
    // then, and keeps its place, unpressable, while the file is coming.
    let arrive: (outcome: { ok: true }) => void = () => undefined;
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: {
        ipcRenderer: {
          fetchLookPack: jest.fn(
            () =>
              new Promise<{ ok: true }>((resolve) => {
                arrive = resolve;
              }),
          ),
        },
      },
    });
    show(look('walnut', true));
    const key = screen.getByRole('button', { name: 'Wear walnut' });
    expect(key).toBeEnabled();
    fireEvent.click(key);
    expect(screen.getByRole('button', { name: 'Wear walnut' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Wear walnut' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await act(async () => arrive({ ok: true }));
  });

  it('offers nothing to put on for a look a newer FluidEQ draws', () => {
    store.packs = [{ id: 'walnut' }];
    store.newer = ['walnut'];
    show(look('walnut', true));
    expect(screen.queryByRole('button', { name: 'Wear walnut' })).toBeNull();
  });

  it('says it is worn, with no key, once it is', () => {
    store.packs = [{ id: 'walnut' }];
    worn.rack = 'walnut';
    show(look('walnut', true));
    const said = screen.getByText('Worn now');
    // At the foot's end, where the key stands on the others, and never up on
    // the line of the price (Ivan, 2026-12-26).
    expect(said.closest('.look-card__foot')).not.toBeNull();
    expect(said).toHaveClass('look-card__key');
    expect(screen.queryByRole('button', { name: 'Wear walnut' })).toBeNull();
  });

  it('opens the purchase for a look on sale the account does not have', () => {
    show(look('walnut', false));
    expect(screen.queryByRole('button', { name: 'Wear walnut' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Buy walnut · 3 credits' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Buy walnut' }),
    ).toBeInTheDocument();
  });

  it('offers no purchase for a look off sale', () => {
    show(look('walnut', false, false));
    expect(screen.queryByRole('button', { name: /^Buy/ })).toBeNull();
  });
});
