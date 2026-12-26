/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import log from 'electron-log';
import fs from 'fs';
import type { TAudioEngine } from '../common/audioEngine';
import { IDeviceProfileSettings, IState } from '../common/constants';
import { ENGINE_READS_NONE, engineReadsOf } from '../common/dsp/engineLine';
import {
  createApoGuard,
  isApoOnAnyOutput,
  isApoSwitchedOff,
} from './apoSwitchOff';
import {
  loadAudioEnginePreference,
  migrateAudioEnginePreference,
  saveAudioEnginePreference,
} from './audioEngineStore';
import { createAutomaticSetup } from './automaticSetup';
import { createEngineLoadRepair } from './engineLoadRepair';
import neutraliseEngine from './engineNeutralise';
import { createEngineOutputRepair } from './engineOutputRepair';
import { runEngineSetup } from './engineSetup';
import { readAudioEngineStatus } from './engineStatus';
import { registerAudioEngineIpc, TReflushResult } from './ipc/audioEngine';
import { registerCurveComparisonIpc } from './ipc/curveComparison';
import { registerMicSoundIpc } from './ipc/micSound';
import { createMicFacts } from './micFacts';
import { registerWindowsMicIpc } from './ipc/windowsMic';
import { createWindowsMic } from './windowsMic';
import { registerTrebleDesignIpc } from './ipc/trebleDesign';
import type { IMainSession } from './mainSession';
import {
  forgetApoInstall,
  getConfigPath,
  getFluidEngineDllPath,
  isEngineInstalled,
  isEqualizerAPOInstalled,
  readMicEffectsEnabled,
} from './registry';
import {
  writeSystemDspChain,
  writeLegacySystemDspChain,
} from './systemDspChain';
import { createOutputSoundStore } from './outputSoundStore';
import { getStateForAudioDevice } from './deviceProfiles';
import { flushOutputDsp } from './outputDsp';
import acceptOutputDspEdit from './outputDspEdit';
import type { IOutputEditor } from '../common/outputSettings';

/**
 * Which engine this launch writes to, before anything can ask for a config
 * directory.
 *
 * Asked once the app is ready rather than at module scope because the answer
 * needs a registry probe, and before the window because the first thing the
 * renderer does is a health check — which is the first flush of the launch and
 * must already know where to write.
 *
 * The rule itself lives in `migrateAudioEnginePreference`, where it can be
 * held to all four of its cells; this is the machine it is asked about. The
 * probes are only run when the file has no answer — a recorded preference is
 * obeyed whatever the machine looks like.
 */
export const chooseLaunchEngine = async (
  userDataDir: string,
): Promise<TAudioEngine | null> => {
  const enginePreference = loadAudioEnginePreference(userDataDir);
  // Linux has one engine, its own, whatever an earlier build recorded (the
  // Linux build used to record Equalizer APO, which does not exist there).
  if (process.platform === 'linux') {
    if (enginePreference.engine !== 'fluid') {
      try {
        saveAudioEnginePreference(userDataDir, 'fluid');
      } catch (error) {
        log.error('Could not record the Linux engine preference', error);
      }
    }
    return 'fluid';
  }
  const isWindows = process.platform === 'win32';
  const unanswered = enginePreference.engine === null && isWindows;
  // A registry that will not answer is an Equalizer APO not found, as the
  // engine card takes it (`probeApoInstalled`). This is the first thing the
  // launch does: a computer whose policy blocks the script host the probe
  // runs on opened no window and no tray icon, and said nothing.
  const probeApo = () =>
    isEqualizerAPOInstalled().catch((error: unknown) => {
      log.error('Equalizer APO install probe failed at launch', error);
      return false;
    });
  const migration = migrateAudioEnginePreference(enginePreference, {
    isWindows,
    apoInstalled: unanswered ? await probeApo() : false,
    fluidInstalled: unanswered && fs.existsSync(getFluidEngineDllPath()),
  });
  if (migration.persist && migration.engine !== null) {
    try {
      saveAudioEnginePreference(userDataDir, migration.engine);
    } catch (error) {
      // A read-only or full %APPDATA% must not take the launch down with it.
      // This write only settles the question for NEXT time; the answer for
      // this session is the one returned, and letting the throw escape would
      // abort the rest of `onAppReady` — no window, no tray, no message, on a
      // machine where nothing is actually wrong with the audio.
      log.error(
        'Could not record the migrated audio engine preference',
        userDataDir,
        error,
      );
    }
  }
  return migration.engine;
};

