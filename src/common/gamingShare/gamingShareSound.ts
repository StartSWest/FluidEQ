/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { clampDspSettings } from '../dsp/chain';
import { DSP_VOICING_PREFIX, dspVoicingPresetId } from '../dsp/presetVoicing';
import { getHeadphoneFilters, getHeadphoneGraphicEq } from '../headphone';
import type { IPresetV2 } from '../profileTypes';
import { getVoicingFilters, getVoicingGraphicEq } from '../voicing';
import type {
  IGamingShareInput,
  IShareBand,
  ISharedGamingProfile,
} from './gamingShareCode';

/**
 * Between a saved Gaming profile's sound and what a share code carries of
 * it. The code holds every layer as it is heard — the curve and the
 * correction with their strengths baked in — so the profile that comes back
 * sounds the same on a machine whose curve library or correction list is not
 * the poster's, and plays both at full strength.
 */

const bandsOf = (
  filters: ReadonlyArray<
    Pick<IShareBand, 'type' | 'frequency' | 'gain' | 'quality'>
  >,
): IShareBand[] =>
  filters.map(({ type, frequency, gain, quality }) => ({
    type,
    frequency,
    gain,
    quality,
  }));

/** What a code needs of a saved sound, before the poster's two choices. */
export const shareInputOfSound = (
  sound: IPresetV2,
): Pick<IGamingShareInput, 'dsp' | 'curve' | 'headphone'> => {
  const { voicing } = sound;
  // The Preset layer names its curve with the layer's prefix (`dsp:game-...`);
  // the code carries the curve's own id, which is what the reader checks.
  const voicingId = dspVoicingPresetId(voicing);
  const curvePoints = getVoicingGraphicEq(voicing);
  const curveBands = bandsOf(getVoicingFilters(voicing));
  const correctionPoints = getHeadphoneGraphicEq(sound.headphone);
  const correctionBands = bandsOf(getHeadphoneFilters(sound.headphone));
  return {
    dsp: clampDspSettings(sound.dsp),
    ...(voicingId && (curvePoints.length || curveBands.length)
      ? {
          curve: {
            voicingId,
            ...(curvePoints.length
              ? { points: curvePoints }
              : { bands: curveBands }),
          },
        }
      : {}),
    ...(correctionPoints.length || correctionBands.length
      ? {
          headphone: {
            bands: correctionBands,
            ...(correctionPoints.length ? { points: correctionPoints } : {}),
          },
        }
      : {}),
  };
};

/**
 * A shared profile as a sound of the listener's own, built on `base` (a new
 * profile's neutral sound, which main makes): its rack, its curve on the
 * Preset layer and, only when the code carried one, its correction — and
 * none otherwise, so a profile shared without one never plays the base's.
 */
export const soundOfSharedProfile = (
  shared: ISharedGamingProfile,
  base: IPresetV2,
): IPresetV2 => ({
  ...base,
  dsp: clampDspSettings(shared.dsp),
  voicing: shared.curve
    ? {
        profileId: DSP_VOICING_PREFIX + shared.curve.voicingId,
        intensity: 1,
        apoOverride: {
          filters: shared.curve.filters,
          ...(shared.curve.graphicEq
            ? { graphicEq: shared.curve.graphicEq }
            : {}),
        },
      }
    : undefined,
  headphone: shared.headphone
    ? {
        filters: shared.headphone.filters,
        ...(shared.headphone.graphicEq
          ? { graphicEq: shared.headphone.graphicEq }
          : {}),
        intensity: 1,
      }
    : undefined,
});
