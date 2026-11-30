/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import PlayerTone from 'renderer/player/PlayerTone';

// Ivan, 2026-11-28: "en tone muestra lo mismo solo que en vez de las cosas
// del eq ... las curvas y eq mode y auto eq same icons to the right". The
// Tone's row is the faders' row with the Tone's own tool in place of the
// band tools: what stands where is under test, so the tools are names.
function mockStub(name: string) {
  return {
    __esModule: true,
    default: () => <span data-tool={name} />,
  };
}
jest.mock('renderer/components/CurvesPicker', () => mockStub('curves'));
jest.mock('renderer/components/EqModeSelect', () => mockStub('mode'));
jest.mock('renderer/eq/autoEq/AutoEqButton', () => mockStub('auto eq'));
jest.mock('renderer/widgets/ToneKnob', () => mockStub('dial'));
jest.mock('renderer/eq/useTone', () => ({
  __esModule: true,
  TONE_CONTROLS: [
    { knob: 'bass', labelKey: 'eq.tone.bass' },
    { knob: 'mid', labelKey: 'eq.tone.mid' },
    { knob: 'treble', labelKey: 'eq.tone.treble' },
  ],
  default: () => ({
    tone: { bass: 0, mid: 0, treble: 0 },
    isDisabled: false,
    turnTone: jest.fn(),
    resetTone: jest.fn(),
    resetAllTone: jest.fn(),
  }),
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqContext: () => ({
    isAutoPreAmpOn: true,
    preAmp: 0,
    setGlobalError: jest.fn(),
    setPreAmp: jest.fn(),
  }),
  useFluidEqLayers: () => ({
    eqCuts: undefined,
    refreshState: jest.fn(() => Promise.resolve()),
  }),
}));
jest.mock('renderer/components/useAutoPreAmp', () => ({
  __esModule: true,
  default: () => ({ isOn: true, isDisabled: false, toggle: jest.fn() }),
}));
jest.mock('renderer/utils/audioEngineContext', () => ({
  useCurrentEngine: () => 'fluid',
}));
jest.mock('renderer/utils/enginePreamp', () => ({
  useEnginePreamp: () => undefined,
  useEnginePreampReader: () => undefined,
}));
jest.mock('renderer/eq/toneCuts', () => ({
  isToneInUse: () => false,
  resetToneAndCuts: jest.fn(() => Promise.resolve()),
}));

describe('the Tone’s row in the amp', () => {
  it('puts Reset Tone first, then the faders’ row’s right half: the curves, the EQ mode, Auto EQ', () => {
    const { container } = render(<PlayerTone onOpenPage={() => undefined} />);
    const row = container.querySelector('.player-sound__tools');
    expect(row).not.toBeNull();
    const groups = row?.querySelectorAll('.eq-tool-group');
    expect(groups?.[0]?.textContent).toContain('Reset Tone');
    expect(row?.querySelector('.eq-layer-tabs__rule')).not.toBeNull();
    expect(
      [...(row?.querySelectorAll('[data-tool]') ?? [])].map((tool) =>
        tool.getAttribute('data-tool'),
      ),
    ).toEqual(['curves', 'mode', 'auto eq']);
  });
});
