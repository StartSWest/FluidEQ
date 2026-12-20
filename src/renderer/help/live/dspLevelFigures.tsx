/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_DEFAULTS } from 'common/dsp/chain';
import {
  footstepsPresetOf,
  footstepsSettingsOf,
} from 'common/dsp/footstepsPresets';
import { NOISE_PROFILE_BANDS } from 'common/dsp/noiseProfile';
import DspCrossfadeCard from '../../dsp/DspCrossfadeCard';
import { DspFootstepsView } from '../../dsp/DspFootstepsCard';
import { DspNormalizerView } from '../../dsp/DspNormalizerCard';
import type { IDspInputAnalysisState } from '../../dsp/meterStore';
import '../../styles/Dsp.scss';

/**
 * The Normalizer, Crossfade and Game filter chapters' cards
 * (`helpChapters/dsp.ts`, `helpChapters/sound.ts`), each the DSP page's own,
 * handed made-up settings and a made-up measurement. Nothing is read from
 * the reader's rack, and nothing acts.
 */

const nothing = () => undefined;

/** A modern master, measured whole: loud, and close to the rails. */
const MEASURED: IDspInputAnalysisState = {
  trackId: 'help-normalizer',
  status: 'ready',
  fraction: 1,
  analysis: {
    version: 3,
    truePeakDbtp: -0.6,
    integratedLufs: -11.8,
    maxShortTermLufs: -8.9,
    noise: {
      bandsDb: Array.from({ length: NOISE_PROFILE_BANDS }, () => -96),
      floorDbfs: -82,
      humHz: 0,
      humPartials: [],
      clicksPerMinute: 0,
    },
  },
};

export function NormalizerDrawing() {
  return (
    <div className="dsp-panel">
      <div className="dsp-stage">
        <DspNormalizerView
          isLive={false}
          normalizer={{ ...DSP_DEFAULTS.normalizer, mode: 'loudness' }}
          analysisState={MEASURED}
          onPatch={nothing}
          onCommit={nothing}
          onToggle={nothing}
        />
      </div>
    </div>
  );
}

export function CrossfadeDrawing() {
  return (
    <div className="dsp-panel">
      <div className="dsp-stage">
        <DspCrossfadeCard
          crossfade={{
            ...DSP_DEFAULTS.crossfade,
            enabled: true,
            durationMs: 4_000,
            curve: 'smooth',
          }}
          onPatch={nothing}
          onCommit={nothing}
          onToggle={nothing}
        />
      </div>
    </div>
  );
}

const COMPETITIVE = footstepsPresetOf('competitive');
const GAME = {
  footsteps: {
    ...(COMPETITIVE
      ? footstepsSettingsOf(COMPETITIVE, true, { useRoom: false })
      : { ...DSP_DEFAULTS.footsteps, enabled: true }),
    calm: 0.4,
    voices: 0.5,
    duck: true,
    environment: -0.3,
  },
  room: DSP_DEFAULTS.room,
};

/** The Game filter's page, a game's own tuning on it: every part at work. */
export function GameFilterDrawing() {
  return (
    <div className="dsp-panel">
      <div className="dsp-stage">
        <DspFootstepsView
          game={GAME}
          runsFootsteps
          runsGame
          update={null}
          onPatch={nothing}
          onCommit={nothing}
          onToggle={nothing}
        />
      </div>
    </div>
  );
}
