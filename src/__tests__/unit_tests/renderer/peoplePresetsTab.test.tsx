/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Featured and Community in the Preset tab (Ivan, 2026-11-30, "A"): two
 * groups under From people, tiles like every preset's, and a press that
 * tries a shared preset live. Nothing plays or saves until Add, except that
 * try, which must put the listener's sound back: on leaving From people, on
 * leaving the tab, on a second press — and never over something the
 * listener chose meanwhile. Both lists are the forum's community file
 * (`presets.json`), asked for once: no server of FluidEQ's.
 */

import '@testing-library/jest-dom';
import {
  CompressionStream as NodeCompressionStream,
  DecompressionStream as NodeDecompressionStream,
} from 'node:stream/web';
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IDspSettings } from 'common/dsp/chain';
import { DSP_PRESETS } from 'common/dsp/presets';
import { encodePresetShareCode } from 'common/presetShare/presetShareCode';
import EqPresetTab from 'renderer/eq/EqPresetTab';
import { setEqPresetQuery } from 'renderer/eq/eqLayerTab';
import { readDspSettings } from 'renderer/dsp/store';

const mockApplied: IDspSettings[] = [];
const mockPersisted = jest.fn();

jest.mock('renderer/dsp/store', () => {
  const actual = jest.requireActual('renderer/dsp/store');
  return {
    ...actual,
    applyDspSettings: (next: IDspSettings) => {
      mockApplied.push(next);
      actual.applyDspSettings(next);
    },
    persistDspSettings: () => {
      mockPersisted();
      actual.persistDspSettings();
    },
  };
});
jest.mock('renderer/utils/equalizerApi', () => ({
  ...jest.requireActual('renderer/utils/equalizerApi'),
  setVoicing: () => Promise.resolve(),
}));
jest.mock('renderer/dsp/useDspPresetSelection', () => ({
  useDspPresetSelection: () => ({
    apply: () => {
      // A pick is written down, as the real one's `onCommit` does.
      jest.requireMock('renderer/dsp/store').persistDspSettings();
      return Promise.resolve();
    },
    selecting: false,
  }),
}));
// Add keeps the preset: written down, as the real one's pick is.
jest.mock('renderer/eq/ownPresets/share/useAddSharedPreset', () => () => () => {
  jest.requireMock('renderer/dsp/store').persistDspSettings();
  return Promise.resolve({});
});
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('renderer/utils/FluidEqContext'),
  ...jest.requireActual('__tests__/utils/fluidEqHookMocks').eqHooksFrom(() => ({
    isEnabled: true,
    isBlockingError: false,
    voicing: undefined,
    setVoicing: () => undefined,
    setGlobalError: () => undefined,
  })),
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  ...jest.requireActual('renderer/utils/useAudioEngineStatus'),
  useKnownAudioEngineStatus: () => undefined,
}));
jest.mock('renderer/games/useGameSound', () => ({
  ...jest.requireActual('renderer/games/useGameSound'),
  useSoundingGame: () => undefined,
}));
jest.mock('renderer/utils/useTrebleDesigns', () => ({
  ...jest.requireActual('renderer/utils/useTrebleDesigns'),
  useTrebleDesigns: () => undefined,
}));
jest.mock('renderer/utils/useOutputRate', () => () => undefined);

// jsdom has no compression streams: share codes are deflated with Node's,
// the same standard streams the window's Chromium has.
Object.assign(globalThis, {
  CompressionStream: NodeCompressionStream,
  DecompressionStream: NodeDecompressionStream,
  TextEncoder: NodeTextEncoder,
  TextDecoder: NodeTextDecoder,
});

const chains = DSP_PRESETS.filter((preset) => preset.curve);
const record = async (index: number, fields: Record<string, unknown> = {}) => {
  const chain = chains[index];
  const post = 100 + index;
  return {
    post,
    title: `Shared ${index}`,
    url: `https://github.com/StartSWest/FluidEQ/discussions/${post}`,
    code: await encodePresetShareCode(
      `Shared ${index}`,
      chain.settings,
      chain.curve,
    ),
    author: 'night-owl',
    at: '2026-11-28T12:00:00Z',
    votes: 300 - index,
    replies: 0,
    latest: [],
    featured: false,
    ...fields,
  };
};

const feed = jest.fn();

beforeAll(async () => {
  const rows = await Promise.all([0, 1, 2].map((index) => record(index)));
  // One entry whose code does not read: it must be left out, not drawn.
  const broken = { ...(await record(3)), code: `FQP1.${'A'.repeat(20)}` };
  feed.mockResolvedValue({
    ok: true,
    presets: [...rows, broken, await record(4, { featured: true })],
  });
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: {
      forumPresetFeed: feed,
      forumState: () => Promise.resolve({ status: 'signed-out' }),
    },
  };
});

