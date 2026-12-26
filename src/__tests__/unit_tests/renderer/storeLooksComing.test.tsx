/**
 * @jest-environment jsdom
 *
 * A look before its day (premium 0166; Ivan, 2026-12-15: "dude but avisarme
 * or buy now, porque yo quiero que demore en salir en plus para que los
 * usuarios compren", and "Sí, prepárala"): shown with its day and bought,
 * the account's only from that day, in a Coming soon row of Featured and in
 * no other row, and new on its day, not before.
 */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import {
  lookIsComing,
  lookIsNew,
  lookIsOut,
  lookIsTheirs,
  parseLookListing,
  type ILookListing,
  type TLookStoreOutcome,
} from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';
import LookPage from 'renderer/store/LookPage';
import { LookTerms } from 'renderer/store/LookParts';
import StoreLooks from 'renderer/store/StoreLooks';
import { refreshLookStore } from 'renderer/store/lookStoreState';

jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual<object>('renderer/plus/galleryStore'),
  useGalleryList: () => ({
    list: { scenes: [], loaded: true, more: false, loading: false },
    loadMore: jest.fn(),
    reload: jest.fn(),
  }),
  refreshGalleryOnShow: jest.fn(),
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  ...jest.requireActual<object>('renderer/plus/plusNavigation'),
  openGalleryPage: jest.fn(),
  openPlusPlace: jest.fn(),
}));

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const look = (
  id: string,
  change: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  parts: ['colours'],
  owned: false,
  onSale: true,
  soldSince: NOW - DAY,
  ...change,
});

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

const sell = async (listing: ILookListing[]) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing, packs: [], newer: [], plusMember: false },
  });
  await act(() => refreshLookStore());
};

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

describe('when a look is out', () => {
  it('reads its day from the server, and is coming until it', () => {
    const [coming, out] = parseLookListing([
      { ...look('coming'), opensAt: new Date(NOW + 5 * DAY).toISOString() },
      { ...look('out'), opensAt: null },
    ]);
    expect(lookIsComing(coming, NOW)).toBe(true);
    expect(lookIsOut(coming, NOW + 6 * DAY)).toBe(true);
    expect(lookIsComing(out, NOW)).toBe(false);
  });

  it('bought before its day is not yet the account’s, and is from it', () => {
    const bought = look('coming', { owned: true, opensAt: NOW + 5 * DAY });
    expect(lookIsTheirs(bought, false, NOW)).toBe(false);
    expect(lookIsTheirs(bought, false, NOW + 6 * DAY)).toBe(true);
  });

  it('is new from its day, not before and not from its first sale', () => {
    const one = look('coming', {
      soldSince: NOW - 40 * DAY,
      opensAt: NOW + 5 * DAY,
    });
    expect(lookIsNew(one, NOW)).toBe(false);
    expect(lookIsNew(one, NOW + 6 * DAY)).toBe(true);
    expect(lookIsNew(one, NOW + 40 * DAY)).toBe(false);
  });
});

describe('a coming look in the Store', () => {
  it('beside its price says its day, and once bought that it is the account’s and arrives that day', () => {
    const { container, rerender } = render(
      <LookTerms look={look('coming', { opensAt: NOW + 5 * DAY })} />,
    );
    expect(container).toHaveTextContent(/3 credits/);
    expect(container).toHaveTextContent(/Out on/);
    rerender(
      <LookTerms
        look={look('coming', { owned: true, opensAt: NOW + 5 * DAY })}
      />,
    );
    expect(container).toHaveTextContent(/Yours · arrives on/);
    expect(container).not.toHaveTextContent(/credits/);
  });

  it('its page: buying is the one key, and what it means; bought, only its day', () => {
    const { rerender } = render(
      <LookPage
        look={look('coming', { opensAt: NOW + 5 * DAY })}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    const keys = document.querySelectorAll('.look-page__keys button');
    expect(keys).toHaveLength(1);
    expect(keys[0]).toHaveTextContent(/Buy/);
    expect(keys[0]).not.toHaveClass('subtle');
    expect(
      screen.getByText(/Get it now and it is yours, arriving that day/),
    ).toBeInTheDocument();
    rerender(
      <LookPage
        look={look('coming', { owned: true, opensAt: NOW + 5 * DAY })}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    expect(document.querySelectorAll('.look-page__keys button')).toHaveLength(
      0,
    );
    expect(screen.getByText(/It is yours\. It arrives on/)).toBeInTheDocument();
  });

  it('its card: bought before its day, neither Buy nor Wear', () => {
    render(
      <LookCard
        look={look('coming', { owned: true, opensAt: NOW + 5 * DAY })}
        onOpen={jest.fn()}
      />,
    );
    expect(document.querySelector('.look-card__key')).toBeNull();
  });

  it('stands in Featured’s Coming soon row, soonest first, and in no other row', async () => {
    await sell([
      look('later', { opensAt: NOW + 9 * DAY }),
      look('sooner', { opensAt: NOW + 2 * DAY }),
      look('out-now'),
    ]);
    render(<StoreLooks place="featured" />);
    await act(async () => undefined);
    const row = screen.getByRole('region', { name: 'Coming soon' });
    const names = [...row.querySelectorAll('.look-card__name')].map(
      (n) => n.textContent,
    );
    expect(names).toEqual(['sooner', 'later']);
    const elsewhere = [
      ...document.querySelectorAll('.look-card__name, .look-showcase__name'),
    ]
      .filter((n) => !row.contains(n))
      .map((n) => n.textContent);
    expect(elsewhere).not.toContain('sooner');
    expect(elsewhere).not.toContain('later');
    expect(
      within(document.body).getAllByText('out-now').length,
    ).toBeGreaterThan(0);
  });

  it('no Coming soon row while nothing is coming (the positive control is above)', async () => {
    await sell([look('out-now')]);
    render(<StoreLooks place="featured" />);
    await act(async () => undefined);
    expect(screen.queryByRole('region', { name: 'Coming soon' })).toBeNull();
  });
});
