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
jest.mock('renderer/player/PlayerPunch', () => mockStub('punch'));
// The dial shows what the row hands it: its name line and its reading's unit.
jest.mock('renderer/widgets/ToneKnob', () => ({
  __esModule: true,
  default: ({
    name,
    label,
    unit,
    isDisabled,
  }: {
    name: string;
    label?: unknown;
    unit: string;
    isDisabled?: boolean;
  }) => (
    <span
      data-tool="dial"
      data-name={name}
      data-disabled={isDisabled ? 'yes' : 'no'}
    >
      <span data-part="name">{(label as never) ?? name}</span>
      <span data-part="unit">{unit}</span>
    </span>
  ),
}));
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
// The equalizer's power, switched per case.
const mockPower = { isEnabled: true };
jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqContext: () => ({
    isEnabled: mockPower.isEnabled,
    isAutoPreAmpOn: true,
    preAmp: 0,
    setGlobalError: jest.fn(),
    setPreAmp: jest.fn(),
  }),
  useFluidEqLayers: () => ({
    eqCuts: undefined,
    bypassed: [],
    refreshState: jest.fn(() => Promise.resolve()),
    setGlobalError: jest.fn(),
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
  // Ivan, 2026-12-18: "show punch in both eq and tone so we keep same ui\n  // height for both pages": Punch's line under the dials, over the tools,
  // where the faders' face has it (`ampSoundRows`).
  it('stands Punch’s line between the dials and the tools', () => {
    const { container } = render(<PlayerTone onOpenPage={() => undefined} />);
    expect(
      [...container.children].map(
        (child) =>
          child.getAttribute('data-tool') ??
          [...child.classList].find((name) =>
            ['player-tone', 'player-sound__tools'].includes(name),
          ),
      ),
    ).toEqual(['player-tone', 'punch', 'player-sound__tools']);
  });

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

  // Ivan, 2026-11-30: "put these controls bit bigger". The lit AUTO stood
  // beside the preamp's name, a line of up to 136px that held five dials to
  // 64px; it now lights the reading's own AUTO, and the name is the name.
  it('says Auto in the preamp’s reading, never beside its name', () => {
    const { container } = render(<PlayerTone onOpenPage={() => undefined} />);
    const preamp = container.querySelector('[data-name="Preamp"]');
    expect(preamp).not.toBeNull();
    const name = preamp?.querySelector('[data-part="name"] button');
    expect(name).toHaveClass('player-tone__auto', 'is-on');
    expect(name?.textContent).toBe('Preamp');
    expect(preamp?.querySelector('[data-part="unit"]')?.textContent).toBe(
      'AUTO',
    );
  });

  // Ivan, 2026-12-18: "if engine is off I cannot change tone, it needs to be
  // disabled". The faders' face locked with the power off; the dials did not.
  it('locks every dial while the equalizer is switched off', () => {
    mockPower.isEnabled = false;
    try {
      const { container } = render(<PlayerTone onOpenPage={() => undefined} />);
      const dials = [...container.querySelectorAll('[data-tool="dial"]')];
      expect(dials.length).toBeGreaterThan(1);
      expect(dials.map((dial) => dial.getAttribute('data-disabled'))).toEqual(
        dials.map(() => 'yes'),
      );
    } finally {
      mockPower.isEnabled = true;
    }
  });

  it('leaves the tone dials free while it is on (the control)', () => {
    const { container } = render(<PlayerTone onOpenPage={() => undefined} />);
    const tone = container.querySelectorAll(
      '.player-tone__layer [data-tool="dial"][data-disabled="no"]',
    );
    expect(tone.length).toBe(3);
  });
});
