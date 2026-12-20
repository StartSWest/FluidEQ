/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TAudioEngine } from '../../common/audioEngine';
import { resolveDspPreset } from './dspPresetCatalog';
import { holdRackForApo } from './rackHeldForApo';
import { applyDspSettings, persistDspSettings, readDspSettings } from './store';

/**
 * A preset's rack, out and back with its chip in Also applied.
 *
 * The chip is the preset, and a preset is two things: its curve, a layer of
 * the main EQ, and its rack on the DSP page (`presetCurve.ts`). The chip's
 * press only bypassed the layer, so a silenced preset went on compressing,
 * widening and limiting behind a chip drawn switched off (Ivan, 2026-12-14:
 * "silencing a preset curve needs to really turn off and on the dsp it was
 * not doing it"). `useRackPower` is the same pairing from the DSP page's side.
 *
 * What the press took is written down, per output as the rack is, so the
 * press that brings the preset back puts back that and nothing else: a rack
 * the listener had switched off themselves stays off.
 */
export const RACK_OFF_WITH_PRESET_KEY = 'fluideq.dsp.rackOffWithPreset.v1';

interface ITakenRack {
  /** The preset whose chip took it: another preset's chip never returns it. */
  presetId: string;
  /** The engine it was running under when it went. */
  engine: TAudioEngine | null;
  /**
   * It went as a rack Equalizer APO was holding off, which cleared what APO
   * cannot use: back as the whole preset (`RackFollowsEngine`), not the
   * switch alone.
   */
  whole?: true;
}

const isTaken = (value: unknown): value is ITakenRack =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { presetId?: unknown }).presetId === 'string';

const readTaken = (): Record<string, ITakenRack> => {
  try {
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(RACK_OFF_WITH_PRESET_KEY) ?? '{}',
    );
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(raw).filter(([, value]) => isTaken(value)),
    ) as Record<string, ITakenRack>;
  } catch {
    // Not ours to read: no rack is taken to be the chip's.
    return {};
  }
};

/** Writes what the chip holds for an output; answers what it held before. */
const writeTaken = (
  outputId: string,
  next: ITakenRack | undefined,
): ITakenRack | undefined => {
  const all = readTaken();
  const had = all[outputId];
  if (had === undefined && next === undefined) {
    return undefined;
  }
  const { [outputId]: dropped, ...rest } = all;
  try {
    window.localStorage.setItem(
      RACK_OFF_WITH_PRESET_KEY,
      JSON.stringify(next ? { ...rest, [outputId]: next } : rest),
    );
  } catch (error) {
    // eslint-disable-next-line no-console -- context-rich error before it is dropped; the DSP page's own switch still brings the rack back
    console.error('Could not remember the rack the Preset chip took', error);
  }
  return had;
};

interface IChipPress {
  outputId: string;
  presetId: string;
  engine: TAudioEngine | null;
}

/**
 * The chip silenced its preset: the rack goes with the curve.
 *
 * A rack that is already off is left as it is, and so is what was written
 * down: one the chip took earlier and that is still out comes back with the
 * chip however the curve was woken in between.
 */
export const takeRackWithPreset = ({
  outputId,
  presetId,
  engine,
}: IChipPress): void => {
  const settings = readDspSettings();
  if (!settings.enabled) {
    return;
  }
  writeTaken(outputId, { presetId, engine });
  applyDspSettings({ ...settings, enabled: false });
  persistDspSettings();
};

/**
 * The chip brought its preset back: the rack it took comes with it, as it
 * was, edits and all.
 *
 * Under Equalizer APO a rack that was taken under the FluidEQ Engine is not
 * switched on, for APO cannot run it and it would play on the Library player
 * alone: it is held, as a switch of engine would have held it, and the
 * switch back puts it on (`RackFollowsEngine`). `holdsForApo` is whether the
 * output is the one that hold speaks for, the main output.
 */
export const returnRackWithPreset = ({
  outputId,
  presetId,
  engine,
  holdsForApo,
}: IChipPress & { holdsForApo: boolean }): void => {
  const taken = writeTaken(outputId, undefined);
  const settings = readDspSettings();
  if (!taken || taken.presetId !== presetId || settings.enabled) {
    return;
  }
  if (engine === 'apo' && taken.engine !== 'apo') {
    if (holdsForApo && settings.presetId === presetId) {
      holdRackForApo(presetId);
    }
    return;
  }
  const whole = taken.whole ? resolveDspPreset(presetId, settings) : undefined;
  applyDspSettings(whole ?? { ...settings, enabled: true });
  persistDspSettings();
};

/**
 * The rack's own switch was pressed: from here the rack is where the
 * listener put it by hand, and the chip has nothing of its own to return.
 */
export const forgetRackTakenWithPreset = (outputId: string): void => {
  writeTaken(outputId, undefined);
};

/**
 * A rack Equalizer APO was holding off, at the switch to the FluidEQ Engine
 * while its preset is silenced on its chip: it stays out with the preset,
 * and the hold becomes the chip's to return.
 */
export const keepHeldRackWithPreset = (
  outputId: string,
  presetId: string,
): void => {
  writeTaken(outputId, { presetId, engine: 'fluid', whole: true });
};
