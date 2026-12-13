/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TAudioEngine } from '../../common/audioEngine';
import { DSP_PRESETS } from '../../common/dsp/presets';
import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import { genreTextureFor } from '../../common/soundChat/genreTexture';
import {
  isSoundDraftChanged,
  isSoundDraftId,
  playsSoundDraft,
} from '../../common/soundChat/soundChat';
import {
  dspPresetName,
  resolveDspPreset,
  resolveDspPresetCurve,
} from '../dsp/dspPresetCatalog';
import {
  STAGE_TITLE,
  curveGainDb,
  genreNoteKey,
  genreNotesFor,
} from '../dsp/genreNotesModel';
import { readDspSettings } from '../dsp/store';
import { findUserDspPreset, readUserDspPresets } from '../dsp/userDspPresets';
import { readOutputEditor } from '../utils/outputEditor';
import {
  curveInWords,
  filtersInWords,
  heardCurve,
  type ISoundLayers,
} from './soundSound';

/**
 * What the sound chat's reading tools answer with: the sound playing, the
 * presets, one preset whole and a genre's notes, each as plain JSON the
 * assistant reads. Names are in the member's language, as the app shows them.
 */

type TTranslate = Translate;

const nameOf = (id: string, t: TTranslate): string | undefined => {
  const own = findUserDspPreset(id);
  if (own) {
    return own.name;
  }
  const factory = DSP_PRESETS.find((preset) => preset.id === id);
  return factory ? dspPresetName(factory, t) : undefined;
};

export const readSound = (
  layers: ISoundLayers,
  engine: TAudioEngine | null | undefined,
  t: TTranslate,
  /** The FluidEQ Engine in use is older than the knob EQ and plays without it. */
  isKnobEqUnheard = false,
) => {
  const settings = readDspSettings();
  const { editor, main } = readOutputEditor();
  const output = editor?.device.name ?? main?.name;
  const curve = heardCurve(layers);
  return {
    ...(output ? { output } : {}),
    engine:
      engine === 'apo'
        ? 'Equalizer APO: the Curve plays for the whole system; the filters play in the Library player alone'
        : 'FluidEQ Engine: the Curve and the filters play for the whole system',
    rackOn: settings.enabled,
    ...(settings.enabled
      ? {}
      : {
          rackNote:
            'The rack is switched off by the member: only the Curve is heard. Say so before changing a filter.',
        }),
    playing: {
      id: settings.presetId,
      name: nameOf(settings.presetId, t) ?? '',
      isDraft: playsSoundDraft(settings),
      ...(isSoundDraftChanged(settings)
        ? {
            changedByMember:
              'The member changed your draft by hand after you put it on. What plays, and what the filters below say, is THEIR version.',
          }
        : {}),
      ...(settings.modifiedFrom
        ? { changedSince: nameOf(settings.modifiedFrom, t) }
        : {}),
    },
    curve: curveInWords(curve),
    ...(layers.bypassed.includes('voicing')
      ? {
          curveNote:
            'The Curve is switched off by the member: it is not heard.',
        }
      : {}),
    filters: filtersInWords(settings),
    ...(isKnobEqUnheard
      ? {
          knobEqNote:
            'The FluidEQ Engine installed here is older than the Knob EQ: it is not heard until the engine is updated. Say so before using it.',
        }
      : {}),
  };
};

export const readPresets = (t: TTranslate) => ({
  presets: [
    ...readUserDspPresets().map((preset) => ({
      id: preset.id,
      name: preset.name,
      group: 'yours',
    })),
    ...DSP_PRESETS.map((preset) => ({
      id: preset.id,
      name: dspPresetName(preset, t),
      group: preset.group,
      ...(genreNotesFor(preset.id) ? { hasNotes: true } : {}),
    })),
  ],
});

export const readPreset = (id: string, t: TTranslate) => {
  const settings = resolveDspPreset(id, readDspSettings());
  const name = nameOf(id, t);
  if (!settings || name === undefined || isSoundDraftId(id)) {
    return undefined;
  }
  return {
    id,
    name,
    curve: curveInWords(resolveDspPresetCurve(id)),
    filters: filtersInWords(settings),
  };
};

export const readGenreNotes = (id: string, t: TTranslate) => {
  const notes = genreNotesFor(id);
  if (!notes) {
    return undefined;
  }
  const said = (part: string) => t(genreNoteKey(notes.id, part));
  const { curve } = notes;
  const texture = genreTextureFor(notes.id);
  return {
    id,
    name: t(notes.labelKey as TranslationKey),
    hook: said('hook'),
    story: said('story'),
    pins: notes.note.pins.map((hz) => ({
      hz,
      ...(curve ? { db: Math.round(curveGainDb(curve, hz) * 10) / 10 } : {}),
      what: said(`pin.${hz}`),
      why: said(`pin.${hz}.why`),
    })),
    filtersOn: notes.stagesOn.map((stage) => ({
      filter: t(STAGE_TITLE[stage]),
      why: said(`stage.${stage}`),
    })),
    filtersOff: notes.stagesOff.map((stage) => t(STAGE_TITLE[stage])),
    whyOff: said('off'),
    hearItIn: notes.note.listen,
    ...(notes.measured
      ? {
          measuredOnItsRecords: {
            loudnessAgainstUntouchedLu: notes.measured[0],
            truePeakDbtp: notes.measured[1],
          },
        }
      : {}),
    ...(notes.sources ? { tunedFrom: notes.sources } : {}),
    // The Knob EQ's Texture for this style, which the brief says how to use.
    ...(texture ? { knobEqTexture: texture } : {}),
  };
};
