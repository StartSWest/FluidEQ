/**
 * @jest-environment jsdom
 *
 * "Wear it" on a Store card puts the look on right there (Ivan, 2026-12-16:
 * "weair it button should weir it right there instead of opening the details
 * and have user cliock weir again inside deailt"): every kind of look, no
 * page asked for, the card then reading "Worn now"; a press anywhere else on
 * the card still opens the look's page. The control: Wear on the look's page
 * still opens the page the look is seen on.
 */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing, TLookListingKind } from 'common/lookStore';
import LookCard from 'renderer/store/LookCard';
import { useLookWear } from 'renderer/store/lookWear';
import { subscribeWearPageRequests } from 'renderer/store/wornArrival';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const mockState: { worn: Set<string>; plusMember: boolean; ids: string[] } = {
  worn: new Set(),
  plusMember: false,
  ids: [],
};
const mockWear = {
  theme: jest.fn(),
  rack: jest.fn(),
  instrument: jest.fn(),
  controls: jest.fn(),
  graph: jest.fn(),
};

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join('|')}` : key,
  }),
}));
// One list for good: the drawn styles are read again when it is another.
const mockNoPacks: never[] = [];
jest.mock('renderer/store/lookStoreState', () => ({
  ownedLookPack: () => undefined,
  ownedLookPacks: () => mockNoPacks,
  watchLookStore: () => () => undefined,
  defaultThemeId: () => 'blued-steel',
  useLookStore: () => ({
    listing: [],
    packs: mockState.ids.map((id) => ({ id })),
    newer: [],
    plusMember: mockState.plusMember,
  }),
  refreshLookStore: jest.fn(),
}));
jest.mock('renderer/store/lookWorn', () => ({
  useLookWorn: (look: { id: string }) => mockState.worn.has(look.id),
  useWornControls: (id: string) => ({
    wear: () => mockWear.controls(id),
    takeOff: jest.fn(),
  }),
}));
jest.mock('renderer/store/wornLooks', () => ({
  wearWindowTheme: (id: string) => mockWear.theme(id),
  wearRackSkin: (id: string) => mockWear.rack(id),
}));
jest.mock('renderer/store/wornInstruments', () => ({
  wearInstrument: (kind: string, id: string) => mockWear.instrument(kind, id),
}));
jest.mock('renderer/utils/graphStyle', () => ({
  chooseGraphLook: (id: string) => mockWear.graph(id),
}));
jest.mock('renderer/utils/storeGraphLooks', () => ({
  storeLookId: (id: string) => `store:${id}`,
  useStoreGraphLooks: () => mockState.ids.map((id) => ({ id: `store:${id}` })),
}));
jest.mock('renderer/store/LookCardFace', () => ({
  __esModule: true,
  default: () => <span />,
}));

const look = (
  id: string,
  kind: TLookListingKind,
  change: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: kind === 'theme' ? 3 : 1,
  names: { en: id },
  previews: [],
  parts: [],
  owned: true,
  onSale: true,
  soldSince: NOW - 40 * DAY,
  ...change,
});

const pages: string[] = [];
let stopPages: () => void = () => undefined;

beforeEach(() => {
  Object.values(mockWear).forEach((fn) => fn.mockReset());
  mockState.worn = new Set();
  mockState.plusMember = false;
  mockState.ids = [];
  pages.length = 0;
  stopPages = subscribeWearPageRequests((page) => pages.push(page));
});

afterEach(() => {
  stopPages();
  cleanup();
});

/** Each kind, the page its Wear opens, and what is worn after it. */
const KINDS: [TLookListingKind, string[], () => void][] = [
  ['theme', [], () => expect(mockWear.theme).toHaveBeenCalledWith('look')],
  ['rack', ['dsp'], () => expect(mockWear.rack).toHaveBeenCalledWith('look')],
  ['knob', [], () => expect(mockWear.controls).toHaveBeenCalledWith('look')],
  [
    'slider',
    ['eq'],
    () => expect(mockWear.controls).toHaveBeenCalledWith('look'),
  ],
  [
    'graph',
    ['eq'],
    () => expect(mockWear.graph).toHaveBeenCalledWith('store:look'),
  ],
  [
    'wave',
    [],
    () => expect(mockWear.instrument).toHaveBeenCalledWith('wave', 'look'),
  ],
  [
    'meter',
    [],
    () => expect(mockWear.instrument).toHaveBeenCalledWith('meter', 'look'),
  ],
];

describe('Wear it on a card', () => {
  it.each(KINDS)(
    'puts a %s on, never opens its details, and goes only where the Store cannot show it',
    async (kind, opened, worn) => {
      mockState.ids = ['look'];
      const onOpen = jest.fn();
      const { rerender } = render(
        <LookCard look={look('look', kind)} onOpen={onOpen} />,
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'lookStore.card.wear:look' }),
      );
      worn();
      expect(pages).toEqual(opened);
      expect(onOpen).not.toHaveBeenCalled();
      // The card, still on its shelf, reads Worn now.
      mockState.worn.add('look');
      rerender(<LookCard look={look('look', kind)} onOpen={onOpen} />);
      expect(screen.getByText('lookStore.page.worn')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'lookStore.card.wear:look' }),
      ).toBeNull();
    },
  );

  it('a press anywhere else on the card opens the look’s page', async () => {
    mockState.ids = ['look'];
    const onOpen = jest.fn();
    render(<LookCard look={look('look', 'theme')} onOpen={onOpen} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'lookStore.open:look' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'look' }));
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(mockWear.theme).not.toHaveBeenCalled();
  });

  it('brings a look whose file is not here, waits in its place, and puts it on as it arrives', async () => {
    // Ivan, 2026-12-16: the file used to come only with every other one,
    // so a card's Wear stood disabled for good. One press now asks for it.
    let arrive: (outcome: { ok: true }) => void = () => undefined;
    const fetchLookPack = jest.fn(
      () =>
        new Promise<{ ok: true }>((resolve) => {
          arrive = resolve;
        }),
    );
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: { ipcRenderer: { fetchLookPack } },
    });
    const card = render(
      <LookCard look={look('look', 'theme')} onOpen={jest.fn()} />,
    );
    const key = screen.getByRole('button', {
      name: 'lookStore.card.wear:look',
    });
    expect(key).toBeEnabled();
    await userEvent.click(key);
    expect(fetchLookPack).toHaveBeenCalledWith('look');
    // On its way: the key keeps its place, and cannot be pressed twice.
    expect(key).toBeDisabled();
    expect(mockWear.theme).not.toHaveBeenCalled();
    // The file comes: main tells the Store, and the look is put on.
    mockState.ids = ['look'];
    await act(async () => {
      arrive({ ok: true });
    });
    card.rerender(<LookCard look={look('look', 'theme')} onOpen={jest.fn()} />);
    expect(mockWear.theme).toHaveBeenCalledWith('look');
  });

  it('offers Plus, never Wear, for a look in Plus that is not the account’s', () => {
    mockState.ids = ['look'];
    render(
      <LookCard
        look={look('look', 'theme', { owned: false, plusFrom: NOW - DAY })}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'lookStore.card.wear:look' }),
    ).toBeNull();
    // Plus is the way to wear it today; credits wait on its page.
    expect(
      screen.getByRole('button', { name: 'subscription.get' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /lookStore\.card\.buyName/ }),
    ).toBeNull();
  });

  it('offers nothing to wear before its day, bought or not', () => {
    mockState.ids = ['look'];
    render(
      <LookCard
        look={look('look', 'theme', { opensAt: NOW + 5 * DAY })}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'lookStore.card.wear:look' }),
    ).toBeNull();
  });
});

describe('Wear on the look’s own page (the control)', () => {
  function PageWear({ item }: { item: ILookListing }) {
    const wear = useLookWear(item);
    return wear.state === 'ready' ? (
      <button type="button" onClick={() => wear.wear()}>
        page wear
      </button>
    ) : null;
  }

  it('still opens the page the look is seen on', async () => {
    mockState.ids = ['look'];
    render(<PageWear item={look('look', 'theme')} />);
    await userEvent.click(screen.getByRole('button', { name: 'page wear' }));
    expect(mockWear.theme).toHaveBeenCalledWith('look');
    expect(pages).toEqual(['eq']);
  });
});
