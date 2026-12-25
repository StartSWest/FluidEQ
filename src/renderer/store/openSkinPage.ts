/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TSkinPage } from '../../common/skinPhotos';
import { openDspSection } from '../dsp/openSection';
import type { TDspSection } from '../dsp/sections';
import { openMicStageNext } from '../mic/micOpenStage';
import type { TMicStage } from '../mic/MicStageRail';
import type { TWorkspaceTab } from '../workspaceTabs';

/**
 * Where the filter in a DSP skin's photo is: a section of the DSP page, a
 * filter of the Mic page, or the Gaming Lab, which opens a game's sound on
 * its Footsteps, the one filter of its own.
 */
type TSkinPlace =
  { dsp: TDspSection } | { mic: TMicStage } | { games: 'footsteps' };

const SKIN_PLACE: Record<TSkinPage, TSkinPlace> = {
  eq: { dsp: 'eq' },
  'knob-eq': { dsp: 'knobEq' },
  room: { dsp: 'room' },
  dynamics: { dsp: 'dynamics' },
  normalizer: { dsp: 'normalizer' },
  headset: { dsp: 'headset' },
  curve: { dsp: 'curve' },
  denoise: { dsp: 'denoise' },
  'de-esser': { dsp: 'deEsser' },
  dialogue: { dsp: 'dialogue' },
  exciter: { dsp: 'exciter' },
  'bass-forge': { dsp: 'bassForge' },
  'bass-punch': { dsp: 'bassPunch' },
  dimension: { dsp: 'dimension' },
  maximizer: { dsp: 'maximizer' },
  master: { dsp: 'master' },
  crossfade: { dsp: 'crossfade' },
  footsteps: { games: 'footsteps' },
  'mic-low-cut': { mic: 'lowCut' },
  'mic-cleaner': { mic: 'denoise' },
  'mic-gate': { mic: 'gate' },
  'mic-level': { mic: 'level' },
  'mic-reverb': { mic: 'reverb' },
};

/** Has that filter's page open on it, and says which tab it is in. */
const openSkinPage = (page: TSkinPage): TWorkspaceTab => {
  const place = SKIN_PLACE[page];
  if ('dsp' in place) {
    openDspSection(place.dsp);
    return 'dsp';
  }
  if ('mic' in place) {
    openMicStageNext(place.mic);
    return 'mic';
  }
  return 'games';
};

export default openSkinPage;
