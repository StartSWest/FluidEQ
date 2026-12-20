/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoicingSettings } from '../../../common/constants';
import {
  clampDspSettings,
  type IDspSettings,
  type IEqSettings,
} from '../../../common/dsp/chain';
import { isRecord } from '../../../common/dsp/chainDefaults';
import { clampPresetCurve } from '../../../common/dsp/presetCurveClamp';
import { dspVoicingPresetId } from '../../../common/dsp/presetVoicing';
import { reportError } from '../../utils/logger';
import { draftCurveOf } from './presetEditBands';
import type {
  IPresetEditRestore,
  IPresetEditSession,
} from './presetEditSession';

/**
 * A preset's draft kept across closing FluidEQ (Ivan, 2026-12-15: the
 * draft "must survive closing FluidEQ and come back the same after
 * reopening it"). What is written down, how it is read back, and how it
 * returns: playing again where it was playing, or parked where what plays
 * is no longer it, or not at all when its preset is gone.
 */

export const PRESET_DRAFT_KEY = 'fluideq.presetDraft.v1';

export interface IKeptDraft {
  /** The output the draft was edited on: racks are kept per output. */
  outputId: string;
  presetId: string;
  name: string;
  isNew: boolean;
  isDirty: boolean;
  isAside: boolean;
  /** The curve as it started, which the Curve card reads "changed" against. */
  base: IEqSettings;
  /** The curve as shaped. */
  curve: IEqSettings;
  /** The rack the draft was heard with, or that it was parked with. */
  rack: IDspSettings;
  /** Parked by a pick: it played nothing when it was written down. */
  isParked: boolean;
  /** What Discard puts back, while the draft plays. */
  before?: IPresetEditRestore;
}

/**
 * The open draft as written down, or nothing to keep: no draft, or a Gaming
 * profile's, which closes with its game. `heardRack` is the rack playing now,
 * the draft's own while it plays.
 */
export const keptDraftOf = (
  session: IPresetEditSession | undefined,
  before: IPresetEditRestore | undefined,
  outputId: string,
  heardRack: IDspSettings,
): IKeptDraft | undefined => {
  if (!session || session.gaming) {
    return undefined;
  }
  return {
    outputId,
    presetId: session.presetId,
    name: session.name,
    isNew: session.isNew,
    isDirty: session.isDirty,
    isAside: Boolean(session.isAside),
    base: session.base,
    curve: draftCurveOf(session.base, session.bands),
    rack: session.parked?.rack ?? heardRack,
    isParked: session.parked !== undefined,
    // Parking lets go of it (`parkPresetEdit`), so a parked draft has none.
    ...(before ? { before } : {}),
  };
};

const voicingOf = (value: unknown): IVoicingSettings | undefined =>
  isRecord(value) &&
  typeof value.profileId === 'string' &&
  typeof value.intensity === 'number' &&
  Number.isFinite(value.intensity)
    ? { profileId: value.profileId, intensity: value.intensity }
    : undefined;

const beforeOf = (value: unknown): IPresetEditRestore | undefined => {
  if (!isRecord(value) || !isRecord(value.dsp)) {
    return undefined;
  }
  return {
    dsp: clampDspSettings(value.dsp),
    voicing: value.voicing === undefined ? undefined : voicingOf(value.voicing),
  };
};

/**
 * A stored draft read back, every value bounded as a preset's own is; one
 * that is not a draft's shape — another version's, a half-written one —
 * reads as none rather than reaching the engine.
 */
export const parseKeptDraft = (text: string | null): IKeptDraft | undefined => {
  if (text === null) {
    return undefined;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    reportError('Reading the preset draft kept from the last run', error);
    return undefined;
  }
  if (
    !isRecord(value) ||
    typeof value.outputId !== 'string' ||
    typeof value.presetId !== 'string' ||
    value.presetId === '' ||
    typeof value.name !== 'string' ||
    typeof value.isNew !== 'boolean' ||
    typeof value.isDirty !== 'boolean' ||
    typeof value.isParked !== 'boolean' ||
    !isRecord(value.base) ||
    !isRecord(value.curve) ||
    !isRecord(value.rack)
  ) {
    return undefined;
  }
  const before = beforeOf(value.before);
  return {
    outputId: value.outputId,
    presetId: value.presetId,
    name: value.name,
    isNew: value.isNew,
    isDirty: value.isDirty,
    isAside: value.isAside === true,
    base: clampPresetCurve(value.base),
    curve: clampPresetCurve(value.curve),
    rack: clampDspSettings(value.rack),
    isParked: value.isParked,
    ...(before ? { before } : {}),
  };
};

/** What the window holds at launch, against which a kept draft returns. */
export interface IDraftReturnPlace {
  outputId: string;
  /** The rack's preset now: the draft's own, or `''` for its rack edited. */
  rackPresetId: string;
  voicing: IVoicingSettings | undefined;
  /** Whether the listener's own preset of that id is still in the list. */
  hasPreset: (presetId: string) => boolean;
}

export type TDraftReturn =
  | { kind: 'drop' }
  | { kind: 'playing'; before: IPresetEditRestore | undefined }
  | { kind: 'parked'; rack: IDspSettings };

/**
 * How a kept draft comes back.
 *
 * - Its preset gone (deleted, or the list replaced) and the draft not a new
 *   one: dropped, since Save would have nowhere to write it.
 * - Playing when it was written down, and still what plays here — the same
 *   output, its curve as the Preset layer, its rack or an edit of it — it
 *   plays on, with Discard's "before" as it was.
 * - Otherwise parked with the rack it was heard with: another output, or
 *   anything else playing now, is left to play, and the draft waits for
 *   Back to it, Save or Discard. Nothing is written to an output the draft
 *   was not edited on.
 */
export const howDraftReturns = (
  kept: IKeptDraft,
  place: IDraftReturnPlace,
): TDraftReturn => {
  if (!kept.isNew && !place.hasPreset(kept.presetId)) {
    return { kind: 'drop' };
  }
  const isStillPlaying =
    !kept.isParked &&
    kept.outputId === place.outputId &&
    dspVoicingPresetId(place.voicing) === kept.presetId &&
    (place.rackPresetId === kept.presetId || place.rackPresetId === '');
  return isStillPlaying
    ? { kind: 'playing', before: kept.before }
    : { kind: 'parked', rack: kept.rack };
};
