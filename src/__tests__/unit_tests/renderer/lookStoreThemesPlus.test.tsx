/**
 * @jest-environment jsdom
 *
 * The window themes in Plus (Ivan, 2026-12-15: "create engagement with the
 * existing ones we have"): the band at the top of Featured, shown only once
 * a theme is in Plus, leading with Plus (its free week while on offer) and
 * credits beside it, and telling a member the themes are theirs; and a
 * theme's page, where a theme in Plus offers Plus first and a theme on its
 * way to Plus offers buying first, with the days left.
 */

import '@testing-library/jest-dom';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import LookPage from 'renderer/store/LookPage';
import ThemesPlusBand from 'renderer/store/ThemesPlusBand';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const mockState: {
  plusMember: boolean;
  offerable: boolean;
  packs: { id: string }[];
} = {
  plusMember: false,
  offerable: true,
  packs: [],
};
const mockWearTheme = jest.fn();
const mockPlace = jest.fn();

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
    listing: [],
    packs: mockState.packs,
    newer: [],
    plusMember: mockState.plusMember,
    loaded: true,
  }),
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  openPlusPlace: (place: string) => mockPlace(place),
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => ({ offerable: mockState.offerable, days: 7 }),
}));
// The Plus sheet's own button is tested where it lives; here it is the way
// into Plus the band and the page put first.
jest.mock('renderer/plus/GetPlusButton', () => ({
  __esModule: true,
  default: ({ label, onPress }: { label: string; onPress?: () => void }) => (
    <button type="button" data-plus-key onClick={onPress}>
      {label}
    </button>
  ),
}));
// What Wear does to the window: a theme is put on (here, only counted).
jest.mock('renderer/store/wornLooks', () => ({
  wearWindowTheme: (id: string) => mockWearTheme(id),
  wearRackSkin: jest.fn(),
}));
jest.mock('renderer/store/lookWorn', () => ({
  useLookWorn: () => false,
  useWornControls: () => ({ wear: jest.fn(), takeOff: jest.fn() }),
}));

const theme = (
  id: string,
  change: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [{ sha12: 'aaaaaaaaaaaa', width: 1920, height: 1080 }],
  parts: ['colours', 'frame', 'wave'],
  owned: false,
  onSale: true,
  soldSince: NOW - 40 * DAY,
  plusFrom: NOW - DAY,
  ...change,
});

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: jest.fn(),
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

beforeEach(() => {
  jest.clearAllMocks();
  mockState.plusMember = false;
  mockState.offerable = true;
  mockState.packs = [];
});

afterEach(cleanup);

