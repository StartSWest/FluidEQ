/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import { DSP_DEFAULTS } from '../../../../common/dsp/chainDefaults';
import type { IEqSettings } from '../../../../common/dsp/chainSettings';
import { LiveAudioPicture } from '../../../audio/LiveAudioContext';
import { createLiveFrameStore } from '../../../audio/liveFrameStore';
import { ProcessorCard } from '../../../dsp/DspControls';
import DspEqCard from '../../../dsp/DspEqCard';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import useTurning from '../walk/useTurning';
import TourDspPage from './window/TourDspPage';

/**
 * Saturation, walked on the DSP page's Equaliser: its row in the rail, the
 * first band picked (a low shelf, where the kick and the bass are), that
 * band's own Saturation turned up and the curve roughened where it drives,
 * then the Equaliser's own dials under its bands, and among them the stage's
 * Saturation turned up, which drives the whole mix. Each dial turns while
 * its step's line is on it.
 *
 * The card is the app's own (`ProcessorCard`, `DspEqCard`) on a rack made
 * up here. Not the stage's bar (`DspEqBar`): it lists the listener's own
 * presets. Its meters read a silent frame of their own, never the output.
 */
const RAIL_ROW = '[data-dsp-section="eq"]';
const CARD = '#dsp-eq';
const PICKED = '.dsp-eq-pick.is-active';
const BAND_DRIVE = '.dsp-eq-band-drive';
const PLOT = '#dsp-eq .dsp-eq-plot';
/** The Equaliser's own dials: Character, Subsonic, Saturation, Mono below. */
const DIALS = '.dsp-eq-global-controls';
// The third of them (`DspEqCard`).
const STAGE_DRIVE = `${DIALS} > :nth-child(3)`;
const GLOBAL = '.dsp-eq-global-row';

export const SATURATION_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: RAIL_ROW, press: 'left' },
  { point: 1, seconds: 2.6, focus: CARD, spot: PICKED },
  { point: 2, seconds: 2.6, focus: CARD, spot: BAND_DRIVE },
  { point: 2, seconds: 3.4, focus: CARD, spot: PLOT },
  { point: 3, seconds: 2.4, focus: GLOBAL, spot: DIALS },
  { point: 3, seconds: 3.4, focus: GLOBAL, spot: STAGE_DRIVE },
];
const OPEN = 1;
/** The band's own Saturation, lit and turned up as the moment plays. */
const BAND_TURNING = 2;
const BAND_DRIVEN = 3;
/** The stage's Saturation, lit and turned up as the moment plays. */
const STAGE_TURNING = 5;
const BAND_DRIVE_TO = 0.85;
const STAGE_DRIVE_TO = 0.3;
/** The band driven and its curve roughened. */
export const SATURATION_STILL = BAND_DRIVEN;

/**
 * A warm eight-band rack: a low shelf on the kick and the bass, a softer
 * middle, some air. The first band is the one the card opens on, so the
 * shelf leads: under 120 Hz its drive spans a fifth of the graph, wide
 * enough for the roughened curve to be seen.
 */
const BANDS: readonly (readonly [string, number, number])[] = [
  ['LSC', 120, 5],
  ['PK', 250, 1],
  ['PK', 600, -1.5],
  ['PK', 1200, -1],
  ['PK', 2500, 1],
  ['PK', 5000, 1.5],
  ['PK', 9000, 1],
  ['HSC', 12_000, 2],
];

const nothing = () => undefined;

/**
 * The Equaliser as the walk has left it at a moment, its two Saturations
 * each this far turned (0 to 1).
 */
const eqAt = (bandDrive: number, stageDrive: number): IEqSettings => ({
  ...DSP_DEFAULTS.eq,
  enabled: true,
  fuzzAmount: STAGE_DRIVE_TO * stageDrive,
  bands: BANDS.map(([type, frequency, gainDb], index) => ({
    enabled: true,
    type,
    frequency,
    gainDb,
    quality: type === 'PK' ? 1.2 : 0.7,
    dynamic: false,
    thresholdDb: -24,
    ...(index === 0 && bandDrive > 0
      ? { drive: BAND_DRIVE_TO * bandDrive }
      : {}),
  })),
});

export default function SaturationLive({ shot }: IWalkDrawingProps) {
  // One silent frame of its own: the card's phase meter is never handed the
  // listener's output.
  const [frames] = useState(() =>
    createLiveFrameStore({
      graphPoints: [],
      isClipping: false,
      outputLevels: [],
      points: [],
      waveform: [],
    }),
  );
  // Each dial goes round while its step's line is on it, then stays.
  const bandTurn = useTurning(shot === BAND_TURNING);
  const stageTurn = useTurning(shot === STAGE_TURNING);
  const eq = eqAt(shot >= BAND_DRIVEN ? 1 : bandTurn, stageTurn);
  return (
    <TourDspPage
      // The Equaliser's dials stand under its own graph: the page needs the
      // whole column for them, so no graph card under it.
      graph={0}
      open={
        shot >= OPEN
          ? {
              section: 'eq',
              isOn: true,
              card: (
                <LiveAudioPicture frames={frames}>
                  <ProcessorCard
                    id="dsp-eq"
                    titleKey="dsp.eq.title"
                    isEnabled
                    onToggle={nothing}
                  >
                    <DspEqCard
                      eq={eq}
                      sampleRate={48_000}
                      onChange={nothing}
                      onCommit={nothing}
                    />
                  </ProcessorCard>
                </LiveAudioPicture>
              ),
            }
          : undefined
      }
    />
  );
}
