/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { IAudioEngineStatus } from '../../common/audioEngine';
import * as accountConfig from '../../common/accountConfig';
import {
  DISCLAIMER_ACCEPTED_KEY,
  buildAcceptance,
} from '../../common/disclaimer';
import { ErrorCode } from '../../common/errors';
import type {
  ILibraryAnswers,
  ILibrarySummary,
  TLibraryRequest,
} from '../../common/library/query';
import { VIDEO_GRAPH_FULLSCREEN_REQUEST } from '../../common/videoSites';
import App from '../../renderer/App';
import { Channels } from '../../main/api';
import {
  claimPlayback,
  resetPlaybackOwner,
} from '../../renderer/audio/playbackOwner';
import {
  engineInstallsNeeded,
  prereqBannerEngine,
} from '../../renderer/utils/audioEngineApi';
import {
  getGraphView,
  getGraphWaveHidden,
  setGraphContents,
  setGraphView,
} from '../../renderer/utils/graphStyle';
import { SOUND_PANE_DRAWER_QUERY } from '../../renderer/shell/workspaceGroups';
import {
  requestSoundPane,
  resetSoundPaneForTesting,
  setSoundPaneFolded,
} from '../../renderer/utils/soundPane';
import { preloadTab } from '../../renderer/workspacePages';
import type { TWorkspaceTab } from '../../renderer/workspaceTabs';

/**
 * A press on a tab, and the arrival of its page's code, which the shell waits
 * for before it switches (`selectTopWorkspaceTab`). Awaited on the same fetch
 * the press started, so a test asserts on the page it opened whether or not
 * an earlier test in this file had already fetched it.
 */
const pressTab = async (name: string, tab: TWorkspaceTab) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name }));
    await preloadTab(tab);
  });
};

/**
 * An empty library, answered as main's store answers one. These tests open
 * the Library tab for its place in the shell — full screen, the backdrop —
 * and need it to mount, not to hold songs.
 */
const EMPTY_LIBRARY: ILibrarySummary = {
  version: 0,
  roots: [],
  trackCount: 0,
  videoCount: 0,
  wasReset: false,
};

/** Every question but a page, whose answer carries the offset it was asked at. */
const EMPTY_ANSWERS: Omit<ILibraryAnswers, 'page'> = {
  position: -1,
  letters: {},
  ids: [],
  tracks: [],
  continuation: [],
  surprise: null,
  coverDeck: [],
  totals: { count: 0, durationMs: 0 },
  duration: 0,
  headings: [],
  rest: -1,
  artist: null,
  artistLinks: [],
};

const emptyLibraryAnswer = (
  request: TLibraryRequest,
): ILibraryAnswers[TLibraryRequest['type']] => {
  if (request.type === 'page') {
    return {
      total: 0,
      nearCount: 0,
      markedCount: 0,
      offset: request.offset,
      items: [],
      version: EMPTY_LIBRARY.version,
    };
  }
  return EMPTY_ANSWERS[request.type];
};

jest.mock('../../renderer/community/CommunityPanel', () => ({
  __esModule: true,
  default: function Gallery({ onShowGraph }: { onShowGraph: () => void }) {
    return (
      <button type="button" onClick={onShowGraph}>
        Play gallery scene
      </button>
    );
  },
}));

// The whole window is drawn, and one case opens its menu and its languages:
// five seconds are enough on a free machine and not beside the whole suite.
jest.setTimeout(30_000);

