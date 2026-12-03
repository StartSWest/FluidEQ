/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from '../../common/dsp/chain';
import {
  editableCurve,
  originCurve,
  sameCurve,
} from '../../common/dsp/curveOrigin';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import type { IVoicingSettings } from '../../common/constants';
import { resolveDspPreset, resolveDspPresetCurve } from './dspPresetCatalog';
import { DSP_SECTIONS, isRackStage, type TDspSection } from './sections';

/** Two stage settings hold the same values, whatever order they were built in. */
const sameValues = (a: unknown, b: unknown): boolean => {
  if (a === b) {
    return true;
  }
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null
  ) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  return [...keys].every((key) => sameValues(left[key], right[key]));
};

/**
 * The filters changed since their preset was picked, for the rail's mark
 * beside each (Ivan's mockup, 2026-12-02, "One Curve filter": "a dot on the
 * rail marks the filter you changed").
 *
 * A rack stage is changed when it no longer holds what picking the chain
 * again would put there — read through `resolveDspPreset`, so what a pick
 * keeps of the listener's (the crossfade, the head, the Treble choice) is
 * never counted as an edit. The Curve is changed when its bands are not the
 * ones its layer came with, which holds on a Custom rack too: the curve has a
 * name of its own.
 */
const changedDspStages = (
  settings: IDspSettings,
  voicing: IVoicingSettings | undefined,
): TDspSection[] => {
  const originId = rackModifiedFrom(settings);
  const base =
    originId === undefined ? undefined : resolveDspPreset(originId, settings);
  const curve = editableCurve(voicing);
  const origin = originCurve(voicing, resolveDspPresetCurve);
  return DSP_SECTIONS.map(({ id }) => id).filter((id) => {
    if (id === 'curve') {
      return (
        curve !== undefined && origin !== undefined && !sameCurve(curve, origin)
      );
    }
    return (
      base !== undefined &&
      isRackStage(id) &&
      !sameValues(settings[id], base[id])
    );
  });
};

export default changedDspStages;
