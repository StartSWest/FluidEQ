/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import SmartEqRunner from 'renderer/soundChat/SmartEqRunner';
import {
  askSmartEqFor,
  readSmartEq,
  setSmartRun,
} from 'renderer/soundChat/smartEqStore';
import {
  closeSoundChat,
  readSoundChat,
} from 'renderer/soundChat/soundChatStore';
import {
  endTuneDust,
  readTuneDust,
  tuneDustOnGraph,
} from 'renderer/soundChat/tuneDust';

/**
 * A press on Smart EQ is told from its first moment, and a failure before
 * anything is measured is told too. The run used to be set only after the
 * presets had been read: a read that failed left the pane as if nothing had
 * been pressed.
 */

const mockPresets = { fail: false };
let mockLetPresetsThrough: (() => void) | undefined;

jest.mock('electron-log/renderer', () => ({ error: jest.fn() }));
jest.mock('renderer/dsp/userDspPresets', () => ({
  ensureUserDspPresetsLoaded: () =>
    new Promise<void>((resolve, reject) => {
      if (mockPresets.fail) {
        reject(new Error('The presets could not be read'));
      } else {
        mockLetPresetsThrough = resolve;
      }
    }),
  findUserDspPreset: () => undefined,
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqLayers: () => ({
    voicing: undefined,
    bypassed: [],
    setVoicing: jest.fn(),
  }),
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => undefined,
}));

const SUBJECT = {
  reference: { kind: 'song' as const, id: 't1' },
  name: 'A Song — A Band',
};

const press = async (land = false) => {
  await act(async () => {
    askSmartEqFor(SUBJECT, land);
    await Promise.resolve();
    await Promise.resolve();
  });
};

afterEach(async () => {
  await act(async () => {
    cleanup();
    setSmartRun(undefined);
    closeSoundChat();
    endTuneDust();
  });
  mockPresets.fail = false;
  mockLetPresetsThrough = undefined;
});

it('shows the run as measuring before anything it waits for has answered', async () => {
  render(<SmartEqRunner />);
  expect(readSmartEq().run).toBeUndefined();
  await press();
  // The presets have not been read yet, and the press already shows.
  expect(mockLetPresetsThrough).toBeDefined();
  expect(readSmartEq().run).toMatchObject({
    subject: SUBJECT,
    phase: 'measuring',
  });
});

it('tells a failure that comes before the measuring, on the run', async () => {
  mockPresets.fail = true;
  render(<SmartEqRunner />);
  await press();
  expect(readSmartEq().run).toMatchObject({
    subject: SUBJECT,
    phase: 'failed',
    failure: 'failed',
  });
});

it('puts loose points on the graph from the press, and takes them off a run that made nothing', async () => {
  render(<SmartEqRunner />);
  await press();
  expect(readTuneDust().phase).toBe('listening');
  cleanup();

  mockPresets.fail = true;
  render(<SmartEqRunner />);
  await press();
  expect(readTuneDust().phase).toBe('idle');
});

it('opens the pane on a failure that was being watched on the graph, and only then', async () => {
  mockPresets.fail = true;
  render(<SmartEqRunner />);
  // Asked from the graph's page, and the member has left it: no graph.
  await press(true);
  expect(readSmartEq().run?.phase).toBe('failed');
  expect(readSoundChat().open).toBe(false);

  const off = tuneDustOnGraph.subscribe(() => undefined);
  await press(true);
  expect(readSoundChat().open).toBe(true);
  off();
});
