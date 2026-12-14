/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings } from '../../common/dsp/chain';
import { useOutputEditor } from '../utils/outputEditor';
import { forgetRackTakenWithPreset } from './presetRackWithChip';
import useCurveSwitch from './useCurveSwitch';

/**
 * The outputs whose Curve went off with the rack, so switching the rack on
 * brings back the Curve it took and never one the listener had switched off
 * by itself. Per output, as the rack and the layer are.
 */
export const CURVE_OFF_WITH_RACK_KEY = 'fluideq.dsp.curveOffWithRack';

const readOutputs = (): string[] => {
  try {
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(CURVE_OFF_WITH_RACK_KEY) ?? '[]',
    );
    return Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    // Not ours to read: no Curve is taken to be the rack's.
    return [];
  }
};

/** Says whether this output's Curve went off with the rack; answers before. */
const markOutput = (outputId: string, wentWithRack: boolean): boolean => {
  const outputs = readOutputs();
  const had = outputs.includes(outputId);
  if (had !== wentWithRack) {
    try {
      window.localStorage.setItem(
        CURVE_OFF_WITH_RACK_KEY,
        JSON.stringify(
          wentWithRack
            ? [...outputs, outputId]
            : outputs.filter((id) => id !== outputId),
        ),
      );
    } catch (error) {
      // eslint-disable-next-line no-console -- context-rich error before it is dropped; the Curve's own switch still brings it back
      console.error('Could not remember the Curve the rack took off', error);
    }
  }
  return had;
};

/**
 * The DSP page's own switch: the rack, and the preset's curve with it (Ivan,
 * 2026-12-10: "DSP off needs to also turn off curve for the preset"). A
 * preset is both, and the curve plays in the main EQ, outside the rack
 * (`presetCurve.ts`), so the rack switched off alone left half of the preset
 * playing on a page that said Bypassed.
 *
 * On the press and not wherever the rack is off: other things switch it off
 * with the curve meant to go on playing - None, over a curve begun by hand,
 * and Equalizer APO's hold on an EQ page pick (`rackHeldForApo.ts`).
 */
const useRackPower = (
  settings: IDspSettings,
  patch: (next: Partial<IDspSettings>, preservePreset: boolean) => void,
  onCommit: () => void,
): (() => void) => {
  const curve = useCurveSwitch();
  const { editor } = useOutputEditor();
  const outputId = editor?.device.id ?? '';
  return () => {
    const turnsOn = !settings.enabled;
    patch({ enabled: turnsOn }, true);
    onCommit();
    // From here the rack is where this press put it: the Preset chip, if it
    // had taken the rack out with its preset, has nothing left to return.
    forgetRackTakenWithPreset(outputId);
    const tookCurve = markOutput(outputId, !turnsOn && curve.isOn);
    if (!turnsOn && curve.isOn) {
      curve.setBypassed(true).catch(() => undefined);
    } else if (turnsOn && tookCurve && curve.hasCurve && curve.isBypassed) {
      curve.setBypassed(false).catch(() => undefined);
    }
  };
};

export default useRackPower;
