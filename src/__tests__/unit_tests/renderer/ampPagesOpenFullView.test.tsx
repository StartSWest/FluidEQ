/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A control in the amp that leads to a page opens the full window on that
 * page (Ivan, 2026-11-28: "make sure options on amp open full view; for
 * example the album/song in Auto EQ, there is a pill there that takes to the
 * preset but is not doing").
 *
 * Auto EQ's song card named the preset playing as a press that, in the amp,
 * only switched the tab behind the amp: the shell selected the EQ page and
 * never left the amp. Every ask for a page now goes through the amp's own way
 * out — the page loaded, chosen, then the window back to the full app — and
 * in the full window it only selects the page, as it always did.
 */

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import type { TranslationKey } from 'common/i18n';
import type { TWindowMode } from 'common/windowMode';
import type { ISongSoundNow } from 'renderer/audio/songSoundSession';
import { requestAutoEqOpen } from 'renderer/eq/autoEq/autoEqOpen';
import AutoEqNowPlaying from 'renderer/eq/autoEq/AutoEqNowPlaying';
import { takeEqPresetToShow, useEqPresetToShow } from 'renderer/eq/eqLayerTab';
import openPresetTab from 'renderer/eq/openPresetTab';
import { openPresetEditPage } from 'renderer/eq/ownPresets/presetEditPages';
import {
  type ITopicPreset,
  startPresetTopic,
} from 'renderer/forum/presetTopic';
import { openGamingLab } from 'renderer/games/gamingLabEvents';
import { setGraphCardTab, useGraphCardTab } from 'renderer/graph/graphCardTab';
import useShellPageRequests from 'renderer/shell/useShellPageRequests';
import { openSmartEq } from 'renderer/soundChat/smartEqOpen';
import { getGraphView, setGraphView } from 'renderer/utils/graphStyle';
import type { TWorkspaceTab } from 'renderer/workspaceTabs';

jest.mock('renderer/utils/I18nContext', () => ({
  ...jest.requireActual('renderer/utils/I18nContext'),
  useTranslation: () => ({
    locale: 'en',
    t: (key: TranslationKey, vars?: Record<string, string | number>) =>
      jest.requireActual('common/i18n').translate('en', key, vars),
  }),
}));

// What happened, in the order it happened: the page loaded, the page
// chosen, the window's mode asked for.
const mockSteps: string[] = [];
const mockLoads: Array<() => void> = [];
jest.mock('renderer/workspacePages', () => ({
  preloadTab: (tab: string) =>
    new Promise<void>((resolve) => {
      mockSteps.push(`load ${tab}`);
      mockLoads.push(resolve);
    }),
}));
jest.mock('renderer/player/windowModeStore', () => ({
  setWindowMode: (mode: string) => {
    mockSteps.push(`window ${mode}`);
    return Promise.resolve();
  },
}));
const mockCompose = jest.fn();
jest.mock('renderer/forum/forumStore', () => ({
  startComposeIn: (board: string) => mockCompose(board),
}));

const mine: ITopicPreset = { name: 'Mine', code: 'FQP1.abcdefgh' };

const select = (tab: TWorkspaceTab) => {
  mockSteps.push(`select ${tab}`);
};

const mountShell = (
  windowMode: TWindowMode,
  lastEqTab: TWorkspaceTab = 'eq',
  activeWorkspaceTab: TWorkspaceTab = 'eq',
) =>
  renderHook(() =>
    useShellPageRequests({
      windowMode,
      selectTopWorkspaceTab: select,
      lastEqTab,
      showGraphOn: (tab) => mockSteps.push(`graph ${tab}`),
      activeWorkspaceTab,
    }),
  );

/** Every page asked for has arrived; what follows a load runs. */
const finishLoading = async () => {
  await act(async () => {
    mockLoads.splice(0).forEach((resolve) => resolve());
    // `preloadTab(...).catch(...).finally(...)`: three hops to the end.
    for (let hop = 0; hop < 4; hop += 1) {
      // eslint-disable-next-line no-await-in-loop -- each hop is one microtask turn
      await Promise.resolve();
    }
  });
};

const songNow: ISongSoundNow = {
  identity: {
    key: 'k',
    title: 'Neon Lights',
    artist: 'Demi',
    source: 'library',
  },
  isPlaying: true,
  owner: 'album',
  presetId: 'movie',
  albumTitle: 'Unbroken',
  canSave: false,
  isChanged: false,
};

/** The card's tab and the preset it will open on, as the DSP page reads them. */
const PresetsAsk = () => (
  <output>
    {useGraphCardTab('dsp')}:{useEqPresetToShow() ?? 'nothing'}
  </output>
);

const pressThePreset = () => {
  render(
    <>
      <AutoEqNowPlaying now={songNow} onShowPreset={openPresetTab} />
      <PresetsAsk />
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: /Movie/ }));
};

