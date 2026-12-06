/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { ISceneFrame } from '../graph/sceneGl';

export interface IStarterPart {
  key: string;
  name: TranslationKey;
  /** What the part of the starter does with it. */
  does: TranslationKey;
  /** Which edge of the stage, and which row: the top, the orb's, the floor. */
  side: 'left' | 'right';
  row: 'sky' | 'orb' | 'floor';
  value: (frame: ISceneFrame) => number;
}

/**
 * Each part of the starter and what it listens to, in the order the scene's
 * own comments number them (`studioStarterSource.ts`). The rows stand at the
 * heights of the parts they name: the sky at the top, the orb's middle at
 * 0.6 of the panel, the floor under 0.26.
 */
const SKY_AND_ORB: readonly IStarterPart[] = [
  {
    key: 'mids',
    name: 'studio.meter.mid',
    does: 'studioStarter.label.mids',
    side: 'left',
    row: 'sky',
    value: (frame) => frame.bands[1],
  },
  {
    key: 'treble',
    name: 'studio.meter.treble',
    does: 'studioStarter.label.treble',
    side: 'right',
    row: 'sky',
    value: (frame) => frame.bands[2],
  },
  {
    key: 'bass',
    name: 'studio.meter.bass',
    does: 'studioStarter.label.bass',
    side: 'left',
    row: 'orb',
    value: (frame) => frame.bands[0],
  },
];

const beat: IStarterPart = {
  key: 'beat',
  name: 'studio.meter.beat',
  does: 'studioStarter.label.beat',
  side: 'left',
  row: 'floor',
  value: (frame) => frame.rhythm?.kick ?? frame.beat,
};

/** The starter New project writes: its spectrum stands on the horizon. */
export const STARTER_PARTS: readonly IStarterPart[] = [
  ...SKY_AND_ORB,
  {
    key: 'spectrum',
    name: 'studioStarter.spectrum',
    does: 'studioStarter.label.bars',
    side: 'right',
    row: 'orb',
    value: (frame) => frame.level,
  },
  beat,
  {
    key: 'drop',
    name: 'studio.meter.drop',
    does: 'studioStarter.label.barsDrop',
    side: 'right',
    row: 'floor',
    value: (frame) => frame.rhythm?.drop ?? 0,
  },
];

/**
 * Every starter before 2026-12-06, still untouched in the projects made
 * with it: its spectrum is a ring round the orb.
 */
export const RING_STARTER_PARTS: readonly IStarterPart[] = [
  ...SKY_AND_ORB,
  {
    key: 'spectrum',
    name: 'studioStarter.spectrum',
    does: 'studioStarter.label.spectrum',
    side: 'right',
    row: 'orb',
    value: (frame) => frame.level,
  },
  beat,
  {
    key: 'drop',
    name: 'studio.meter.drop',
    does: 'studioStarter.label.drop',
    side: 'right',
    row: 'floor',
    value: (frame) => frame.rhythm?.drop ?? 0,
  },
];