describe('App', () => {
  // The pages the tests open, fetched once before any test runs: they used to
  // be compiled with App at import, outside every test's time limit, and the
  // first test to open one would otherwise pay for compiling it.
  beforeAll(
    () =>
      Promise.all(
        (['karaoke', 'library', 'video', 'dsp', 'community'] as const).map(
          preloadTab,
        ),
      ),
    120_000,
  );
  afterEach(async () => {
    await act(async () => {
      cleanup();
    });
    jest.restoreAllMocks();
  });
  const secondOutputListeners = new Set<(state: unknown) => void>();
  const setWindowFullScreen = jest.fn(async (next: boolean) => next);
  /** What the window says on start-up, and the way to make it say more. */
  let windowStateOnLoad = { isMaximized: false, isFullScreen: false };
  let announceWindowState: ((state: unknown) => void) | undefined;
  const sendMediaTransport = jest.fn(async (_action: string) => undefined);

  beforeEach(() => {
    secondOutputListeners.clear();
    setWindowFullScreen.mockClear();
    sendMediaTransport.mockClear();
    windowStateOnLoad = { isMaximized: false, isFullScreen: false };
    announceWindowState = undefined;
    resetPlaybackOwner();
    setGraphView('normal');
    window.localStorage.clear();
    // The first-run acknowledgement is a gate: on a profile that has never
    // accepted it, it takes the window and holds focus, and every assertion
    // below about the workspace would be an assertion about a dialog covering
    // it. Recorded here so these tests are about the app, and asserted on its
    // own terms in the last test in this file.
    window.localStorage.setItem(
      DISCLAIMER_ACCEPTED_KEY,
      JSON.stringify(buildAcceptance('1.2.0', 'en')),
    );
    // jsdom deliberately has no canvas implementation. The visualizer already
    // treats a missing context as unavailable; make that path quiet so a shell
    // test reports only failures it can act on.
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: jest.fn(() => null),
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      value: jest.fn(async () => undefined),
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
      configurable: true,
      value: jest.fn(() => undefined),
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'load', {
      configurable: true,
      value: jest.fn(() => undefined),
    });
    Object.defineProperty(window, 'electron', {
      configurable: true,
      // Mirrors the whole preload surface in src/main/api.ts. `on` must hand
      // back an unsubscribe function, and every window control is invoked as a
      // promise during the first render.
      get: () => ({
        platform: 'win32',
        ipcRenderer: {
          sendMessage: (_channel: Channels, _args: unknown[]) => {},
          on: (channel: Channels, func: (...args: unknown[]) => void) => {
            if (channel === 'window-state-changed') {
              announceWindowState = (state) => func(state);
            }
            return () => {};
          },
          removeListener: (
            _channel: Channels,
            _func: (...args: unknown[]) => void,
          ) => {},
          closeApp: () => {},
          openEqualizerApoConfigurator: async () => '',
          openEqualizerApoSettings: async () => '',
          restartWindowsAudio: async () => '',
          minimizeWindow: async () => {},
          toggleMaximizeWindow: async () => false,
          closeWindow: async () => {},
          isWindowMaximized: async () => false,
          getWindowState: async () => windowStateOnLoad,
          setWindowFullScreen,
          sendMediaTransport,
          getSecondOutputs: async () => undefined,
          onSecondOutputs: (listener: (state: unknown) => void) => {
            secondOutputListeners.add(listener);
            return () => {
              secondOutputListeners.delete(listener);
            };
          },
          releaseKaraokeSeparationModel: jest.fn(),
          getLibrarySummary: async () => EMPTY_LIBRARY,
          queryLibrary: async (request: TLibraryRequest) =>
            emptyLibraryAnswer(request),
          onLibraryScanProgress: () => () => {},
          onLibraryChanged: () => () => {},
          onLibraryTracksMoved: () => () => {},
          onLibraryTagJob: () => () => {},
        },
      }),
    });
  });

  it('should render, hear main about the second outputs, and stop listening on unmount', async () => {
    const app = render(<App />);
    await act(async () => Promise.resolve());
    expect(secondOutputListeners.size).toBeGreaterThan(0);
    await act(async () => {
      secondOutputListeners.forEach((listener) =>
        listener({
          isKept: true,
          guids: [],
          volumes: {},
          running: [],
          failed: [],
          delays: {},
        }),
      );
    });
    await act(async () => {
      app.unmount();
    });
    expect(secondOutputListeners.size).toBe(0);
  });

  it('keeps the official website in a fixed right-pane footer', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());

    const website = screen.getByRole('link', {
      name: 'Open fluideq.com in your browser',
    });
    expect(website).toBeVisible();
    expect(website).toHaveAttribute('href', 'https://fluideq.com');
    expect(website).toHaveAttribute('target', '_blank');
    const footer = website.closest('.right-content__footer');
    const scrollArea = container.querySelector('.right-content__scroll');
    expect(footer).not.toBeNull();
    expect(scrollArea).not.toBeNull();
    expect(scrollArea).not.toContainElement(footer as HTMLElement);
  });

  // The Output card holds the profiles now, under the output they play
  // through, and they were never folded away at launch: the card starts open.
  // The second output is a detail until somebody wants it, and starts folded.
  it('starts the Output card open and the second output folded', async () => {
    render(<App />);
    await act(async () => Promise.resolve());

    const output = screen.getByRole('button', { name: 'Output' });
    expect(output).toHaveAttribute('aria-expanded', 'true');
    expect(output.closest('.device-profiles')).toContainElement(
      document.querySelector('.presets-bar'),
    );
    expect(
      screen.getByRole('button', { name: /Second output/i }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  // The EQ mode settings stand in the sound panel, beside the graph, and the
  // EQ page's button asks for them (`requestSoundPane`): the panel comes on
  // screen however it was put away (Ivan, 2026-10-06: "it needs to open the
  // side menu if closed"). What the button sends is held by
  // `eqModeCard.test.tsx`; this is the shell's answer.
  it('unfolds the sound panel when something in it is asked for', async () => {
    setSoundPaneFolded(true);
    try {
      const { container } = render(<App />);
      await act(async () => Promise.resolve());
      const panel = container.querySelector('.right-content');
      expect(panel).not.toHaveClass('is-shown');
      act(() => {
        requestSoundPane();
      });
      expect(panel).toHaveClass('is-shown');
      expect(panel).not.toHaveClass('is-open');
      expect(window.localStorage.getItem('fluideq.soundPaneFolded')).toBe(
        'false',
      );
    } finally {
      resetSoundPaneForTesting();
    }
  });

  it('opens the sound panel over the page where it is a drawer', async () => {
    // jsdom has no `matchMedia`; here the window is narrow enough for the
    // panel to open over the page rather than stand beside it.
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query === SOUND_PANE_DRAWER_QUERY,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
    try {
      const { container } = render(<App />);
      await act(async () => Promise.resolve());
      const panel = container.querySelector('.right-content');
      expect(panel).not.toHaveClass('is-open');
      act(() => {
        requestSoundPane();
      });
      expect(panel).toHaveClass('is-open');
      expect(panel).toHaveClass('is-shown');
      // The column's own fold, for a wider window, is left as it was.
      expect(window.localStorage.getItem('fluideq.soundPaneFolded')).toBeNull();
    } finally {
      delete (window as unknown as { matchMedia?: unknown }).matchMedia;
    }
  });

  // This used to pin the transport the titlebar carried. There is one
  // transport in this app now — the card at the foot of the window — and the
  // row that stood here sent Windows media keys rather than driving anything
  // in FluidEQ: one press acted on whatever external application had last
  // claimed the key, which is a different thing from the play button beside
  // it and was never obvious from looking at them. Kept as the inverse
  // assertion so a second transport cannot quietly reappear.
  it('keeps no second transport in the titlebar', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());

    expect(container.querySelector('.window-titlebar__transport')).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: 'Play or pause, anywhere on this computer',
      }),
    ).toBeNull();
    expect(sendMediaTransport).not.toHaveBeenCalled();
  });

  it('changes and persists the interface language from the actions menu', async () => {
    render(<App />);
    await act(async () => Promise.resolve());

    fireEvent.click(screen.getByRole('button', { name: 'FluidEQ actions' }));
    fireEvent.click(screen.getByRole('menu', { name: 'Interface language' }));
    const spanish = screen.getByRole('menuitem', { name: 'Español' });

    // Match the browser's real pointer sequence. The parent menu listens to
    // pointerdown while Dropdown commits the value on click.
    fireEvent.pointerDown(spanish);
    await act(async () => {
      fireEvent.click(spanish);
    });

    expect(document.documentElement).toHaveAttribute('lang', 'es');
    expect(window.localStorage.getItem('fluideq.locale')).toBe('es');
    expect(
      screen.getByRole('button', { name: 'Acciones de FluidEQ' }),
    ).toBeVisible();
    expect(screen.getByText('Apoya el proyecto')).toBeVisible();
  });

  it('puts DSP beside EQ and remembers the selected tab', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    const tabs = screen.getAllByRole('tab');

    // The strip itself: seven places. The equaliser's five — bands, presets,
    // voicing, convolution, config — are pills inside the EQ page, which is
    // why DSP is top-level rather than mixed into the APO pages.
    //
    // DSP sits immediately after EQ, because the rack is the rest of the signal
    // chain the EQ tab starts: someone who has just set a curve reaches for the
    // compressor, not past Library and Karaoke to the end of the strip. That
    // is what this asserts, and it is unchanged. The Gaming Lab sits just
    // before EQ (Ivan, 2026-11-02: the Gaming tab left of EQ).
    //
    // Visualizers now opens the left strip and Online Media ends the right.
    // This build has no accounts, so Visualizers is absent; the remaining
    // destinations still surround the meter with DSP immediately after EQ.
    //
    // "Online Media" and not "Media": jsdom has no `matchMedia`, which
    // `useMediaQuery` reads as "not narrow", so this is the wide-window strip.
    expect(tabs.slice(0, 8).map((tab) => tab.textContent)).toEqual([
      'Share Audio',
      'Mic',
      'Gaming Lab',
      'EQ',
      'DSP',
      'Library',
      'Karaoke',
      'Online Media',
    ]);
    expect(screen.getByRole('tab', { name: 'DSP' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'DSP' }),
    ).not.toBeInTheDocument();

    const karaokeTab = screen.getByRole('tab', { name: 'Karaoke' });
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();
    karaokeTab.focus();
    expect(karaokeTab).toHaveFocus();
    await pressTab('Karaoke', 'karaoke');

    expect(karaokeTab).toHaveAttribute('aria-selected', 'true');
    // The stage's own row of actions; its big heading went with the K1
    // layout (2026-11-16).
    expect(
      screen.getByRole('toolbar', { name: 'Karaoke actions' }),
    ).toBeVisible();
    expect(container.querySelector('.karaoke-workspace')).toHaveClass(
      'is-empty',
    );
    expect(container.querySelector('.graph-wrapper')).toBeNull();
    await waitFor(() => {
      expect(window.localStorage.getItem('fluideq.workspaceTab')).toBe(
        'karaoke',
      );
    });
  });

  it('keeps response graph visibility independent for every workspace tab', async () => {
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ eq: false, presets: false, karaoke: true }),
    );
    const { container } = render(<App />);
    await act(async () => Promise.resolve());

    expect(container.querySelector('.graph-wrapper')).toBeNull();

    await pressTab('Karaoke', 'karaoke');
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();

    // Presets is a pill inside the EQ page now rather than a tab of its own,
    // so reaching it means going to that page first — which is the point of
    // the split, and changes nothing about what each of them remembers.
    fireEvent.click(screen.getByRole('tab', { name: 'EQ' }));
    expect(container.querySelector('.graph-wrapper')).toBeNull();

    await pressTab('Headphone corrections', 'presets');
    expect(container.querySelector('.graph-wrapper')).toBeNull();
    await act(async () => Promise.resolve());
  });

  it('opens EQ Bands and enables its closed visualizer when the gallery requests playback', async () => {
    jest.spyOn(accountConfig, 'isAccountConfigured').mockReturnValue(true);
    window.localStorage.setItem('fluideq.workspaceTab', 'presets');
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ eq: false, presets: false, community: false }),
    );
    setGraphContents('curves');
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Plus', 'community');
    expect(container.querySelector('.graph-wrapper')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play gallery scene' }));
    expect(screen.getByRole('tab', { name: 'EQ' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      container.querySelector('.workspace-tab-panel--eq'),
    ).toBeInTheDocument();
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();
    expect(getGraphWaveHidden()).toBe(false);
    await waitFor(() => {
      expect(window.localStorage.getItem('fluideq.workspaceTab')).toBe('eq');
      expect(
        JSON.parse(
          window.localStorage.getItem('fluideq.graphVisibilityByTab')!,
        ),
      ).toEqual({
        eq: true,
        presets: false,
        community: false,
      });
    });
  });

  it.each([
    ['karaoke', 'Karaoke'],
    ['library', 'Library'],
    ['community', 'Plus'],
  ] as const)(
    'keeps the hidden %s graph closed on Ctrl+S and Ctrl+F',
    async (page, label) => {
      jest.spyOn(accountConfig, 'isAccountConfigured').mockReturnValue(true);
      const { container } = render(<App />);
      await act(async () => Promise.resolve());
      await pressTab(label, page);
      fireEvent.keyDown(window, { key: 's', code: 'KeyS', ctrlKey: true });
      fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
      expect(container.querySelector('.graph-wrapper')).toBeNull();
      expect(setWindowFullScreen).not.toHaveBeenCalled();
    },
  );

  it('uses the media surface for its control and graph fullscreen for Ctrl+F', async () => {
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ karaoke: true }),
    );
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Karaoke', 'karaoke');

    // The stage's own row: the graph over it ends its row in the same icon
    // (`FullScreenToggles`, on every page's row since 2026-11-16), and that
    // one is the graph's full screen, not the media surface's.
    const stageRow = () =>
      within(screen.getByRole('toolbar', { name: 'Karaoke actions' }));
    fireEvent.click(
      stageRow().getByRole('button', { name: 'Enter full screen' }),
    );
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(getGraphView()).toBe('normal');
    fireEvent.click(
      stageRow().getByRole('button', { name: 'Exit full screen' }),
    );
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );

    setWindowFullScreen.mockClear();
    fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });

    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(setWindowFullScreen).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-app-full',
      'has-top-bar',
    );
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-media-full',
      'is-karaoke-full',
      'has-karaoke-graph',
    );
    expect(getGraphView()).toBe('fullscreen');
    expect(container.querySelector('.karaoke-workspace')).toHaveClass(
      'is-graph-overlay',
    );
    expect(
      screen.queryByRole('heading', {
        level: 2,
        name: 'A stage built around your music',
      }),
    ).not.toBeInTheDocument();
    // The way out is the last icon of the row over the picture, in the same
    // corner on every page (`FullScreenToggles`, 2026-11-16) — one of it,
    // with the stage's row and the graph's over each other — and the
    // window's own restore stays in the header the full screen keeps.
    expect(
      screen.getAllByRole('button', { name: 'Exit full screen' }),
    ).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Restore FluidEQ' }),
    ).toBeVisible();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
    expect(setWindowFullScreen).toHaveBeenCalledTimes(2);
    expect(container.querySelector('.app-workspace')).not.toHaveClass(
      'is-media-full',
      'is-karaoke-full',
    );
    expect(container.querySelector('.center-workspace')).not.toHaveClass(
      'is-graph-full',
    );
  });

  it("enables Gallery graph shortcuts only with that page's response graph", async () => {
    jest.spyOn(accountConfig, 'isAccountConfigured').mockReturnValue(true);
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ community: true }),
    );
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Plus', 'community');
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'f', ctrlKey: true });
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(container.querySelector('.center-workspace')).toHaveClass(
      'is-graph-full',
    );
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
    expect(container.querySelector('.graph-wrapper')).toBeInTheDocument();
  });

  it.each(['dialog', 'alertdialog'])(
    'stays in full screen when Escape closes a %s in front of the graph',
    async (role) => {
      const { container } = render(<App />);
      await act(async () => Promise.resolve());
      fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
      await waitFor(() =>
        expect(container.querySelector('.center-workspace')).toHaveClass(
          'is-graph-full',
        ),
      );
      setWindowFullScreen.mockClear();

      // A dialog that closes on the document, as the app's dialogs do. In the
      // running app its close lands before the window hears the key; a scripted
      // key runs every listener first, so this one leaves on the spot instead.
      const dialog = document.createElement('div');
      dialog.setAttribute('role', role);
      document.body.append(dialog);
      const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          dialog.remove();
        }
      };
      document.addEventListener('keydown', closeOnEscape);
      try {
        fireEvent.keyDown(document.body, { key: 'Escape', code: 'Escape' });
        expect(dialog).not.toBeInTheDocument();
        expect(container.querySelector('.center-workspace')).toHaveClass(
          'is-graph-full',
        );
        expect(setWindowFullScreen).not.toHaveBeenCalled();

        // With nothing in front, the same key leaves.
        fireEvent.keyDown(document.body, { key: 'Escape', code: 'Escape' });
        await waitFor(() =>
          expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
        );
        expect(container.querySelector('.center-workspace')).not.toHaveClass(
          'is-graph-full',
        );
      } finally {
        document.removeEventListener('keydown', closeOnEscape);
      }
    },
  );

  it('closes the top bar menu, not full screen, on Escape', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
    await waitFor(() =>
      expect(container.querySelector('.center-workspace')).toHaveClass(
        'is-graph-full',
      ),
    );
    setWindowFullScreen.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'FluidEQ actions' }));
    expect(
      container.querySelector('.workspace-header__menu'),
    ).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'Escape', code: 'Escape' });

    await waitFor(() =>
      expect(
        container.querySelector('.workspace-header__menu'),
      ).not.toBeInTheDocument(),
    );
    expect(container.querySelector('.center-workspace')).toHaveClass(
      'is-graph-full',
    );
    expect(setWindowFullScreen).not.toHaveBeenCalled();
  });

  it.each([
    ['karaoke', 'Karaoke', '.karaoke-workspace'],
    ['library', 'Library', '.library-workspace'],
  ] as const)(
    // The page you are on, not what is playing (94309b22e, Ivan 2026-11-16:
    // "depending on where I click, I want to see that view, not whatever is
    // playing"): it used to be the other way round, the player that played
    // last taking the graph's backdrop over Online Media's own video.
    'opens the graph over Online Media’s video while %s plays',
    async (owner, tabName, ownerSelector) => {
      window.localStorage.setItem(
        'fluideq.graphVisibilityByTab',
        JSON.stringify({ video: true }),
      );
      const { container } = render(<App />);
      await act(async () => Promise.resolve());
      await pressTab(tabName, owner);
      act(() => claimPlayback(owner));
      await pressTab('Online Media', 'video');

      fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
      await waitFor(() =>
        expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
      );

      await waitFor(() =>
        expect(container.querySelector('.video-browser')).toHaveClass(
          'is-playback-backdrop',
        ),
      );
      expect(container.querySelector('.video-browser')).not.toHaveClass(
        'is-hidden',
      );
      // The player that plays stays where it is, under nothing.
      const playing = container.querySelector(ownerSelector);
      expect(
        playing?.classList.contains(
          owner === 'karaoke' ? 'is-graph-overlay' : 'is-playback-backdrop',
        ) ?? false,
      ).toBe(false);

      fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
      await waitFor(() =>
        expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
      );
    },
  );

  it('restores a Library graph fullscreen double-click that passes through the graph', async () => {
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ library: true }),
    );
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Library', 'library');
    act(() => claimPlayback('library'));

    fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
    await waitFor(() =>
      expect(container.querySelector('.center-workspace')).toHaveClass(
        'is-graph-full',
      ),
    );

    const librarySurface = container.querySelector('.library-workspace');
    expect(librarySurface).not.toBeNull();
    fireEvent.doubleClick(librarySurface as HTMLElement);

    await waitFor(() =>
      expect(container.querySelector('.center-workspace')).not.toHaveClass(
        'is-graph-full',
      ),
    );
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
  });

  // The graph's Expanded view, which Ctrl+S used to enter, was taken out
  // (1b16af574): full screen is the one graph mode a tab change leaves.
  it('exits graph fullscreen when the workspace tab changes', async () => {
    window.localStorage.setItem(
      'fluideq.graphVisibilityByTab',
      JSON.stringify({ video: true }),
    );
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Online Media', 'video');
    act(() => claimPlayback('media'));

    fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true });
    await waitFor(() =>
      expect(container.querySelector('.center-workspace')).toHaveClass(
        'is-graph-full',
      ),
    );

    await pressTab('Library', 'library');
    await waitFor(() =>
      expect(container.querySelector('.center-workspace')).not.toHaveClass(
        'is-graph-full',
      ),
    );
    await waitFor(() => expect(setWindowFullScreen).toHaveBeenCalledTimes(2));
  });

  /**
   * This used to assert the opposite for the three playback tabs — that a
   * Karaoke full screen was KEPT when Library or Online Media was selected —
   * because the state behind it was one boolean that could not say which
   * surface owned the window. What that produced on screen was a Library page
   * with no titlebar and its floating controls piled on top of each other,
   * reported as "it stays in full screen and it should not". Full screen now
   * belongs to the surface that entered it, and any navigation leaves it,
   * which is the rule the graph modes already had.
   */
  it('leaves player fullscreen whenever the workspace tab changes', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Karaoke', 'karaoke');
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }));
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );

    setWindowFullScreen.mockClear();
    await pressTab('Library', 'library');
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
    expect(container.querySelector('.app-workspace')).not.toHaveClass(
      'is-app-full',
    );

    // The other playback tab, and a tab outside the group entirely: the owner
    // is compared to the open tab, not to a list of tabs, so both leave.
    setWindowFullScreen.mockClear();
    await pressTab('Karaoke', 'karaoke');
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }));
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    await pressTab('Online Media', 'video');
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );

    setWindowFullScreen.mockClear();
    await pressTab('Karaoke', 'karaoke');
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }));
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    await pressTab('DSP', 'dsp');
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
  });

  it('promotes an Online Media HTML-fullscreen request to the shared app surface', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Online Media', 'video');

    const view = container.querySelector('webview');
    if (!view) {
      throw new Error('Online Media did not mount its webview');
    }
    const executeJavaScript = jest.fn(async () => undefined);
    Object.defineProperty(view, 'executeJavaScript', {
      configurable: true,
      value: executeJavaScript,
    });

    fireEvent(view as HTMLElement, new Event('enter-html-full-screen'));

    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(executeJavaScript).toHaveBeenCalled();
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-app-full',
      'is-media-full',
    );
    expect(container.querySelector('.video-browser')).toHaveClass(
      'is-fullscreen',
    );
  });

  // Ivan, 2026-09-29: YouTube's full-screen press "cancels the action". The
  // app takes the window full screen for YouTube's request and then takes
  // YouTube's player out of its own full screen; that second step must not
  // end the first, a Plus visualizer on the graph or not.
  it('keeps the app full screen when YouTube lets go of its own, with a Plus visualizer on the graph', async () => {
    window.localStorage.setItem('fluideq-graph-style', 'premium:aurora');
    window.localStorage.setItem('fluideq.sceneTintMode', 'cover');
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Online Media', 'video');

    const view = container.querySelector('webview');
    if (!view) {
      throw new Error('Online Media did not mount its webview');
    }
    Object.defineProperty(view, 'executeJavaScript', {
      configurable: true,
      value: jest.fn(async () => undefined),
    });

    fireEvent(view as HTMLElement, new Event('enter-html-full-screen'));
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    // The window says it is full screen, as it does once main has made it
    // so, and YouTube's own full screen ends behind it.
    act(() =>
      announceWindowState?.({ isMaximized: false, isFullScreen: true }),
    );
    fireEvent(view as HTMLElement, new Event('leave-html-full-screen'));
    await act(async () => Promise.resolve());

    expect(setWindowFullScreen).not.toHaveBeenCalledWith(false);
    const workspace = container.querySelector('.app-workspace');
    expect(workspace).toHaveClass('is-app-full', 'is-media-full');

    // POSITIVE CONTROL: the window itself leaving full screen does end the
    // app's, which is what the window used to do when YouTube's ended.
    act(() =>
      announceWindowState?.({ isMaximized: false, isFullScreen: false }),
    );
    await waitFor(() => expect(workspace).not.toHaveClass('is-app-full'));
  });

  // A double-click on the film is the film's own full screen, never the
  // graph's (Ivan, 2026-11-15: "when I double click the YouTube video it
  // shows the graphs always, even if it is off, and it turns it on").
  it('turns a guest video double-click into the video’s own full screen', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Online Media', 'video');
    act(() => claimPlayback('media'));

    const view = container.querySelector('webview');
    if (!view) {
      throw new Error('Online Media did not mount its webview');
    }
    const request = new Event('ipc-message');
    Object.defineProperty(request, 'channel', {
      value: VIDEO_GRAPH_FULLSCREEN_REQUEST,
    });
    fireEvent(view as HTMLElement, request);

    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-app-full',
      'is-media-full',
    );
    expect(container.querySelector('.video-browser')).toHaveClass(
      'is-fullscreen',
    );
    // The graph is neither switched on nor taken full screen over the film.
    expect(container.querySelector('.center-workspace')).not.toHaveClass(
      'is-graph-full',
    );
    expect(container.querySelector('.video-browser')).not.toHaveClass(
      'is-playback-backdrop',
    );

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
  });

  it.each([
    ['karaoke', 'Karaoke'],
    ['dsp', 'DSP'],
    ['not-a-workspace-tab', 'EQ'],
  ])('restores stored tab %s as %s', async (stored, selected) => {
    window.localStorage.setItem('fluideq.workspaceTab', stored);
    render(<App />);
    await act(async () => Promise.resolve());

    expect(screen.getByRole('tab', { name: selected })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  /**
   * The window is the authority on whether it is full screen.
   *
   * The app used to hold its own copy of that fact and believe the window
   * only while one of its requests was in flight — so a window left full
   * screen by a renderer reload, or by any route the app had not asked for,
   * kept its size while the app drew the windowed layout in it. The first
   * full-screen press then only put the two back in step, which read as a
   * press that did nothing.
   */
  it('takes an unclaimed full-screen window back out on start-up', async () => {
    windowStateOnLoad = { isMaximized: false, isFullScreen: true };
    const { container } = render(<App />);
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(false),
    );
    expect(container.querySelector('.app-workspace')).not.toHaveClass(
      'is-app-full',
    );
  });

  it('drops the media surface when the window reports it left full screen', async () => {
    const { container } = render(<App />);
    await act(async () => Promise.resolve());
    await pressTab('Karaoke', 'karaoke');
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }));
    await waitFor(() =>
      expect(setWindowFullScreen).toHaveBeenLastCalledWith(true),
    );
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-app-full',
    );

    // A window in full screen it asked for is not touched.
    setWindowFullScreen.mockClear();
    act(() => {
      announceWindowState?.({ isMaximized: false, isFullScreen: true });
    });
    expect(setWindowFullScreen).not.toHaveBeenCalled();
    expect(container.querySelector('.app-workspace')).toHaveClass(
      'is-app-full',
    );

    // Taken out by a route the app never saw — F11, the system menu.
    act(() => {
      announceWindowState?.({ isMaximized: false, isFullScreen: false });
    });
    expect(container.querySelector('.app-workspace')).not.toHaveClass(
      'is-app-full',
    );
  });

  it('puts the acknowledgement in front of the workspace on a fresh profile', async () => {
    // The one test here that does not clear the gate first. Everything above
    // asserts the app is usable; this asserts that on a machine that has never
    // seen the disclaimer, it is not — which is the whole point of mounting it.
    window.localStorage.removeItem(DISCLAIMER_ACCEPTED_KEY);
    render(<App />);
    await act(async () => Promise.resolve());

    const gate = screen.getByRole('alertdialog');
    expect(gate).toHaveAttribute('aria-modal', 'true');
    expect(gate).toContainElement(document.activeElement as HTMLElement);
  });
});

