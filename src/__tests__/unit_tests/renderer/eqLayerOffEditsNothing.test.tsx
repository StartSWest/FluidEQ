/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The EQ layer switched off from its chip: its bands stay where they are and
 * edit nothing until it is back on — and nothing else on the page goes with
 * them.
 *
 * Two faults, both behind a stylesheet that jsdom cannot apply. The bands
 * were held still by `pointer-events: none` alone, so every slider and every
 * handle on the graph stayed a tab stop that moved its band from the
 * keyboard. And the rule dimmed and froze the whole row, the Tone's Bass, Mid
 * and Treble and the two cuts with it — a layer and a setting of their own,
 * still playing. The page's markup is read here, and the compiled stylesheet
 * is held against it.
 *
 * Mounted as the window mounts it: the whole shell with the real Bands page,
 * main answering the one request that takes the page past its spinner.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import ChannelEnum from 'common/channels';
import { getDefaultState, TApoLayer } from 'common/constants';
import { DISCLAIMER_ACCEPTED_KEY, buildAcceptance } from 'common/disclaimer';
import App from 'renderer/App';
import { setEqLayerTab } from 'renderer/eq/eqLayerTab';
import { setGraphView } from 'renderer/utils/graphViewSettings';
import { compileStylesheet, styleRules } from '__tests__/utils/stylesheetRules';

const DIMMING = styleRules(compileStylesheet('GraphTheme.scss')).filter(
  ({ selectors, declarations }) =>
    declarations.has('opacity') &&
    selectors.some((selector) => selector.includes('is-eq-bypassed')),
);
/** Dimmed by a rule on it or on anything it sits in: opacity carries down. */
const isDimmed = (element: Element | null): boolean =>
  element !== null &&
  (DIMMING.some(({ selectors }) =>
    selectors.some((selector) => element.matches(selector)),
  ) ||
    isDimmed(element.parentElement));

type TListener = (...args: unknown[]) => void;

/** Every request the window sent, by channel, with its arguments. */
let sent: { channel: string; args: unknown[] }[] = [];

/** Main, answering the state request as its handler does, and nothing else. */
const installMain = (bypassed: TApoLayer[]) => {
  sent = [];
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
        sendMessage: (channel: string, args: unknown[], id?: unknown) => {
          sent.push({ channel, args });
          if (channel !== ChannelEnum.GET_STATE) {
            return;
          }
          Promise.resolve().then(() =>
            (listeners.get(channel) ?? []).forEach((listener) =>
              listener({ result: { ...getDefaultState(), bypassed } }, id),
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

/** The shell, with the state answered and the Bands page past its spinner. */
const renderShell = async (bypassed: TApoLayer[]) => {
  installMain(bypassed);
  const rendered = render(<App />);
  await act(async () => Promise.resolve());
  await act(async () => Promise.resolve());
  // The page's own tab row: the Bands page has no title heading since its
  // title row went (2026-11-16), and the row is drawn only past the spinner.
  screen.getByRole('tablist', { name: 'EQ layers' });
  const part = (selector: string) => {
    const element = rendered.container.querySelector(selector);
    if (!element) {
      throw new Error(`the Bands page drew no ${selector}`);
    }
    return element;
  };
  return {
    labels: part('.eq-band-labels'),
    rail: part('.bands-rail'),
    handles: Array.from(
      rendered.container.querySelectorAll('.graph-edit-point'),
    ),
    /**
     * The Tone and its cuts, on a tab of their own beside Your EQ's since
     * 2026-11-16: pressed open, as somebody would.
     */
    openTone: async () => {
      await act(async () => {
        fireEvent.click(screen.getByRole('tab', { name: /Tone/ }));
      });
      return part('.eq-flat-editor--tone');
    },
  };
};

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem(
    DISCLAIMER_ACCEPTED_KEY,
    JSON.stringify(buildAcceptance('1.2.0', 'en')),
  );
  // The bands' readouts on, which a fresh install hides.
  window.localStorage.setItem('fluideq.graphBandLabelsHidden.normal', 'false');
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
  // The open tab is remembered past the storage being cleared, in the store.
  setEqLayerTab('bands');
});

it('spends a key on a switched-off band on switching the EQ back on, never on the band', async () => {
  const { rail } = await renderShell(['eq']);
  // Not inert any more (Ivan, 2026-12-02: "if user clicks it enables it"):
  // the row takes the press, and the press wakes the layer instead.
  expect(rail).not.toHaveAttribute('inert');
  const slider = rail.querySelector<HTMLInputElement>('input[type="range"]');
  if (!slider) {
    throw new Error('the Bands page drew no band slider');
  }
  const before = slider.value;
  const edits = () =>
    sent.filter(({ channel }) => channel !== ChannelEnum.GET_STATE);
  const quietBefore = edits().length;
  await act(async () => {
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
  });
  expect(slider.value).toBe(before);
  const after = edits().slice(quietBefore);
  expect(after).toEqual([
    { channel: ChannelEnum.SET_LAYER_BYPASS, args: ['eq', false] },
  ]);
  // Tab still passes through, so the keyboard can leave the row.
  await act(async () => {
    fireEvent.keyDown(slider, { key: 'Tab' });
  });
  expect(edits().slice(quietBefore)).toHaveLength(1);
});

it('draws the switched-off bands quiet, on the graph and in the row', async () => {
  const { rail, handles, labels } = await renderShell(['eq']);
  // Their readouts on the graph go quiet with them.
  expect(isDimmed(labels)).toBe(true);
  expect(handles.length).toBeGreaterThan(0);
  handles.forEach((handle) => {
    expect(handle).toHaveAttribute('tabindex', '-1');
    expect(handle).toHaveAttribute('aria-disabled', 'true');
  });
  expect(isDimmed(rail)).toBe(true);
});

it('leaves the Tone and the cuts on their tab live and undimmed', async () => {
  const { openTone } = await renderShell(['eq']);
  const tone = await openTone();
  expect(tone.closest('[inert]')).toBeNull();
  expect(isDimmed(tone)).toBe(false);
  // Every dial on it still turns.
  const dials = Array.from(tone.querySelectorAll('input[type="range"]'));
  // The two cuts, Bass, Mid, Treble and Tilt.
  expect(dials.length).toBe(6);
  dials.forEach((dial) => expect(dial).toBeEnabled());
});

it('leaves the bands on the keyboard while the EQ is on (positive control)', async () => {
  const { rail, handles, labels } = await renderShell([]);
  expect(rail).not.toHaveAttribute('inert');
  expect(isDimmed(labels)).toBe(false);
  expect(handles.length).toBeGreaterThan(0);
  handles.forEach((handle) => expect(handle).toHaveAttribute('tabindex', '0'));
  expect(isDimmed(rail)).toBe(false);
});
