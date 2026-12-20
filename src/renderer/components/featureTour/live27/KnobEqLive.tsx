/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useContext, useEffect, useState, type ReactNode } from 'react';
import {
  KNOB_EQ_DEFAULTS,
  type IKnobEqSettings,
} from '../../../../common/dsp/knobEqStage';
import { LiveAudioPicture } from '../../../audio/LiveAudioContext';
import {
  createLiveFrameStore,
  type ILiveAudioFrame,
} from '../../../audio/liveFrameStore';
import { ProcessorCard } from '../../../dsp/DspControls';
import DspKnobEqBar from '../../../dsp/DspKnobEqBar';
import DspKnobEqFace from '../../../dsp/DspKnobEqFace';
import DspKnobEqIsolate from '../../../dsp/DspKnobEqIsolate';
import { prefersReducedMotion } from '../../../utils/bandReveal';
import { TourClock } from '../useTourFrames';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import useTurning from '../walk/useTurning';
import TourDspPage from './window/TourDspPage';

/**
 * The knob EQ, walked in the window: its row in the DSP page's rail, a
 * range's knobs turned, Texture and its five sound textures with the needles
 * over them, and then Isolate, which plays only what the stage changes: the
 * needles fall to that.
 *
 * The card is the app's own bar, switch and plate (`DspKnobEqBar`,
 * `DspKnobEqIsolate`, `DspKnobEqFace`) on settings made here. Not
 * `DspKnobEqCard`: that one reads the reader's engine and would print
 * "needs the newest engine" in a picture. The needles read levels made up
 * here, never the reader's output (`LiveAudioPicture` opens nothing).
 */
const RAIL_ROW = '[data-dsp-section="knobEq"]';
const STAGE = '.dsp-stage';
const CARD = '#dsp-knob-eq';
const BASS = '.dsp-knob-eq__range:nth-child(1)';
const TREBLE = '.dsp-knob-eq__range:nth-child(3)';
const TEXTURE = '.dsp-knob-eq__range--texture';
const TAPE_LAMP = '.dsp-knob-eq__voice:nth-child(2)';
const NEEDLES = '.dsp-knob-eq__meters';
const ISOLATE = '#dsp-knob-eq .dsp-monitor-isolate';

export const KNOB_EQ_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: RAIL_ROW, press: 'left' },
  { point: 1, seconds: 2.6, focus: STAGE, spot: BASS },
  { point: 1, seconds: 2.6, focus: STAGE, spot: TREBLE },
  { point: 2, seconds: 2.6, focus: CARD, spot: TEXTURE },
  { point: 2, seconds: 2.4, focus: CARD, spot: TAPE_LAMP, press: 'left' },
  { point: 2, seconds: 3.2, focus: CARD, spot: NEEDLES },
  { point: 3, seconds: 2.6, focus: CARD, spot: ISOLATE, press: 'left' },
  { point: 3, seconds: 3.4, focus: CARD, spot: NEEDLES },
];
const OPEN = 1;
const TREBLE_UP = 2;
const TEXTURED = 3;
const ON_TAPE = 5;
const ISOLATED = 7;
/**
 * How far under the whole sound what the stage changes plays, in the
 * picture: a few decibels of bass and a little Texture are a small part of
 * a record, and the needles say so.
 */
const ISOLATED_DB = -9;
/** The stage open, its knobs turned, Tape lit and the needles over it. */
export const KNOB_EQ_STILL = ON_TAPE;

/** Texture once step 2 has turned it up, and once Tape is lit. */
const TEXTURE_UP = 0.45;
const TEXTURE_ON_TAPE = 0.6;

/**
 * The knobs as the walk has left them at a moment, Texture this far turned
 * up (0 to 1) while its moment plays.
 */
