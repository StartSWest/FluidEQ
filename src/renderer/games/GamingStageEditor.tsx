/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { clampDspSettings, IDspSettings } from '../../common/dsp/chain';
import DspCurveStage from '../dsp/DspCurveStage';
import DspStageCards from '../dsp/DspStageCards';
import { DspPresetScopeProvider } from '../dsp/presetScope';
import { isRackStage, type TRackStage } from '../dsp/sections';
import {
  applyDspSettings,
  persistDspSettings,
  readDspSettings,
  useDspSettings,
} from '../dsp/store';
import useNativeMeters from '../dsp/useNativeMeters';
import { useDspPageRoomLive } from '../dsp/useRoomLive';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import { useListenedOutput } from '../utils/useListenedOutput';
import type { TGamingStage } from './gamingStages';
import DspHeadsetStage from '../dsp/DspHeadsetStage';
import { editedRack } from '../../common/dsp/rackEdited';

/** The stages that can be soloed, and switching every one of them off. */
const withoutIsolate = (rack: IDspSettings): IDspSettings => ({
  ...rack,
  denoise: { ...rack.denoise, isolate: false },
  deEsser: { ...rack.deEsser, isolate: false },
  eq: { ...rack.eq, isolate: false },
  knobEq: { ...rack.knobEq, isolate: false },
  footsteps: { ...rack.footsteps, isolate: false },
  exciter: { ...rack.exciter, isolate: false },
  bassForge: { ...rack.bassForge, isolate: false },
  bassPunch: { ...rack.bassPunch, isolate: false },
});

const isSoloing = (rack: IDspSettings): boolean =>
  rack.denoise.isolate ||
  rack.deEsser.isolate ||
  rack.eq.isolate ||
  rack.knobEq.isolate ||
  rack.footsteps.isolate ||
  rack.exciter.isolate ||
  rack.bassForge.isolate ||
  rack.bassPunch.isolate;

/**
 * An edit of the rack playing now - the game's own while its sound is on -
 * from a stage's card or from its switch on the Lab's rail alike.
 */
export const patchPlayingRack = (
  next: Partial<IDspSettings>,
  preservePreset = false,
) => {
  const rack = readDspSettings();
  applyDspSettings(
    clampDspSettings({
      ...rack,
      ...next,
      ...(preservePreset ? {} : editedRack(rack)),
    }),
  );
};

/**
 * One stage of the game's rack, as the DSP page draws it, editing the rack
 * playing now — which is the game's own while its sound is on.
 *
 * A solo cannot outlive the stage it was switched on from: leaving the
 * stage, or the Gaming Lab, with the Game filter's Isolate on would keep
 * playing only what it lifts with the switch out of sight (DspPanel does
 * the same for its own pages).
 *
 * The engine's analysis is asked for here, as the DSP page asks for it
 * (`useNativeMeters`): it runs only for a surface that draws it, and without
 * the ask every card's graph and meter stood still (Ivan, 2026-11-03:
 * "nothing moves").
 *
 * Every stage's preset picker here lists the gaming presets (10. DSP's
 * `DspPresetScopeProvider`, Ivan, 2026-11-03: the Gaming tab's rack shows
 * only gaming-tuned presets); the DSP page keeps the music ones.
 */
const GamingRackStage = ({ section }: { section: TRackStage }) => {
  useNativeMeters();
  const rack = useDspSettings();
  const audioEngine = useKnownAudioEngineStatus();
  const isSystemWide = audioEngine?.engine === 'fluid';
  const listened = useListenedOutput(isSystemWide, 'editor');
  const roomLive = useDspPageRoomLive(listened, rack);
  const latest = useRef(rack);
  latest.current = rack;

  useEffect(
    () => () => {
      if (isSoloing(latest.current)) {
        applyDspSettings(withoutIsolate(latest.current));
        persistDspSettings();
      }
    },
    [section],
  );

  return (
    <div className="dsp-stage">
      <DspPresetScopeProvider scope="gaming">
        <DspStageCards
          section={section}
          settings={rack}
          onPatch={patchPlayingRack}
          onCommit={persistDspSettings}
          isSystemWide={isSystemWide}
          roomLive={roomLive}
        />
      </DspPresetScopeProvider>
    </div>
  );
};

interface IGamingStageEditorProps {
  stage: TGamingStage;
  /** The game whose copy is the sound on, named on its curve. */
  gameName: string;
}

/**
 * The chosen part of a game's sound, edited where the game is chosen, while
 * the game's own sound is the one on (`GamingStageWaiting` stands here
 * otherwise).
 *
 * Every editor here is the one the DSP page uses — its stage cards and its
 * Curve card — working on the sound playing now, which is the game's copy:
 * every edit is saved into it. The EQ page's editor and the old Curve part
 * (the curve chips over My curves) were taken out with the Lab's Sound group
 * (Ivan, 2026-12-02, "One Curve filter"): a game has one curve, edited here,
 * and My curves are one of the places it can start from.
 */
const GamingStageEditor = ({ stage, gameName }: IGamingStageEditorProps) => {
  // A stage's card, in the stage's frame the Curve's stands in too.
  if (stage === 'headset') {
    return (
      <div className="gaming-editor gaming-editor--rack">
        <div className="dsp-stage">
          <DspHeadsetStage isGame />
        </div>
      </div>
    );
  }
  if (stage === 'curve') {
    return (
      <div className="gaming-editor gaming-editor--rack">
        <div className="dsp-stage">
          <DspCurveStage id="gaming-curve" game={gameName} />
        </div>
      </div>
    );
  }
  // The EQ part has no editor of its own any more: a game's bands are in its
  // curve. Nothing lists it, so nothing opens it.
  if (stage === 'mainEq' || !isRackStage(stage)) {
    return null;
  }
  return (
    <div className="gaming-editor gaming-editor--rack">
      <GamingRackStage section={stage} />
    </div>
  );
};

export default GamingStageEditor;
