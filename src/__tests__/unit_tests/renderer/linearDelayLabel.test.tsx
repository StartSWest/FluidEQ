/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Linear button says it costs, against what a click measured through
 * the engine with the same layers on (2026-12-23, engine 1.38, 48 kHz).
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ICurveComparisonStatus } from 'common/curveComparison';
import type { IEngineLatency } from 'common/engineHealth';
import EqModeSelect from 'renderer/components/EqModeSelect';
import { refreshTrebleDesigns } from 'renderer/utils/useTrebleDesigns';

let mockStatus: ICurveComparisonStatus;
let mockVersion = '1.38.0.0';
let mockParts: IEngineLatency['parts'] = [];
jest.mock('renderer/utils/useListenedOutput', () => ({
  useListenedOutput: () => ({
    output: { latency: { rate: 48000, frames: 0, parts: mockParts } },
  }),
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({
    engine: 'fluid',
    fluid: { installed: true, dllVersion: mockVersion },
  }),
}));
jest.mock('renderer/utils/trebleDesignApi', () => ({
  getTrebleDesigns: async () => ({ eq: 'precise', curves: 'precise' }),
  setTrebleDesign: jest.fn(),
}));
// Answered before any case renders, so no case's first mount re-renders
// outside act when the answer lands.
beforeAll(() => refreshTrebleDesigns());
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('__tests__/utils/fluidEqHookMocks').eqHooksFrom(() => ({
    isBlockingError: false,
    refreshState: jest.fn(),
    setGlobalError: jest.fn(),
  })),
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  resetEqMode: jest.fn(),
  setEqMode: jest.fn(),
  setEqShape: jest.fn(),
}));
jest.mock('renderer/utils/useCurvePhase', () => ({
  __esModule: true,
  default: () => ({ status: mockStatus, select: jest.fn() }),
}));

/** The words under Linear, for Your EQ and for the corrections. */
const labels = () => {
  render(<EqModeSelect />);
  fireEvent.click(screen.getByRole('button', { name: 'EQ mode' }));
  return ['Your EQ', 'Corrections'].map(
    (scope) =>
      within(screen.getByRole('group', { name: `${scope} · Phase` })).getByRole(
        'button',
        { name: /Linear/ },
      ).textContent,
  );
};

beforeEach(() => {
  mockVersion = '1.38.0.0';
  mockParts = [];
  mockStatus = {
    variant: 'B',
    eqVariant: 'B',
    active: true,
    supported: true,
    eqSupported: true,
    hasSampledCurves: true,
    bandPhaseScopes: { eq: true, curves: false },
  };
});

it('counts what a sampled curve waits for once anything is in Linear', () => {
  // Minimum 512 frames, Your EQ in Linear 19455; the curve alone, 512 and 2560.
  expect(labels()).toEqual(['Linear≈ +395 ms delay', 'Linear≈ +43 ms delay']);
});

it('adds nothing for a sampled curve that is not there', () => {
  mockStatus.hasSampledCurves = false;
  expect(labels()).toEqual(['Linear≈ +352 ms delay', 'Linear≈ +0 ms delay']);
});

it('believes the engine about a sampled curve main does not count', () => {
  mockStatus.hasSampledCurves = false;
  mockParts = [{ stage: 'curves', frames: 512, active: true }];
  expect(labels()[0]).toBe('Linear≈ +395 ms delay');
});

it('says the whole shared delay to the group that joins it', () => {
  mockStatus.eqVariant = 'A';
  expect(labels()[1]).toBe('Linear≈ 395 ms, shared');
});

it('does not charge the curve again when the corrections are already in Linear', () => {
  mockStatus.variant = 'A';
  expect(labels()[0]).toBe('Linear≈ +352 ms delay');
});

it('leaves an engine that always held the curve back as it was', () => {
  mockVersion = '1.12.0.0';
  expect(labels()[0]).toBe('Linear≈ +352 ms delay');
});