const settingsAt = (shot: number, textureTurn: number): IKnobEqSettings => {
  let texture = 0;
  if (shot === TEXTURED) {
    texture = TEXTURE_UP * textureTurn;
  } else if (shot > TEXTURED) {
    texture = shot >= ON_TAPE ? TEXTURE_ON_TAPE : TEXTURE_UP;
  }
  return {
    ...KNOB_EQ_DEFAULTS,
    enabled: true,
    bass: { ...KNOB_EQ_DEFAULTS.bass, gainDb: 4, frequencyHz: 90 },
    treble: {
      ...KNOB_EQ_DEFAULTS.treble,
      gainDb: shot >= TREBLE_UP ? 2.5 : 0,
    },
    texture,
    voice: shot >= ON_TAPE ? 'tape' : 'valve',
    isolate: shot >= ISOLATED,
  };
};

/**
 * The output's level, made up: about where levelled music plays, `lift`
 * decibels from it, swaying with a slow beat so the needles are seen to be
 * needles.
 */
const levelsAt = (now: number, lift: number): ILiveAudioFrame => {
  const sway = lift + 2.5 * Math.sin(now / 420) + 1.5 * Math.sin(now / 130);
  // A record's peaks stand some ten decibels over its average.
  const level = (averageDb: number) => ({
    levelDb: averageDb + 10,
    peakDb: averageDb + 11,
    isClipping: false,
    averageDb,
  });
  return {
    graphPoints: [],
    isClipping: false,
    outputLevels: [level(-13 + sway), level(-12 + sway * 0.8)],
    points: [],
    waveform: [],
  };
};

/**
 * Its children's meters read the made-up level: one frame per painted frame
 * while the walk runs, and one level to stand at while it is paused or the
 * app's Animations are off, so a still picture has needles that have risen.
 */
function MadeUpLevel({
  lift,
  children,
}: {
  /** Decibels from where the music plays: under it while Isolate is on. */
  lift: number;
  children: ReactNode;
}) {
  const { isPaused } = useContext(TourClock);
  const [frames] = useState(() => createLiveFrameStore(levelsAt(0, lift)));
  useEffect(() => {
    if (isPaused || prefersReducedMotion()) {
      // A frame of its own values, or the store drops it as nothing new.
      frames.publish(levelsAt(700, lift));
      return undefined;
    }
    let painted = 0;
    const next = (now: number) => {
      frames.publish(levelsAt(now, lift));
      painted = requestAnimationFrame(next);
    };
    painted = requestAnimationFrame(next);
    return () => cancelAnimationFrame(painted);
  }, [frames, isPaused, lift]);
  return <LiveAudioPicture frames={frames}>{children}</LiveAudioPicture>;
}

const nothing = () => undefined;

function KnobEqCard({ knobEq }: { knobEq: IKnobEqSettings }) {
  return (
    <MadeUpLevel lift={knobEq.isolate ? ISOLATED_DB : 0}>
      <ProcessorCard
        id="dsp-knob-eq"
        titleKey="dsp.knobEq.title"
        isEnabled={knobEq.enabled}
        onToggle={nothing}
        toolbar={
          <DspKnobEqBar knobEq={knobEq} onChange={nothing} onCommit={nothing} />
        }
        beforePower={
          <DspKnobEqIsolate
            knobEq={knobEq}
            onPatch={nothing}
            onCommit={nothing}
          />
        }
      >
        <DspKnobEqFace knobEq={knobEq} onPatch={nothing} onCommit={nothing} />
      </ProcessorCard>
    </MadeUpLevel>
  );
}

export default function KnobEqLive({ shot }: IWalkDrawingProps) {
  // Step 2 says to turn Texture up: its knob goes round while it is lit.
  const textureTurn = useTurning(shot === TEXTURED);
  return (
    <TourDspPage
      graph={230}
      open={
        shot >= OPEN
          ? {
              section: 'knobEq',
              isOn: true,
              card: <KnobEqCard knobEq={settingsAt(shot, textureTurn)} />,
            }
          : undefined
      }
    />
  );
}
