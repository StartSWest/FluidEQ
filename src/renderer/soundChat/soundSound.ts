/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import { FilterTypeEnum, type IVoicingSettings } from '../../common/constants';
import {
  dspPresetVoicing,
  dspVoicingCurve,
  dspVoicingPresetId,
} from '../../common/dsp/presetVoicing';
import {
  SOUND_DRAFT_ID,
  type ISoundBefore,
  type ISoundProfile,
} from '../../common/soundChat/soundChat';
import { SOUND_FILTERS } from '../../common/soundChat/soundDraft';
import { releaseRackHold } from '../dsp/rackHeldForApo';
import type { IOutputDspEdit } from '../../common/outputSettings';
import {
  applyDspSettings,
  dspEditAfter,
  persistDspSettings,
  readDspSettings,
} from '../dsp/store';
import {
  addUserDspPreset,
  findUserDspPreset,
  type IUserDspPreset,
  keepUserDspPresetAs,
  putUserDspPresetAt,
  readUserDspPresets,
} from '../dsp/userDspPresets';
import { setVoicing as setVoicingApi } from '../utils/equalizerApi';

/**
 * The sound as the sound chat reads it and puts it on: the rack on the
 * output being listened to and the Preset layer of the main EQ, through the
 * same doors a picked chain goes through (`useDspPresetSelection.ts`), so a
 * draft is heard exactly as a preset would be.
 */

/** The Preset layer, and how the window is told it changed. */
export interface ISoundLayers {
  voicing?: IVoicingSettings | undefined;
  bypassed: readonly string[];
  setVoicing(next: IVoicingSettings): void;
}

const BAND_WORDS: Partial<Record<FilterTypeEnum, string>> = {
  [FilterTypeEnum.PK]: 'peak',
  [FilterTypeEnum.LSC]: 'low_shelf',
  [FilterTypeEnum.HSC]: 'high_shelf',
};

/** A curve as the assistant reads it and writes it back. */
export const curveInWords = (curve: IEqSettings | undefined) =>
  (curve?.enabled ? curve.bands : [])
    .filter((band) => band.enabled)
    .map((band) => ({
      type: BAND_WORDS[band.type as FilterTypeEnum] ?? band.type,
      hz: Math.round(band.frequency * 10) / 10,
      db: Math.round(band.gainDb * 10) / 10,
      q: Math.round(band.quality * 100) / 100,
      ...(band.dynamic ? { dynamic: true } : {}),
    }));

/** The filters a draft may change, each with every value it holds. */
export const filtersInWords = (settings: IDspSettings) =>
  Object.fromEntries(
    SOUND_FILTERS.map((filter) => {
      const {
        presetId: _id,
        isolate: _isolate,
        ...values
      } = settings[filter] as unknown as Record<string, unknown>;
      // The rack Equaliser's own bands are a list a draft cannot change.
      const { bands: _bands, ...rest } = values;
      return [filter, filter === 'eq' ? rest : values];
    }),
  );

/** The Curve as it is heard now: none while the Preset layer is switched off. */
export const heardCurve = (layers: ISoundLayers): IEqSettings | undefined =>
  layers.bypassed.includes('voicing')
    ? undefined
    : dspVoicingCurve(layers.voicing);

/** The sound as it is, to come back to. */
export const soundBefore = (layers: ISoundLayers): ISoundBefore => {
  const curve = dspVoicingCurve(layers.voicing);
  return {
    settings: readDspSettings(),
    layer: {
      profileId: layers.voicing?.profileId ?? '',
      intensity: layers.voicing?.intensity ?? 1,
      ...(curve ? { curve } : {}),
    },
  };
};

/**
 * The Curve put on with the rack that goes with it, as one change: the rack
 * rides the curve's message to main (`dspEditAfter`), and the store takes
 * it once main has answered, sending the same rack again, which writes
 * nothing new.
 */
const putCurve = async (
  id: string,
  curve: IEqSettings | undefined,
  layers: ISoundLayers,
  rack: IOutputDspEdit | undefined,
) => {
  if (curve) {
    const layer = dspPresetVoicing(id, curve);
    await setVoicingApi(layer.profileId, 1, curve, rack);
    layers.setVoicing(layer);
  } else {
    await setVoicingApi('', 1, undefined, rack);
    layers.setVoicing({ profileId: '', intensity: 1 });
  }
};