describe('the themes band at the top of Featured', () => {
  it('leads with Plus and its free week, credits beside it, and every theme in Plus in a cover flow', async () => {
    const onOpen = jest.fn();
    render(
      <ThemesPlusBand
        themes={['a', 'b', 'c', 'd', 'e'].map((id) => theme(id))}
        onOpen={onOpen}
      />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent(
      'lookStore.band.title',
    );
    const keys = screen.getAllByRole('button').slice(0, 2);
    expect(keys[0]).toHaveAttribute('data-plus-key');
    expect(keys[0]).toHaveTextContent('subscription.get');
    expect(keys[1]).toHaveTextContent('lookStore.band.credits');
    expect(screen.getByText('lookStore.band.trialNote')).toBeInTheDocument();
    // Somebody without Plus sees them all in the flow.
    expect(document.querySelectorAll('.themes-flow__card')).toHaveLength(5);
    // A theme at the side comes to the front; the front one opens its page.
    const c = screen.getByRole('button', { name: 'c' });
    await userEvent.click(c);
    expect(onOpen).not.toHaveBeenCalled();
    expect(c).toHaveAttribute('aria-current', 'true');
    await userEvent.click(c);
    expect(onOpen).toHaveBeenCalledWith('c');
    await userEvent.click(keys[1]);
    expect(mockPlace).toHaveBeenCalledWith('theme');
  });

  it('says no free week when it is not on offer', () => {
    mockState.offerable = false;
    render(<ThemesPlusBand themes={[theme('a')]} onOpen={jest.fn()} />);
    expect(screen.queryByText('lookStore.band.trialNote')).toBeNull();
  });

  it('is not there at all for a member, an admin included: Featured starts with its own pieces', () => {
    mockState.plusMember = true;
    const { container } = render(
      <ThemesPlusBand
        themes={['a', 'b', 'c', 'd', 'e'].map((id) => theme(id))}
        onOpen={jest.fn()}
      />,
    );
    // Ivan, 2026-12-16: "if user is plus or admin dont show then the other
    // crap and show destacados". The same themes without Plus draw the flow
    // (the case above is the positive control).
    expect(container).toBeEmptyDOMElement();
  });

  // Never a promise Plus does not hold yet: only themes in Plus today.
  it('is not shown while no theme is in Plus, and shows only those that are', () => {
    const { container } = render(
      <ThemesPlusBand
        themes={[theme('soon', { plusFrom: NOW + 10 * DAY })]}
        onOpen={jest.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
    cleanup();
    render(
      <ThemesPlusBand
        themes={[theme('in'), theme('soon', { plusFrom: NOW + 10 * DAY })]}
        onOpen={jest.fn()}
      />,
    );
    expect(screen.getByText('in')).toBeInTheDocument();
    expect(screen.queryByText('soon')).toBeNull();
  });
});

describe("a theme's page", () => {
  it('in Plus and not yet theirs: Plus first, buying second, and why', () => {
    render(
      <LookPage look={theme('a')} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    const keys = document.querySelectorAll('.look-page__keys button');
    expect(keys[0]).toHaveAttribute('data-plus-key');
    expect(keys[1]).toHaveTextContent('lookStore.page.buy');
    expect(keys[1]).toHaveClass('subtle');
    expect(screen.getByText('lookStore.page.plusNote')).toBeInTheDocument();
  });

  // Buying wears it today, so Buy leads; Plus, quieter beside it, gives it
  // from its day (Ivan, 2026-12-16: "las perillas deben decir tambien hazte
  // plus y todas las cosas").
  it('on its way to Plus: buying first, Plus beside it, with the days left until it joins', () => {
    render(
      <LookPage
        look={theme('new', { soldSince: NOW - DAY, plusFrom: NOW + 14 * DAY })}
        onBack={jest.fn()}
        onOpen={jest.fn()}
      />,
    );
    const keys = document.querySelectorAll('.look-page__keys button');
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toHaveClass('subtle');
    expect(keys[0]).toHaveTextContent('lookStore.page.buy');
    expect(keys[1]).toHaveAttribute('data-plus-key');
    expect(
      screen.getByText('lookStore.plus.soonIn.other:14'),
    ).toBeInTheDocument();
  });

  // The free week is the honest try: the theme is put on once Plus makes it
  // the account's and its file is here, never before.
  it('puts the theme on by itself once the Plus its key opened makes it theirs', async () => {
    const one = theme('a');
    const view = render(
      <LookPage look={one} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    await userEvent.click(
      document.querySelector('[data-plus-key]') as HTMLElement,
    );
    expect(mockWearTheme).not.toHaveBeenCalled();
    mockState.plusMember = true;
    view.rerender(
      <LookPage look={{ ...one }} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(mockWearTheme).not.toHaveBeenCalled();
    mockState.packs = [{ id: 'a' }];
    view.rerender(
      <LookPage look={{ ...one }} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(mockWearTheme).toHaveBeenCalledWith('a');
    expect(mockWearTheme).toHaveBeenCalledTimes(1);
  });

  it('puts nothing on when the key was never pressed (the positive control is above)', () => {
    mockState.plusMember = true;
    mockState.packs = [{ id: 'a' }];
    render(
      <LookPage look={theme('a')} onBack={jest.fn()} onOpen={jest.fn()} />,
    );
    expect(mockWearTheme).not.toHaveBeenCalled();
  });
});
