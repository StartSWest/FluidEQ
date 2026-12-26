/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Ivan's own screen of 2026-12-23, 19:02: the Library playing, Dialogue on with
 * its AI voices and Denoise off, and the list with "Denoise, Buffer while
 * bypassed, 90 ms" and no Dialogue in it.
 */

import '@testing-library/jest-dom';
import {
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react';
import { DSP_DEFAULTS } from 'common/dsp/chainDefaults';
import type { IEngineLatency, IEngineOutputHealth } from 'common/engineHealth';
import LatencyReadout from 'renderer/components/LatencyReadout';
import { setPlayerProcessingLatency } from 'renderer/dsp/processingLatency';
import { useListenedDelay } from 'renderer/utils/useListenedOutput';

const endpoint = '{0D5E2F1D-5877-4C5A-BAA1-860E41935B9D}';
const mockRack = (hasDialogue: boolean) => ({
  ...DSP_DEFAULTS,
  enabled: true,
  dialogue: { ...DSP_DEFAULTS.dialogue, enabled: hasDialogue, ai: hasDialogue },
});
let mockLibraryAudible = false;
let mockVersion = '1.38.0.0';
// The output playing has Dialogue on; another one, being edited, does not.
jest.mock('renderer/dsp/store', () => ({
  usePlaybackDspSettings: () => mockRack(true),
  useDspSettings: () => mockRack(false),
}));
jest.mock('renderer/dsp/rackPlacement', () => ({
  useRackGate: () => ({ libraryAudible: mockLibraryAudible }),
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({ fluid: { dllVersion: mockVersion } }),
}));

/** The rack's part of the list: said by the engine, or by the Library's player. */
const rackParts: IEngineLatency['parts'] = [
  { stage: 'leveler', frames: 0, active: true },
  { stage: 'restoration', frames: 4320, active: false },
  { stage: 'deEsser', frames: 96, active: true },
];
const eqParts: IEngineLatency['parts'] = [
  { stage: 'eqPhase', frames: 0, active: true },
  { stage: 'headset', frames: 0, active: true },
  { stage: 'curve', frames: 0, active: true },
  { stage: 'guard', frames: 96, active: true },
];
const latencyOf = (parts: IEngineLatency['parts']): IEngineLatency => ({
  rate: 48000,
  frames: parts.reduce((sum, part) => sum + part.frames, 0),
  parts,
});
const delayOf = (
  parts: IEngineLatency['parts'],
  target?: 'playback' | 'editor',
) => {
  const output: IEngineOutputHealth = {
    endpoint,
    locked: true,
    processing: true,
    owner: true,
    problems: [],
    latency: latencyOf(parts),
  };
  return renderHook(() => useListenedDelay({ known: true, output }, target))
    .result.current;
};
const stagesOf = (delay: ReturnType<typeof delayOf>) =>
  delay?.latency.parts.map(({ stage }) => stage);

beforeEach(() => {
  mockLibraryAudible = false;
  mockVersion = '1.38.0.0';
});
afterEach(() => setPlayerProcessingLatency(undefined));

it.each([
  ['the engine', false, '1.38.0.0'],
  ['the Library’s player', true, '1.38.0.0'],
  // The player comes with the app: an engine nobody updated says nothing of it.
  ['the Library’s player beside an older engine', true, '1.37.0.0'],
])(
  'lists Dialogue by its own name when %s plays the rack',
  (_who, isLibrary, version) => {
    mockLibraryAudible = isLibrary;
    mockVersion = version;
    if (isLibrary) {
      setPlayerProcessingLatency({ endpoint, latency: latencyOf(rackParts) });
    }
    const delay = delayOf(isLibrary ? eqParts : [...rackParts, ...eqParts]);
    expect(delay).toBeDefined();
    render(
      <LatencyReadout
        latency={delay?.latency ?? latencyOf([])}
        gameMode={false}
      />,
    );
    const button = screen.getByRole('button', { name: /Processing delay/ });
    expect(button).toHaveTextContent('94 ms');
    fireEvent.click(button);
    expect(
      within(screen.getByRole('dialog'))
        .getAllByRole('listitem')
        .map((line) => line.textContent),
    ).toEqual([
      'Normalizer0 ms',
      'De-esser2.0 ms',
      'Dialogue90 ms',
      'Parametric EQ0 ms',
      'Headset correction0 ms',
      'Curve0 ms',
      'EQ peak protection2.0 ms',
    ]);
  },
);

it('explains an output being edited by its own rack, not by the one playing', () => {
  expect(stagesOf(delayOf(rackParts, 'editor'))).not.toContain('dialogue');
  expect(stagesOf(delayOf(rackParts))).toContain('dialogue');
});

it('lists no Dialogue for an engine from before it', () => {
  mockVersion = '1.37.0.0';
  expect(stagesOf(delayOf(rackParts))).not.toContain('dialogue');
});
