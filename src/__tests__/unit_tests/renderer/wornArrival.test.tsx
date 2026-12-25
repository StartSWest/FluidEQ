/**
 * @jest-environment jsdom
 *
 * Wear takes the window to the page where the look is seen (Ivan,
 * 2026-12-15: "if they are trying DSP skins it sends them to DSP ... window
 * theme to main EQ ... but top wave and meters don't need to send them since
 * they can see them while on the Store"), with a way back to the Store that
 * shows only on that page and is gone once the window has left it.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  announceWorn,
  clearWornArrival,
  subscribeWearPageRequests,
  wearPageOf,
} from 'renderer/store/wornArrival';
import WornArrivalNotice from 'renderer/store/WornArrivalNotice';
import { setEqLayerTab, useEqLayerTab } from 'renderer/eq/eqLayerTab';
import {
  setGraphCardTab,
  useGraphCardStanding,
  useGraphCardTab,
} from 'renderer/graph/graphCardTab';

const mockRequestLook = jest.fn();
const mockPlace = jest.fn();
const mockPlusTab = jest.fn();

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join('|')}` : key,
  }),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  requestLookPage: (id: string) => mockRequestLook(id),
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  openPlusPlace: (place: string) => mockPlace(place),
}));
jest.mock('renderer/plus/plusTabRequest', () => ({
  requestPlusTab: () => mockPlusTab(),
}));
jest.mock('renderer/components/NoticeDock', () => ({
  DockedNotice: ({ children }: { children: React.ReactNode }) => children,
}));

beforeEach(() => {
  jest.clearAllMocks();
  act(() => clearWornArrival());
});
afterEach(cleanup);

describe('the page a worn look is seen on', () => {
  it('a theme, a graph style and sliders the EQ; a DSP skin the DSP; knobs, a wave and a meter none', () => {
    expect(wearPageOf('theme')).toBe('eq');
    expect(wearPageOf('graph')).toBe('eq');
    expect(wearPageOf('slider')).toBe('eq');
    expect(wearPageOf('rack')).toBe('dsp');
    expect(wearPageOf('knob')).toBeUndefined();
    expect(wearPageOf('wave')).toBeUndefined();
    expect(wearPageOf('meter')).toBeUndefined();
  });

  it('asks the window for that page, and for nothing when a wave is worn', () => {
    const asked: string[] = [];
    const stop = subscribeWearPageRequests((page) => asked.push(page));
    act(() => announceWorn({ id: 'walnut-valves', kind: 'rack' }, 'Walnut'));
    act(() => announceWorn({ id: 'wave-aurora', kind: 'wave' }, 'Aurora'));
    act(() => announceWorn({ id: 'cathedral', kind: 'theme' }, 'Cathedral'));
    stop();
    expect(asked).toEqual(['dsp', 'eq']);
  });

  it('sliders open the EQ page on the tab they are on; a theme leaves the tab as it was', () => {
    const { result } = renderHook(() => useEqLayerTab());
    act(() => setEqLayerTab('tone'));
    act(() => announceWorn({ id: 'cathedral', kind: 'theme' }, 'Cathedral'));
    expect(result.current).toBe('tone');
    act(() => announceWorn({ id: 'slider-arcade', kind: 'slider' }, 'Arcade'));
    expect(result.current).toBe('bands');
  });
});

describe("with the graph's card open under the Store", () => {
  /** The card as it stands under the Store, and the tab it is on. */
  const openCard = () =>
    renderHook(() => {
      useGraphCardStanding('community');
      return useGraphCardTab('community');
    });

  it('sliders and a graph style are shown on it, and no page is opened', () => {
    const asked: string[] = [];
    const stop = subscribeWearPageRequests((page) => asked.push(page));
    act(() => setGraphCardTab('community', 'tone'));
    const { result, unmount } = openCard();
    act(() => announceWorn({ id: 'slider-arcade', kind: 'slider' }, 'Arcade'));
    expect(result.current).toBe('bands');
    act(() => announceWorn({ id: 'neon-graph', kind: 'graph' }, 'Neon'));
    expect(result.current).toBe('graph');
    expect(asked).toEqual([]);
    // A DSP skin is not on that card.
    act(() => announceWorn({ id: 'walnut-valves', kind: 'rack' }, 'Walnut'));
    expect(asked).toEqual(['dsp']);
    // With the card gone, the EQ page is where they are.
    unmount();
    act(() => announceWorn({ id: 'slider-arcade', kind: 'slider' }, 'Arcade'));
    expect(asked).toEqual(['dsp', 'eq']);
    stop();
  });
});

describe('the way back to the Store', () => {
  it('shows on the page it was worn for, never before the window gets there', () => {
    const view = render(<WornArrivalNotice activeTab="community" />);
    act(() => announceWorn({ id: 'cathedral', kind: 'theme' }, 'Cathedral'));
    expect(screen.queryByText(/lookStore\.arrival\.title/)).toBeNull();
    view.rerender(<WornArrivalNotice activeTab="eq" />);
    expect(
      screen.getByText('lookStore.arrival.title:Cathedral'),
    ).toBeInTheDocument();
  });

  it("reopens the look's page on its shelf in the Store", async () => {
    render(<WornArrivalNotice activeTab="dsp" />);
    act(() => announceWorn({ id: 'walnut-valves', kind: 'rack' }, 'Walnut'));
    await userEvent.click(screen.getByText('lookStore.arrival.back'));
    expect(mockRequestLook).toHaveBeenCalledWith('walnut-valves');
    expect(mockPlace).toHaveBeenCalledWith('rack');
    expect(mockPlusTab).toHaveBeenCalled();
    expect(screen.queryByText(/lookStore\.arrival\.title/)).toBeNull();
  });

  it('is gone for good once the window has been on the page and left it', () => {
    const view = render(<WornArrivalNotice activeTab="eq" />);
    act(() => announceWorn({ id: 'cathedral', kind: 'theme' }, 'Cathedral'));
    expect(screen.getByText(/lookStore\.arrival\.title/)).toBeInTheDocument();
    view.rerender(<WornArrivalNotice activeTab="dsp" />);
    view.rerender(<WornArrivalNotice activeTab="eq" />);
    expect(screen.queryByText(/lookStore\.arrival\.title/)).toBeNull();
  });
});
