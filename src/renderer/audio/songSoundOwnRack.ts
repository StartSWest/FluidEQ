/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import type { IRecordOf } from '../../common/recordPresets';
import type { IEqLink } from '../../common/savedEq';
import type { ISongIdentity } from '../../common/songIdentity';
import type { ISongSound } from '../../common/songSound';
import { resolveDspPresetCurve } from '../dsp/dspPresetCatalog';
import { putRecordPreset } from '../dsp/recordPresets';
import { readDspSettings } from '../dsp/store';

/**
 * A song saved while the rack playing has no name carries that rack.
 *
 * A song's sound names a preset, and the rack is the preset's
 * (`ISongSound`). A rack changed by hand names none - its `presetId` is
 * empty - so "Save for this song" over one kept the Tone and the bands and
 * left the rack out: the song came back with whatever rack was on, its
 * filters as the last song left them (Ivan, 2026-12-10: "the song sounds
 * not working properly, not saving DSP filters on it").
 *
 * So the rack as it plays is kept as the song's own preset
 * (`common/recordPresets.ts`), with the curve of the preset it was changed
 * from, and the sound saved names that. A sound that names a preset - one
 * of FluidEQ's or the member's, on as it was - is left naming it: it
 * follows that preset, and no copy is made.
 *
 * Library songs only: another program's song has no record to keep one
 * with. A rack that is switched off is not a sound to carry.
 */

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

export interface ISoundToSave<T> {
  sound: T;
  /** The rack was kept as the song's own, and the sound names it. */
  ownsRack: boolean;
}

/**
 * `sound` naming `record`'s own preset, made of the rack playing, where
 * the rack playing has no name; `sound` as it came otherwise.
 */
export const keepRackFor = async <T extends ISongSound | IEqLink>(
  record: IRecordOf,
  sound: T,
): Promise<ISoundToSave<T>> => {
  const rack = readDspSettings();
  if (!('filters' in sound) || sound.presetId !== '' || !rack.enabled) {
    return { sound, ownsRack: false };
  }
  const from = rackModifiedFrom(rack);
  const { modifiedFrom: _from, ...settings } = rack;
  const { preset } = await putRecordPreset(
    record,
    settings,
    from ? resolveDspPresetCurve(from) : undefined,
  );
  return { sound: { ...sound, presetId: preset.id }, ownsRack: true };
};

const withOwnRack = <T extends ISongSound | IEqLink>(
  identity: ISongIdentity,
  sound: T,
): Promise<ISoundToSave<T>> =>
  identity.source === 'library' && identity.key.startsWith(LIBRARY_KEY)
    ? keepRackFor(
        {
          kind: 'song',
          key: identity.key.slice(LIBRARY_KEY.length),
          name: identity.artist
            ? `${identity.title} — ${identity.artist}`
            : identity.title,
        },
        sound,
      )
    : Promise.resolve({ sound, ownsRack: false });

export default withOwnRack;
