/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { TTrackRun } from './dialGesture';
import '../styles/KnobTrack.scss';

/** The drawings that are a track with a grip on it. */
export type TTrack = 'fader' | 'rule' | 'needle';

/** The way each runs from its low end. */
export const TRACK_RUNS: Record<TTrack, TTrackRun> = {
  fader: 'up',
  rule: 'right',
  // Laid over a stage's picture, along its frequency axis (`StageNeedles`).
  needle: 'right',
};

/**
 * Where the value stands along a track and the stretch of it that is lit, 0
 * to 1, from a knob's own figures. On the box round the track and its
 * reading: a needle's reading rides under its hair.
 */
export const trackStyle = (
  progress: number,
  arcStart: number,
  arcLength: number,
) =>
  ({
    '--track-at': progress / 100,
    '--track-from': arcStart / 100,
    '--track-run': arcLength / 100,
  }) as CSSProperties;

/**
 * A dial drawn as a track with a grip on it, for a DSP skin whose arrangement
 * has faders or rules (`lookPackLayout.ts`). The gesture, the reading under
 * it, the typed value and the keyboard are the knob's own (`KnobView`): only
 * the drawing changes, and where the hand holds it (`dialGesture`'s `along`).
 *
 * The track is the element the gesture measures, so its two ends are the
 * range's ends whatever the grip's size.
 */
const KnobTrack = () => (
  <span className="knob-track" aria-hidden="true">
    <span className="knob-track__line" data-track="">
      <span className="knob-track__run" />
      <span className="knob-track__grip" />
    </span>
  </span>
);

export default KnobTrack;