/**
 * The blocking prerequisite banner used to pick its Equalizer APO/FluidEQ
 * Engine variant straight from the error code — right for the two codes that
 * name their own engine, wrong for `CONFIG_NOT_FOUND`, which is about the
 * config file the *chosen* engine reads and says nothing about which engine
 * that is. A `CONFIG_NOT_FOUND` on a machine running the FluidEQ Engine still
 * showed Equalizer APO's title, its credit line and its installer.
 *
 * Exercised as a pure function rather than through a full `<App />` render:
 * every one of these three IPC round trips in the test harness never
 * resolves (the mocked bridge above never replies), so `engineStatus` and
 * `globalError` never populate in that environment — there is nothing this
 * derivation could observe by mounting the whole tree that it cannot observe
 * by being called directly with the status it would have received.
 */
describe('prereqBannerEngine', () => {
  const engineStatus = (
    engine: IAudioEngineStatus['engine'],
  ): IAudioEngineStatus => ({
    engine,
    apo: { installed: true },
    fluid: { installed: true, endpoints: [] },
    fluidSupported: true,
    fluidUpdateReady: false,
  });

  it('always shows the FluidEQ Engine when it is the one reported missing', () => {
    expect(
      prereqBannerEngine(
        ErrorCode.FLUID_ENGINE_NOT_INSTALLED,
        engineStatus('apo'),
      ),
    ).toBe('fluid');
  });

  it('always shows Equalizer APO when it is the one reported missing', () => {
    expect(
      prereqBannerEngine(
        ErrorCode.EQUALIZER_APO_NOT_INSTALLED,
        engineStatus('fluid'),
      ),
    ).toBe('apo');
  });

  it('follows the running engine for a missing config file', () => {
    expect(
      prereqBannerEngine(ErrorCode.CONFIG_NOT_FOUND, engineStatus('fluid')),
    ).toBe('fluid');
    expect(
      prereqBannerEngine(ErrorCode.CONFIG_NOT_FOUND, engineStatus('apo')),
    ).toBe('apo');
    expect(prereqBannerEngine(ErrorCode.CONFIG_NOT_FOUND, undefined)).toBe(
      'apo',
    );
  });
});