beforeEach(() => {
  mockSteps.length = 0;
  mockLoads.length = 0;
  mockCompose.mockClear();
  setGraphCardTab('dsp', 'graph');
  setGraphView('fullscreen');
  takeEqPresetToShow();
});

describe('Auto EQ’s preset pill in the amp', () => {
  it('opens the full window on the Preset tab, with that preset on it', async () => {
    mountShell('player');
    pressThePreset();
    // The card is asked for its Preset tab and the preset at once, and holds
    // them until it is on screen: the DSP page's, with its graph on.
    expect(screen.getByRole('status')).toHaveTextContent('preset:movie');
    // The amp stays until the page has loaded, so the app never comes back
    // on the page it was left on and then changes.
    expect(mockSteps).toEqual(['graph dsp', 'load dsp']);
    await finishLoading();
    expect(mockSteps).toEqual([
      'graph dsp',
      'load dsp',
      'select dsp',
      'window app',
    ]);
    expect(screen.getByRole('status')).toHaveTextContent('preset:movie');
  });

  it('POSITIVE CONTROL: in the full window it selects the page and stays', async () => {
    mountShell('app');
    pressThePreset();
    await finishLoading();
    expect(mockSteps).toEqual(['graph dsp', 'select dsp']);
    // Out of full screen, where the card has no tabs.
    expect(getGraphView()).toBe('normal');
    expect(screen.getByRole('status')).toHaveTextContent('preset:movie');
  });
});

describe('every page asked for from the amp', () => {
  it.each<[string, () => void, TWorkspaceTab]>([
    ['a preset’s rack', () => openPresetEditPage('dsp'), 'dsp'],
    ['the Gaming Lab', openGamingLab, 'games'],
    [
      'the Forum, on a preset’s topic',
      () => startPresetTopic(mine, 'body'),
      'forum',
    ],
  ])('opens the full window on %s', async (_name, ask, tab) => {
    mountShell('player');
    act(ask);
    await finishLoading();
    expect(mockSteps).toEqual([`load ${tab}`, `select ${tab}`, 'window app']);
  });

  it('writes the Forum’s topic before the Forum opens', async () => {
    mountShell('player');
    act(() => startPresetTopic(mine, 'body'));
    expect(mockCompose).toHaveBeenCalledTimes(1);
    await finishLoading();
    expect(mockSteps).toContain('window app');
  });

  it('keeps Auto EQ itself in the amp, which opens its own panel', async () => {
    mountShell('player');
    act(() => requestAutoEqOpen());
    await finishLoading();
    expect(mockSteps).toEqual([]);
  });

  it('brings Tune with AI out beside the Library asked for there', async () => {
    mountShell('app', 'eq', 'library');
    act(openSmartEq);
    await finishLoading();
    expect(mockSteps).toEqual(['select library']);
  });

  it('brings it out beside the DSP page from any other', async () => {
    mountShell('app', 'eq', 'karaoke');
    act(openSmartEq);
    await finishLoading();
    expect(mockSteps).toEqual(['select dsp']);
  });

  it('opens Auto EQ on the page in front, in its own card', async () => {
    mountShell('app', 'eq', 'library');
    act(() => requestAutoEqOpen());
    await finishLoading();
    // The Library's own graph card, on Your EQ: no page is left.
    expect(mockSteps).toEqual(['graph library']);
    const { result } = renderHook(() => useGraphCardTab('library'));
    expect(result.current).toBe('bands');
  });

  it('opens Auto EQ on the EQ page when that is the page in front', async () => {
    // The control: the EQ page has Auto EQ in its own tools.
    mountShell('app', 'eq', 'eq');
    act(() => requestAutoEqOpen());
    await finishLoading();
    expect(mockSteps).toEqual(['select eq']);
  });

  it('opens the amp’s own page buttons where they lead', async () => {
    const { result } = mountShell('player', 'presets');
    act(() => result.current('eq'));
    await finishLoading();
    act(() => result.current('plus'));
    await finishLoading();
    act(() => result.current('library'));
    await finishLoading();
    expect(mockSteps).toEqual([
      'load presets',
      'select presets',
      'window app',
      'load community',
      'select community',
      'window app',
      'load library',
      'select library',
      'window app',
    ]);
  });
});