beforeEach(() => {
  mockApplied.length = 0;
  mockPersisted.mockClear();
  act(() => setEqPresetQuery(''));
});

const group = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}`) });
const tile = (name: string) => {
  const found = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      '.people-preset-tile .eq-preset-tab__tile',
    ),
  ).find((one) => one.textContent?.includes(name));
  if (!found) {
    throw new Error(`no tile for ${name}`);
  }
  return found;
};

const openCommunity = async () => {
  const view = render(<EqPresetTab />);
  await screen.findByText('From people');
  fireEvent.click(group('Community'));
  await screen.findByText('Shared 0');
  return view;
};

it('lists Featured and Community under From people, a code that does not read left out', async () => {
  await openCommunity();
  expect(group('Featured')).toBeInTheDocument();
  expect(screen.getByText('Shared 1')).toBeInTheDocument();
  expect(screen.queryByText('Shared 3')).not.toBeInTheDocument();
  // The file is asked for once, never again on a re-render.
  expect(feed).toHaveBeenCalledTimes(1);
  fireEvent.click(group('Featured'));
  expect(await screen.findByText('Shared 4')).toBeInTheDocument();
  expect(screen.getAllByText('FluidEQ pick').length).toBeGreaterThan(0);
});

it('tries a press without writing anything down, and puts the sound back on leaving From people', async () => {
  await openCommunity();
  const own = readDspSettings();
  const before = mockApplied.length;
  await act(async () => {
    fireEvent.click(tile('Shared 0'));
  });
  expect(mockApplied.length).toBe(before + 1);
  expect(mockPersisted).not.toHaveBeenCalled();
  expect(tile('Shared 0')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText(/^Playing it now/)).toBeInTheDocument();
  const tried = mockApplied[mockApplied.length - 1];

  // Another group of the tab's own: the sound before the try comes back.
  await act(async () => {
    fireEvent.click(group('Genre'));
  });
  const restored = mockApplied[mockApplied.length - 1];
  expect(restored).not.toBe(tried);
  expect(restored).toEqual(own);
  expect(mockPersisted).not.toHaveBeenCalled();
});

it('puts the sound back on a second press and when the tab is left', async () => {
  const view = await openCommunity();
  await act(async () => {
    fireEvent.click(tile('Shared 1'));
  });
  const afterTry = mockApplied.length;
  await act(async () => {
    fireEvent.click(tile('Shared 1'));
  });
  expect(mockApplied.length).toBe(afterTry + 1);
  expect(tile('Shared 1')).toHaveAttribute('aria-pressed', 'false');

  await act(async () => {
    fireEvent.click(tile('Shared 2'));
  });
  const beforeLeave = mockApplied.length;
  // The rack is put back once main has answered the layer's message, which
  // carries it, so the engine hears both come back at once.
  await act(async () => {
    view.unmount();
  });
  expect(mockApplied.length).toBe(beforeLeave + 1);
});

it('POSITIVE CONTROL: never puts the old sound back over a choice made meanwhile', async () => {
  const view = await openCommunity();
  await act(async () => {
    fireEvent.click(tile('Shared 0'));
  });
  // Add keeps it: written down, so there is nothing left to put back.
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /^Add to my presets/ }));
  });
  expect(mockPersisted).toHaveBeenCalled();
  const afterAdd = mockApplied.length;
  await act(async () => {
    fireEvent.click(group('Genre'));
  });
  // Awaited: a put back would land once main answers, after the unmount.
  await act(async () => {
    view.unmount();
  });
  expect(mockApplied.length).toBe(afterAdd);
});

it('lets the try go when a preset of the tab is picked meanwhile, so leaving puts nothing back', async () => {
  const view = await openCommunity();
  await act(async () => {
    fireEvent.click(tile('Shared 0'));
  });
  // A search shows a factory preset beside the shared ones; picking it is
  // a choice, written down.
  act(() => setEqPresetQuery('pop'));
  const factory = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      '.eq-preset-tab__cell:not(.people-preset-tile) .eq-preset-tab__tile',
    ),
  )[0];
  await act(async () => {
    fireEvent.click(factory);
  });
  expect(mockPersisted).toHaveBeenCalled();
  const afterPick = mockApplied.length;
  act(() => setEqPresetQuery(''));
  await act(async () => {
    fireEvent.click(group('Genre'));
  });
  // Awaited: a put back would land once main answers, after the unmount.
  await act(async () => {
    view.unmount();
  });
  expect(mockApplied.length).toBe(afterPick);
});