/**
 * Applying an engine choice used to read the window's cached status, which
 * reported Equalizer APO as absent on every machine running the FluidEQ
 * Engine — so switching back re-ran Equalizer APO's installer and asked for a
 * reboot on a machine that already had it. The handler now re-reads the
 * status and feeds it to this, so the rule itself is what is tested.
 */
describe('engineInstallsNeeded', () => {
  const status = (apo: boolean, fluid: boolean): IAudioEngineStatus => ({
    engine: 'fluid',
    apo: { installed: apo },
    fluid: { installed: fluid, endpoints: [] },
    fluidSupported: true,
    fluidUpdateReady: false,
  });

  it('installs nothing when the chosen engine is already installed', () => {
    expect(engineInstallsNeeded('apo', status(true, true))).toEqual({
      apo: false,
      fluid: false,
    });
    expect(engineInstallsNeeded('fluid', status(true, true))).toEqual({
      apo: false,
      fluid: false,
    });
  });

  it('installs only the engine being switched to', () => {
    expect(engineInstallsNeeded('apo', status(false, false))).toEqual({
      apo: true,
      fluid: false,
    });
    expect(engineInstallsNeeded('fluid', status(false, false))).toEqual({
      apo: false,
      fluid: true,
    });
  });

  it('installs nothing when the status could not be read', () => {
    expect(engineInstallsNeeded('apo', undefined)).toEqual({
      apo: false,
      fluid: false,
    });
  });
});
