/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The DSP page's own switch takes the preset's curve off with the rack and
 * brings it back (Ivan, 2026-12-10: "DSP off needs to also turn off curve
 * for the preset"), and a curve switched off by itself stays off.
 */
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { DSP_DEFAULTS, type IDspSettings } from '../../../common/dsp/chain';
import { RACK_OFF_WITH_PRESET_KEY } from '../../../renderer/dsp/presetRackWithChip';
import useRackPower, {
  CURVE_OFF_WITH_RACK_KEY,
} from '../../../renderer/dsp/useRackPower';

let mockHasCurve = true;
let mockIsBypassed = false;
let mockOutput: string | undefined;
const mockSetBypassed = jest.fn((next: boolean) => {
  mockIsBypassed = next;
  return Promise.resolve();
});

jest.mock('../../../renderer/dsp/useCurveSwitch', () => ({
  __esModule: true,
  default: () => ({
    hasCurve: mockHasCurve,
    isOn: mockHasCurve && !mockIsBypassed,
    isBypassed: mockIsBypassed,
    setBypassed: mockSetBypassed,
    toggle: () => undefined,
  }),
}));
jest.mock('../../../renderer/utils/outputEditor', () => ({
  useOutputEditor: () =>
    mockOutput === undefined ? {} : { editor: { device: { id: mockOutput } } },
}));

const bench = () => {
  const onCommit = jest.fn();
  const hook = renderHook(() => {
    const [settings, setSettings] = useState<IDspSettings>({
      ...DSP_DEFAULTS,
      enabled: true,
      presetId: 'pop',
    });
    const press = useRackPower(
      settings,
      (next) => setSettings((now) => ({ ...now, ...next })),
      onCommit,
    );
    return { press, settings };
  });
  return {
    onCommit,
    press: () => act(() => hook.result.current.press()),
    rack: () => hook.result.current.settings,
  };
};

beforeEach(() => {
  window.localStorage.clear();
  mockHasCurve = true;
  mockIsBypassed = false;
  mockOutput = 'headset';
  mockSetBypassed.mockClear();
});

describe('the DSP switch', () => {
  it('takes the preset’s curve off with the rack, and brings both back', () => {
    const page = bench();
    page.press();
    expect(page.rack().enabled).toBe(false);
    expect(mockSetBypassed.mock.calls).toEqual([[true]]);
    // Still that preset: the switch is no edit of it.
    expect(page.rack().presetId).toBe('pop');

    page.press();
    expect(page.rack().enabled).toBe(true);
    expect(mockSetBypassed.mock.calls).toEqual([[true], [false]]);
    expect(page.onCommit).toHaveBeenCalledTimes(2);
  });

  /*
   * The Preset chip takes the rack out with its preset and writes that down
   * to bring it back (`presetRackWithChip.ts`). A press here puts the rack
   * where the listener wants it, so the chip has nothing left to return.
   */
  it('ends the Preset chip’s claim on the rack, for this output only', () => {
    const taken = { presetId: 'pop', engine: 'fluid' };
    window.localStorage.setItem(
      RACK_OFF_WITH_PRESET_KEY,
      JSON.stringify({ headset: taken, speakers: taken }),
    );
    bench().press();
    expect(
      JSON.parse(window.localStorage.getItem(RACK_OFF_WITH_PRESET_KEY) ?? ''),
    ).toEqual({ speakers: taken });
  });

  it('leaves off a curve the listener had switched off by itself', () => {
    mockIsBypassed = true;
    const page = bench();
    page.press();
    page.press();
    expect(page.rack().enabled).toBe(true);
    expect(mockSetBypassed).not.toHaveBeenCalled();
  });

  it('touches no curve when none plays', () => {
    mockHasCurve = false;
    const page = bench();
    page.press();
    page.press();
    expect(mockSetBypassed).not.toHaveBeenCalled();
  });

  it('brings back only the curve of the output it was taken from', () => {
    const page = bench();
    page.press();
    mockOutput = 'speakers';
    mockIsBypassed = true;
    const other = bench();
    other.press();
    other.press();
    expect(mockSetBypassed.mock.calls).toEqual([[true]]);
    expect(
      JSON.parse(window.localStorage.getItem(CURVE_OFF_WITH_RACK_KEY) ?? ''),
    ).toEqual(['headset']);
  });

  it('reads nothing from a note it did not write', () => {
    window.localStorage.setItem(CURVE_OFF_WITH_RACK_KEY, '{"headset":1');
    mockIsBypassed = true;
    const page = bench();
    page.press();
    page.press();
    expect(mockSetBypassed).not.toHaveBeenCalled();
  });
});
