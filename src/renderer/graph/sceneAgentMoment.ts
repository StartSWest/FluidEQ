/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { SILENT_RHYTHM } from 'common/sceneRhythm';
import type { IStudioAgentMoment } from 'common/studioAgent';
import type { ISceneFrame } from './sceneGl';

/**
 * What the music was doing at `frame`, as the scene heard it: what the
 * member's AI is told beside each picture of its scene
 * (`sceneStill.worker.ts`).
 */
const momentOf = (frame: ISceneFrame): IStudioAgentMoment => {
  const rhythm = frame.rhythm ?? SILENT_RHYTHM;
  return {
    beatPhase: rhythm.beatPhase,
    barPhase: rhythm.barPhase,
    tempo: rhythm.tempo,
    confidence: rhythm.confidence,
    kick: rhythm.kick,
    snare: rhythm.snare,
    hat: rhythm.hat,
    intensity: rhythm.intensity,
    build: rhythm.build,
    drop: rhythm.drop,
    drops: rhythm.dropSerial,
    balance: frame.stereo?.[0] ?? 0,
    width: frame.stereo?.[1] ?? 0,
    level: frame.level,
    beat: frame.beat,
    accent: frame.musicAccent[0],
    voiceOpen: frame.voice?.[0] ?? 0,
    voicePitch: frame.voice?.[1] ?? 0,
    voiceSure: frame.voice?.[2] ?? 0,
  };
};

export default momentOf;