/** The rack put on and written down, once main has the curve. */
const putRack = (settings: IDspSettings) => {
  applyDspSettings(settings);
  persistDspSettings();
};

/** A draft put on: kept as the draft preset, then played as a chain is. */
export const playSoundDraft = async (
  profile: ISoundProfile,
  layers: ISoundLayers,
) => {
  await putUserDspPresetAt(
    SOUND_DRAFT_ID,
    profile.name,
    profile.settings,
    profile.curve,
  );
  const { modifiedFrom: _from, ...settings } = profile.settings;
  const rack = { ...settings, presetId: SOUND_DRAFT_ID };
  await putCurve(
    SOUND_DRAFT_ID,
    profile.curve,
    layers,
    dspEditAfter({ kind: 'apply', settings: rack }),
  );
  releaseRackHold();
  putRack(rack);
};

/** The sound from before the chat, put back as it was. */
export const playSoundBefore = async (
  before: ISoundBefore,
  layers: ISoundLayers,
) => {
  const { layer } = before;
  const chain = dspVoicingPresetId({
    profileId: layer.profileId,
    intensity: layer.intensity,
  });
  const rack = dspEditAfter({ kind: 'apply', settings: before.settings });
  if (chain !== undefined && layer.curve) {
    // The curve was kept at the strength it played at.
    await putCurve(chain, layer.curve, layers, rack);
  } else {
    await setVoicingApi(layer.profileId, layer.intensity, undefined, rack);
    layers.setVoicing({
      profileId: layer.profileId,
      intensity: layer.intensity,
    });
  }
  putRack(before.settings);
};

/** Two kept chains that are one sound: the rack and the Curve, ids aside. */
const sameKeptSound = (a: IUserDspPreset, b: IUserDspPreset): boolean => {
  const { presetId: _a, modifiedFrom: _am, ...one } = a.settings;
  const { presetId: _b, modifiedFrom: _bm, ...other } = b.settings;
  return (
    JSON.stringify([one, a.curve ?? null]) ===
    JSON.stringify([other, b.curve ?? null])
  );
};

/**
 * The draft saved as a preset of the member's own, and nothing put on: what
 * plays stays. Keep for a set of songs saves it so while another record
 * plays, whose own sound must not give way to it.
 */
export const saveSoundDraft = async (
  name: string,
  profile: ISoundProfile,
): Promise<IUserDspPreset> => {
  // The draft is in the list under its own id from the moment it was put
  // on; kept, it is that entry under a new one. Should it be gone - the
  // list was cleared from outside - the profile itself is saved instead.
  // Kept already: the very sound, under one of the member's own presets.
  // That one is used, and no second copy is made. Each press of Play this
  // one and Keep on the same card used to add a preset - "(2)", "(3)", up
  // to "(5)" (Ivan, 2026-12-09: "it keeps adding number").
  const draft = findUserDspPreset(SOUND_DRAFT_ID);
  const already = draft
    ? readUserDspPresets().find((one) => sameKeptSound(one, draft))
    : undefined;
  const saved =
    already ??
    (await keepUserDspPresetAs(SOUND_DRAFT_ID, name)) ??
    (await addUserDspPreset(name, profile.settings, profile.curve));
  return saved;
};

/**
 * The draft saved as a preset of the member's own, under a name no other
 * has, and played as that preset from then on. The draft itself goes.
 */
export const keepSoundDraft = async (
  name: string,
  profile: ISoundProfile,
  layers: ISoundLayers,
) => {
  const saved = await saveSoundDraft(name, profile);
  // The draft's own rack, whichever of Before and Draft was being heard.
  const { modifiedFrom: _from, ...settings } = profile.settings;
  const rack = { ...settings, presetId: saved.id };
  await putCurve(
    saved.id,
    profile.curve,
    layers,
    dspEditAfter({ kind: 'apply', settings: rack }),
  );
  putRack(rack);
  return saved;
};
