/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TAudioEngine } from '../../common/audioEngine';
import { DSP_PRESETS } from '../../common/dsp/presets';
import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import { genreTextureFor } from '../../common/soundChat/genreTexture';
import type soundMusic from '../../common/soundChat/soundMusic';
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

/** A preset's name as the member reads it, theirs or FluidEQ's, by its id. */
export const soundPresetName = (
  id: string,
  t: TTranslate,
): string | undefined => {
  const own = findUserDspPreset(id);
  if (own) {
    return own.name;
  }
  const factory = DSP_PRESETS.find((preset) => preset.id === id);
  return factory ? dspPresetName(factory, t) : undefined;
};

/**
 * One of the member's own layers that plays beside the Curve - the
 * headphone correction, their own bands, the Tone - as the EQ page's chip
 * names it (`useActiveLayers`).
 */
export interface ISoundOwnLayer {
  /** The chip's label: "Headphone", "EQ", "Tone"... */
  what: string;
  /** The chip's name: the headphone, "10 bands", "Bass +2.0"... */
  name: string;
  strengthPercent?: number;
  heard: boolean;
}

/** What the assistant is told of the Curve when it plays nothing. */
const curveNoteOf = (
  layers: ISoundLayers,
  curve: ReturnType<typeof heardCurve>,
): { curveNote?: string } => {
  if (layers.bypassed.includes('voicing')) {
    return {
      curveNote: 'The Curve is switched off by the member: it is not heard.',
    };
  }
  return curveInWords(curve).length === 0
    ? {
        curveNote:
          'The Curve is empty: no preset or draft tone plays. What shapes the sound now is yourSound.',
      }
    : {};
};

export const readSound = (
  layers: ISoundLayers,
  engine: TAudioEngine | null | undefined,
  t: TTranslate,
  /**
   * What else shapes the sound. Without it the assistant knew only the
   * Curve and the rack, and with the rack off and no preset told the member
   * "only the Curve is heard" while their headphone correction played: they
   * took "the Curve" for the correction (Ivan, 2026-12-15: "tell user which
   * curve").
   */
  own: readonly ISoundOwnLayer[],
  /** The music playing now, or paused last (`soundMusic`). */
  music: ReturnType<typeof soundMusic>,
  /** The FluidEQ Engine in use is older than the knob EQ and plays without it. */
  isKnobEqUnheard = false,
) => {
  const settings = readDspSettings();
  const { editor, main } = readOutputEditor();
  const output = editor?.device.name ?? main?.name;
  const curve = heardCurve(layers);
  const curveName = t('dsp.curve.title');
  return {
    ...(output ? { output } : {}),
    engine:
      engine === 'apo'
        ? "Equalizer APO: the Curve and the member's own layers play for the whole system; the filters play in the Library player alone"
        : "FluidEQ Engine: the Curve, the filters and the member's own layers play for the whole system",
    music,
    rackOn: settings.enabled,
    ...(settings.enabled
      ? {}
      : {
          rackNote:
            "The rack is switched off by the member: its filters are not heard. The Curve and the member's own layers (yourSound) still play. Say so before changing a filter.",
        }),
    yourSound: {
      note: `The member's own layers, as FluidEQ's EQ page names them. You cannot change them. When you say what the member hears, name these as written, and call the Curve "${curveName}", the name the DSP page gives it: it is never the headphone correction.`,
      layers: own,
    },
    playing: {
      id: settings.presetId,
      name: soundPresetName(settings.presetId, t) ?? '',
      isDraft: playsSoundDraft(settings),
      ...(isSoundDraftChanged(settings)
        ? {
            changedByMember:
              'The member changed your draft by hand after you put it on. What plays, and what the filters below say, is THEIR version.',
          }
        : {}),
      ...(settings.modifiedFrom
        ? { changedSince: soundPresetName(settings.modifiedFrom, t) }
        : {}),
    },
    curve: curveInWords(curve),
    ...curveNoteOf(layers, curve),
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
  const name = soundPresetName(id, t);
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
