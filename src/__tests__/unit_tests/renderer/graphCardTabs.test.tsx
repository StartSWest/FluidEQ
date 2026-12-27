/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The graph's card under a page carries tabs along its top (Ivan,
 * 2026-12-09: "on top we add those tabs, first one is graph, the others are
 * the ones on the main page to show dsp or bands on any page alongside the
 * graph"): Graph, then the EQ page's Your EQ, Preset and Tone, each opening
 * that tab's own page in the card in the graph's place.
 *
 * Mounted as the window mounts it — the whole shell, opened on the DSP page
 * with its graph switched on — so what is read is the card the window draws,
 * with main answering the one request that takes the EQ past its spinner.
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
import ChannelEnum from 'common/channels';
import { getDefaultState } from 'common/constants';
import { DISCLAIMER_ACCEPTED_KEY, buildAcceptance } from 'common/disclaimer';
import App from 'renderer/App';
import { setEqLayerTab } from 'renderer/eq/eqLayerTab';
import { setGraphCardTab } from 'renderer/graph/graphCardTab';
import { GRAPH_VISIBILITY_BY_TAB_KEY } from 'renderer/shell/workspaceGroups';
import { setGraphView } from 'renderer/utils/graphViewSettings';
import { WORKSPACE_TAB_KEY } from 'renderer/workspaceTabs';

type TListener = (...args: unknown[]) => void;

/** Main, answering the state request as its handler does, and nothing else. */
const installMain = () => {
  const listeners = new Map<string, TListener[]>();
  const subscribe = (channel: string, listener: TListener) => {
    listeners.set(channel, [...(listeners.get(channel) ?? []), listener]);
    return () => {
      listeners.set(
        channel,
        (listeners.get(channel) ?? []).filter((each) => each !== listener),
      );
    };
  };
  Object.defineProperty(window, 'electron', {
    configurable: true,
    get: () => ({
      platform: 'win32',
      ipcRenderer: {
        sendMessage: (channel: string, _args: unknown[], id?: unknown) => {
          if (channel !== ChannelEnum.GET_STATE) {
            return;
          }
          Promise.resolve().then(() =>
            (listeners.get(channel) ?? []).forEach((listener) =>
              listener({ result: getDefaultState() }, id),
            ),
          );
        },
        on: subscribe,
        getSecondOutputs: async () => undefined,
        onSecondOutputs: (listener: () => void) =>
          subscribe('second-outputs-state', listener),
        removeListener: () => {},
        getWindowState: async () => ({
          mode: 'app',
          isMaximized: false,
          isFullScreen: false,
        }),
        setWindowFullScreen: async (next: boolean) => next,
        minimizeWindow: async () => {},
        toggleMaximizeWindow: async () => false,
        closeWindow: async () => {},
      },
    }),
  });
};

/** The shell on the DSP page, its graph on, the state answered. */
const renderOnDspPage = async () => {
  installMain();
  const rendered = render(<App />);
  await act(async () => Promise.resolve());
  await act(async () => Promise.resolve());
  const card = () => {
    const element = rendered.container.querySelector(
      '.center-workspace > .graph-wrapper',
    );
    if (!(element instanceof HTMLElement)) {
      throw new Error('the DSP page drew no graph card');
    }
    return element;
  };
  return { card, row: () => within(card()).getByRole('tablist') };
};

// The first case loads the whole window, over five seconds with the PC busy.
jest.setTimeout(30_000);

const pressTab = async (name: RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name }));
  });
};

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(
    DISCLAIMER_ACCEPTED_KEY,
    JSON.stringify(buildAcceptance('1.2.0', 'en')),
  );
  window.localStorage.setItem(WORKSPACE_TAB_KEY, 'dsp');
  window.localStorage.setItem(
    GRAPH_VISIBILITY_BY_TAB_KEY,
    JSON.stringify({ dsp: true }),
  );
  setGraphView('normal');
  // The graph draws its curves in with a dash the length of the path, and
  // jsdom has no geometry to measure one with.
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: () => 100,
  });
});

afterEach(async () => {
  await act(async () => {
    cleanup();
  });
  setGraphView('normal');
  // Both choices are remembered past the storage being cleared, in a store.
  setGraphCardTab('dsp', 'graph');
  setEqLayerTab('bands');
});

it('puts Graph and the EQ page’s three tabs along the top of the graph card, the graph open', async () => {
  const { card, row } = await renderOnDspPage();
  const tabs = within(row()).getAllByRole('tab');
  expect(tabs.map((tab) => tab.textContent)).toEqual([
    'Graph',
    // Your EQ with its band count, Preset with the playing preset's name.
    expect.stringMatching(/^Your EQ\d+$/),
    expect.stringMatching(/^Preset.+/),
    'Tone',
  ]);
  expect(within(row()).getByRole('tab', { name: 'Graph' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  // The row stands first in the card, over the graph's own plot and its
  // View menu, which are all still there.
  expect(card().firstElementChild).toContainElement(row());
  expect(card()).toHaveClass('has-card-head');
  expect(card().querySelector('.graph-plot')).not.toBeNull();
  expect(
    within(card()).getByRole('button', { name: /View/ }),
  ).toBeInTheDocument();
});

it('opens Your EQ in the card in the graph’s place, with the EQ page’s own sliders and tools', async () => {
  const { card } = await renderOnDspPage();
  await pressTab(/^Your EQ/);
  expect(card()).toHaveClass('graph-card-panel');
  // The graph gave its place up: no plot, while the card stays where it was.
  expect(card().querySelector('.graph-plot')).toBeNull();
  const panel = within(card()).getByRole('tabpanel');
  expect(panel.querySelectorAll('.bands-rail input[type="range"]').length).toBe(
    Object.keys(getDefaultState().filters).length,
  );
  // The row keeps its four tabs and gains the open tab's tools.
  expect(within(card()).getAllByRole('tab')).toHaveLength(4);
  expect(
    within(card()).getByRole('button', { name: 'Add EQ band' }),
  ).toBeInTheDocument();
});

it('opens the Tone’s dials and the preset browser, and Graph brings the graph back', async () => {
  const { card } = await renderOnDspPage();
  await pressTab(/^Tone/);
  // The two cuts, Bass, Mid, Treble and Tilt.
  expect(
    within(card())
      .getByRole('tabpanel')
      .querySelectorAll('input[type="range"]'),
  ).toHaveLength(6);
  await pressTab(/^Preset/);
  expect(
    within(card()).getByRole('searchbox', { name: 'Search presets' }),
  ).toBeInTheDocument();
  await pressTab(/^Graph/);
  expect(card()).not.toHaveClass('graph-card-panel');
  expect(card().querySelector('.graph-plot')).not.toBeNull();
});

it('remembers the card’s tab per page, and leaves the EQ page’s own tab alone', async () => {
  await renderOnDspPage();
  await pressTab(/^Preset/);
  expect(window.localStorage.getItem('fluideq.graphCardTab.dsp')).toBe(
    'preset',
  );
  // The EQ page's row is its own choice: opening a tab in the card does not
  // move it (positive control below, where the EQ page's tab is moved).
  expect(window.localStorage.getItem('fluideq.eqLayerTab')).toBeNull();
  await act(async () => {
    setEqLayerTab('tone');
  });
  expect(window.localStorage.getItem('fluideq.eqLayerTab')).toBe('tone');
  expect(window.localStorage.getItem('fluideq.graphCardTab.dsp')).toBe(
    'preset',
  );
});
