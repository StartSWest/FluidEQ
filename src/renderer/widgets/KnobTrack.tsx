/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { TTrackRun } from './dialGesture';
import '../styles/KnobTrack.scss';

/** The drawings that are a track with a grip on it. */
export type TTrack = 'fader' | 'rule';

/** The way each runs from its low end. */
export const TRACK_RUNS: Record<TTrack, TTrackRun> = {
  fader: 'up',
  rule: 'right',
};

interface IKnobTrackProps {
  /** Where the value stands, and the stretch of it that is lit: 0 to 100, as a knob's arc. */
  progress: number;
  arcStart: number;
  arcLength: number;
}

/**
 * A dial drawn as a track with a grip on it, for a DSP skin whose arrangement
 * has faders or rules (`lookPackLayout.ts`). The gesture, the reading under
 * it, the typed value and the keyboard are the knob's own (`KnobView`): only
 * the drawing changes, and where the hand holds it (`dialGesture`'s `along`).
 *
 * The track is the element the gesture measures, so its two ends are the
 * range's ends whatever the grip's size.
 */
const KnobTrack = ({ progress, arcStart, arcLength }: IKnobTrackProps) => (
  <span
    className="knob-track"
    style={
      {
        '--track-at': progress / 100,
        '--track-from': arcStart / 100,
        '--track-run': arcLength / 100,
      } as CSSProperties
    }
    aria-hidden="true"
  >
    <span className="knob-track__line" data-track="">
      <span className="knob-track__run" />
      <span className="knob-track__grip" />
    </span>
  </span>
);

export default KnobTrack;