export interface IEngineServicesDeps {
  userDataDir: string;
  state: IState;
  session: IMainSession;
  deviceProfileSettings: IDeviceProfileSettings;
  presetDirForDevice: (deviceId: string) => string;
  /** Rewrites the current state into whichever engine is chosen now. */
  reflush: () => Promise<TReflushResult>;
  /** A switch of engine finished — `IAudioEngineIpcDeps.onSwitched`. */
  onEngineSwitched: () => void;
  /** Whether the Mic part is switched on (`common/features.ts`). */
  isMicOn: () => boolean;
}

/**
 * The engine the session writes to: switching it, repairing it, and the two
 * things the window asks of the FluidEQ Engine's folder alone.
 */
export const registerEngineServices = ({
  userDataDir,
  state,
  session,
  deviceProfileSettings,
  presetDirForDevice,
  reflush,
  onEngineSwitched,
  isMicOn,
}: IEngineServicesDeps) => {
  const outputSound = createOutputSoundStore(
    state,
    session,
    deviceProfileSettings,
    presetDirForDevice,
    userDataDir,
  );
  const dspTarget = (): IOutputEditor | undefined =>
    session.activeAudioDevice
      ? {
          device: session.activeAudioDevice,
          generation: session.outputEditGeneration ?? 0,
        }
      : undefined;
  /**
   * A rack that rides the curve it goes with — a preset picked, a song's
   * sound, a draft — recorded as the output's rack and saved before the
   * flush that writes the curve, so that one flush writes both, the rack
   * first (`flushDeviceProfiles`). Sent apart, the curve was heard for 90 to
   * 480 ms under the rack before it (engine.log, 2026-12-14): a None-to-
   * preset pick's boost with no Maximizer over it.
   *
   * The window's store still sends the same rack after it
   * (`SET_SYSTEM_DSP_CHAIN`): its files are the ones just written, so nothing
   * new reaches the engine, and its answer is what the DSP page shows; an
   * engine older than 1.19 plays the one root rack only that message writes.
   * A rack for another editor is left to that message to refuse.
   */
  const stageOutputDsp = (candidate: unknown): void => {
    const target = dspTarget();
    const edit = target ? acceptOutputDspEdit(candidate, target) : undefined;
    if (!edit) {
      return;
    }
    outputSound.saveDsp(edit).catch((error: unknown) => {
      log.error('Could not save the output DSP settings', error);
    });
  };
  const flushOutputSound = async () => {
    const result = await reflush();
    if (!result.ok) {
      throw new Error('Could not apply the output sound.');
    }
  };
  /**
   * The one gate every automatic elevated run passes through: the two halves
   * of the Equalizer APO switch-off and both engine repairs, so no two of them
   * put two Windows prompts up for one thing (`automaticSetup.ts`).
   */
  const automaticSetup = createAutomaticSetup();

  /**
   * One engine in Windows' effect lists, kept that way for the whole session —
   * see `createApoGuard`. Fed by the device list, re-read on every output
   * change Windows reports and whenever the window is come back to, so
   * Equalizer APO's Device Selector being run while FluidEQ is open is noticed
   * on the way back from it.
   */
  const apoGuard = createApoGuard({
    getEngine: () => session.audioEngine,
    runEngineSetup,
    automatic: automaticSetup,
  });

  registerCurveComparisonIpc({
    state,
    getEngine: () => session.audioEngine,
    getStatus: () => readAudioEngineStatus(userDataDir, session.audioEngine),
    getConfigPath: () => getConfigPath('fluid'),
    isSwitching: () => session.engineSwitching,
    getOutputGuid: () => session.activeAudioDevice?.guid,
    persist: outputSound.persist,
    getEditGeneration: () => session.outputEditGeneration ?? 0,
    flush: flushOutputSound,
  });

  registerTrebleDesignIpc({
    state,
    getOutputGuid: () => session.activeAudioDevice?.guid,
    persist: outputSound.persist,
    getEditGeneration: () => session.outputEditGeneration ?? 0,
    flush: flushOutputSound,
    getEngine: () => session.audioEngine,
    getConfigPath: () => getConfigPath('fluid'),
  });

  const engineIpc = registerAudioEngineIpc({
    userDataDir,
    getEngine: () => session.audioEngine,
    setEngine: (engine) => {
      session.audioEngine = engine;
      // The cached directory belongs to the engine being left. Kept, it would
      // send the next flush — the reflush this switch is about to run — into
      // the folder the app has just finished neutralising.
      session.configPath = '';
      // And Equalizer APO's installation is asked of the registry again: the
      // session keeps it between switches (`registry.ts`), and a switch is
      // where somebody who has just installed or moved it comes back to it.
      forgetApoInstall();
    },
    setSwitching: (isSwitching) => {
      session.engineSwitching = isSwitching;
    },
    isSwitching: () => session.engineSwitching,
    getConfigPath,
    isEngineInstalled,
    reflush,
    runEngineSetup,
    readAudioEngineStatus,
    neutraliseEngine: (other) =>
      neutraliseEngine(other, deviceProfileSettings, presetDirForDevice),
    writeSystemDspChain,
    writeLegacySystemDspChain,
    getDspTarget: dspTarget,
    getPlaybackGuid: () => session.playbackAudioDevice?.guid,
    saveOutputDsp: outputSound.saveDsp,
    isOutputDspCurrent: (edit) =>
      session.outputDspOverrides?.get(edit.deviceId) === edit.settings,
    writeOutputDsp: (configDirPath, edit) => {
      const device =
        session.audioDevices?.find((entry) => entry.id === edit.deviceId) ??
        (session.activeAudioDevice?.id === edit.deviceId
          ? session.activeAudioDevice
          : undefined);
      if (!device) {
        return Promise.reject(new Error('The output is no longer available.'));
      }
      const outputState =
        session.activeAudioDeviceId === edit.deviceId
          ? state
          : (session.outputStateOverrides?.get(edit.deviceId) ??
            getStateForAudioDevice(
              deviceProfileSettings,
              edit.deviceId,
              presetDirForDevice,
            ));
      const assignment = deviceProfileSettings.assignments[edit.deviceId];
      return flushOutputDsp({
        configDirPath,
        settings: {
          ...deviceProfileSettings,
          assignments: assignment ? { [edit.deviceId]: assignment } : {},
        },
        presetDirForDevice,
        outputs: [device],
        activeOverride: {
          deviceId: device.id,
          devicePattern: device.guid,
          state: structuredClone(outputState),
        },
        isEnabled: state.isEnabled,
        dspOverrides: new Map([[edit.deviceId, edit.settings]]),
        stateOverrides: session.outputStateOverrides,
        systemRackEnabled: session.systemRackEnabled,
        engineVersion: session.installedEngineVersion,
      });
    },
    isApoOnAnyOutput,
    isApoSwitchedOff,
    repairEngineLoading: createEngineLoadRepair({
      getEngine: () => session.audioEngine,
      runEngineSetup,
      automatic: automaticSetup,
    }).check,
    repairEngineOutput: createEngineOutputRepair({
      getEngine: () => session.audioEngine,
      readStatus: () => readAudioEngineStatus(userDataDir, session.audioEngine),
      runEngineSetup,
      automatic: automaticSetup,
    }).repair,
    automatic: automaticSetup,
    onSwitched: () => {
      onEngineSwitched();
      // The microphones' racks follow the switch like the outputs': written
      // into the FluidEQ Engine's folder when it is the one chosen now.
      micSound
        .republish()
        .catch((error: unknown) =>
          log.error('Could not write the microphones’ racks', error),
        );
    },
  });
  session.installedEngineVersion = engineIpc.installedEngineVersion;

  const micFacts = createMicFacts();
  registerWindowsMicIpc(createWindowsMic());
  const micSound = registerMicSoundIpc({
    userDataDir,
    getEngine: () => session.audioEngine,
    isSwitching: () => session.engineSwitching,
    isEngineInstalled,
    getConfigPath,
    readMicEffects: readMicEffectsEnabled,
    isMicOn,
    readMicFacts: micFacts.read,
    engineReads: async () => {
      try {
        return engineReadsOf(await engineIpc.installedEngineVersion());
      } catch (error) {
        log.warn('Writing the mic racks without their newer stages', error);
        return ENGINE_READS_NONE;
      }
    },
    writeSystemDspChain,
  });
  /**
   * At launch, like the outputs' racks: the quit reset deleted every
   * endpoint's file, and a mic must come back with its sound. Called by
   * main once the launch engine is chosen (`onAppReady`), never from here:
   * this runs at module load, when no engine is chosen yet, and a write then
   * answered "not the FluidEQ Engine" and wrote nothing — after every start
   * the mic passed through untouched until a dial on its tab was moved
   * (2026-11-22, Ivan's Kraken: attached, and no rack file in the folder).
   */
  const republishMicRacks = (): void => {
    micSound
      .republish()
      .catch((error: unknown) =>
        log.error('Could not write the microphones’ racks', error),
      );
  };

  return { apoGuard, republishMicRacks, stageOutputDsp };
};
