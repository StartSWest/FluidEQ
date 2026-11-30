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
import type { TAudioEngine } from '../common/audioEngine';
import ChannelEnum from '../common/channels';
import { IDeviceProfileSettings, IPresetV2, IState } from '../common/constants';
import { ErrorCode } from '../common/errors';
import { TError, TSuccess } from '../renderer/utils/equalizerApi';
import { handleError, isErrorReply, type TReplySink } from './updateReply';
import type { TApoDiskSync } from './apoDiskSync';
import { IActiveStateOverride, ISessionHeadroom } from './deviceProfiles';
import { flushDeviceProfiles } from './deviceProfileFlush';
import { getResolvedPreAmp, save, savePreset } from './flush';
import type { TReflushResult } from './ipc/audioEngine';
import type { IMainSession } from './mainSession';
import { getAutomaticPresetName } from './profileStore';
import { ownPreset } from './songSoundLoan';
import { getConfigPath, isEngineInstalled } from './registry';

export interface IUpdatePathDeps {
  state: IState;
  session: IMainSession;
  deviceProfileSettings: IDeviceProfileSettings;
  userDataDir: string;
  diskSync: TApoDiskSync;
  presetDirForDevice: (deviceId: string) => string;
  getCurrentPreset: () => IPresetV2;
  sessionHeadroom: () => ISessionHeadroom;
  attachPresetToActiveDevice: (presetName: string) => boolean;
  /**
   * After every change this path completes: the core's jobs that follow the
   * sound read it from here (Auto normalize on Equalizer APO, `main.ts`).
   */
  onUpdated?: () => void;
}

/**
 * The one way a change reaches the engine: the state, the attached profile and
 * the config written together, and the request answered once they are.
 */
export const createUpdatePath = ({
  state,
  session,
  deviceProfileSettings,
  userDataDir,
  diskSync,
  presetDirForDevice,
  getCurrentPreset,
  sessionHeadroom,
  attachPresetToActiveDevice,
  onUpdated,
}: IUpdatePathDeps) => {
  /** The newest flush asked for: what a caller that must see it land waits on. */
  let lastFlush: Promise<void> = Promise.resolve();

  const updateConfigPath = async (
    event: TReplySink,
    channel: ChannelEnum | string,
  ) => {
    const engine = session.audioEngine;
    if (engine === null) {
      handleError(event, channel, ErrorCode.AUDIO_ENGINE_NOT_CHOSEN);
      return false;
    }
    // Before `getConfigPath`, not after, because under 'fluid' that call
    // CREATES the directory it hands back. A machine that has never had the
    // engine would otherwise end up with its folder under %ProgramData% and a
    // file watcher on it, for an engine that is not there to read any of it.
    //
    // A probe that throws — the registry read behind Equalizer APO's answer —
    // counts as not installed: the banner it raises has a Retry, while the
    // rejection used to escape every handler that calls this and end the whole
    // main process.
    const installed = await isEngineInstalled(engine).catch(
      (error: unknown) => {
        log.error(
          `Could not tell whether the ${engine} engine is installed`,
          error,
        );
        return false;
      },
    );
    if (!installed) {
      handleError(
        event,
        channel,
        engine === 'fluid'
          ? ErrorCode.FLUID_ENGINE_NOT_INSTALLED
          : ErrorCode.EQUALIZER_APO_NOT_INSTALLED,
      );
      return false;
    }
    try {
      // The chosen engine's directory, resolved once and cached. Under 'fluid'
      // this is a computed path; under 'apo' it is the registry lookup, which
      // throws when Equalizer APO is not installed.
      session.configPath = await getConfigPath(engine);
      // Watching before the include is read, so a change to config.txt after
      // the read is one the watcher reports.
      diskSync.startApoConfigWatcher();
      await diskSync.configInclude.ensure(session.configPath);
    } catch (e) {
      handleError(event, channel, ErrorCode.CONFIG_NOT_FOUND);
      return false;
    }
    return true;
  };

  /**
   * The chosen engine, when it is there to be written to; answered with the
   * reason, and undefined, when it is not.
   *
   * Asked on every change, because it can be uninstalled while the app is
   * running. Under 'fluid' this is a file check plus the helper's last word
   * on the registration, and no registry probe: Equalizer APO being absent is
   * not a failure when it is not the engine being written to. Under 'apo' it
   * is a file check too, once the registry has answered for the session
   * (`registry.ts`).
   */
  const writableEngine = async (
    event: TReplySink,
    channel: ChannelEnum | string,
  ) => {
    const engine = session.audioEngine;
    if (engine === null) {
      handleError(event, channel, ErrorCode.AUDIO_ENGINE_NOT_CHOSEN);
      return undefined;
    }
    if (!(await isEngineInstalled(engine))) {
      handleError(
        event,
        channel,
        engine === 'fluid'
          ? ErrorCode.FLUID_ENGINE_NOT_INSTALLED
          : ErrorCode.EQUALIZER_APO_NOT_INSTALLED,
      );
      return undefined;
    }
    return engine;
  };

  /** The engine's folder found and watched, and its include in place. */
  const prepareConfig = async (engine: TAudioEngine) => {
    if (!session.configPath) {
      session.configPath = await getConfigPath(engine);
    }
    diskSync.startApoConfigWatcher();
    await diskSync.configInclude.ensure(session.configPath);
  };

  /**
   * Keep the root state, the disabled slider and the generated APO line on
   * the same automatic value. The writer derives this independently as its
   * final safety check; synchronizing here prevents the stored manual preamp
   * from surviving underneath an enabled Auto normalize switch.
   */
  const syncAutoPreAmp = () => {
    if (state.isAutoPreAmpOn && session.audioEngine !== 'fluid') {
      state.preAmp = getResolvedPreAmp(state);
    }
  };

  /**
   * Write what the outputs play: the active one from the live state while
   * the session holds it apart from its profile, every other from its own.
   */
  const playOutputs = (channel: ChannelEnum | string) => {
    const activeDevicePattern =
      session.activeAudioDevice?.guid ||
      session.activeAudioDevice?.name ||
      session.activeAudioDeviceId;
    const activeOverride: IActiveStateOverride | undefined =
      session.hasActiveSessionOverride && activeDevicePattern
        ? {
            deviceId: session.activeAudioDeviceId,
            deviceName: session.activeAudioDevice?.name,
            devicePattern: activeDevicePattern,
            state,
          }
        : undefined;
    if (session.activeAudioDeviceId) {
      if (activeOverride) {
        session.outputStateOverrides ??= new Map();
        session.outputStateOverrides.set(
          session.activeAudioDeviceId,
          structuredClone(state),
        );
      } else {
        session.outputStateOverrides?.delete(session.activeAudioDeviceId);
      }
    }
    // Flush changes to the engine's config. Once: overlapping requests are
    // the writer's to coalesce, not a race to retry (see
    // `followOutputs.ts`).
    //
    // Skipped mid-switch: `session.configPath` still points at the engine
    // being left, whose directory has just been neutralised, and writing the
    // live chain into it would make that engine audible again alongside the
    // new one. Everything else still happens — the profile is saved, the
    // reply is a success — because the state is real; only its destination
    // is in doubt, and the reflush that ends the switch settles that.
    //
    // Not waited on before the reply. The window sends a band's next
    // position only once this one is answered, and the flush resolves only
    // when every output's files have landed: 60 to 400 ms on Ivan's 24
    // outputs, paid twice per drag step (frequency, then gain), so the
    // sound trailed the hand by whole seconds (2026-10-15: "the EQ changes
    // needs to be instant"). The writer already keeps only the newest
    // snapshot and serializes them, so answering at once loses nothing;
    // a write that fails is logged here, and the reflush that ends an
    // engine switch, which has to know, waits on `lastFlush` itself.
    if (session.engineSwitching) {
      return;
    }
    lastFlush = flushDeviceProfiles(
      deviceProfileSettings,
      presetDirForDevice,
      session.configPath,
      activeOverride,
      state.isEnabled,
      sessionHeadroom(),
      session.audioDevices ?? session.secondOutputDevices,
      {
        writeDsp: session.audioEngine === 'fluid',
        dspOverrides: session.outputDspOverrides,
        stateOverrides: session.outputStateOverrides,
        systemRackEnabled: session.systemRackEnabled,
        engineVersion: session.installedEngineVersion,
      },
    );
    lastFlush.catch((error: unknown) => {
      log.error(`The engine's files did not all land after ${channel}`, error);
    });
  };

  const handleUpdateHelperCore = async <T>(
    event: TReplySink,
    channel: ChannelEnum | string,
    response: T,
    syncActiveProfile = false,
    useActiveSessionOverride = false,
  ) => {
    const editorGeneration = session.outputEditGeneration;
    const engine = await writableEngine(event, channel);
    if (engine === undefined) {
      return;
    }

    try {
      await prepareConfig(engine);
      // A newly opened editor owns state now; never save it as the old edit.
      if (session.outputEditGeneration !== editorGeneration) {
        event.reply(channel, { result: response });
        return;
      }
      syncAutoPreAmp();
      const shouldPersistProfile =
        syncActiveProfile || useActiveSessionOverride;
      let assignment =
        deviceProfileSettings.assignments[session.activeAudioDeviceId];
      if (shouldPersistProfile && !assignment && session.activeAudioDeviceId) {
        const automaticPresetName = getAutomaticPresetName(
          session.activeAudioDeviceId,
        );
        attachPresetToActiveDevice(automaticPresetName);
        assignment =
          deviceProfileSettings.assignments[session.activeAudioDeviceId];
      }
      if (shouldPersistProfile && assignment) {
        // Every edit lands in the attached profile, named or automatic. The
        // user's manually saved copy is kept separately (see
        // savePresetBaseline in the SAVE_PRESET handler), so auto-saving here
        // can always be undone and never costs them the version they chose to
        // keep.
        savePreset(
          assignment.presetName,
          // The listener's own bands, Tone and preset while a song's are lent:
          // the profile is theirs (`songSoundLoan.ts`).
          ownPreset(getCurrentPreset(), state),
          presetDirForDevice(assignment.deviceId),
          String(channel),
        );
        session.hasActiveSessionOverride = false;
      } else if (
        shouldPersistProfile &&
        !assignment &&
        session.activeAudioDeviceId
      ) {
        // An output without a profile still needs edits applied immediately.
        // Keep this override scoped to the current endpoint until it gets
        // assigned by explicit profile load or manual save.
        session.hasActiveSessionOverride = true;
        assignment =
          deviceProfileSettings.assignments[session.activeAudioDeviceId];
      }
      if (assignment) {
        // A loaded/saved profile clears the temporary override. A subsequent
        // edit recreates it and remains live-only until the user saves.
        if (syncActiveProfile) {
          session.hasActiveSessionOverride = false;
        }
      }
      if (state.songSoundLoan) {
        // A song's lent sound plays from the live state, because the profile
        // it would otherwise be rendered from holds the listener's own.
        session.hasActiveSessionOverride = true;
      }
      playOutputs(channel);
    } catch (e) {
      handleError(event, channel, ErrorCode.FAILURE);
      return;
    }

    // Return a success message of undefined
    const reply: TSuccess<T> = { result: response };
    event.reply(channel, reply);
    onUpdated?.();

    // Flush changes to our local state file after informing UI that the
    // changes have been applied
    save(state, userDataDir);
  };

  /**
   * A change that is heard at once and kept once it settles: a step of Smart
   * correction coming in while a song is measured (`smartEqLive.ts`).
   *
   * Every other change is the listener's, and lands in their profile and the
   * state file the moment it is made. These come by themselves, up to twice
   * a second for as long as a song is measured, each a half-decibel on the
   * way to a curve that is written whole when it lands (`SET_SMART_EQ`) — or
   * put back to what played before, if the measurement is cancelled. Saved
   * like an edit, each one rewrote the profile and the state file and
   * rendered the output from the profile it had just written, for a curve
   * nobody keeps: four files a step, two of them nothing the engine reads,
   * and the profile parsed back for the render. Over 24 outputs (2026-11-28,
   * with the preamp measured once, `getChainResponse`) this path now takes
   * 9-12 ms of main's thread a step where it took 22-29.
   *
   * So it plays from the live state, as an output with no profile does
   * (`hasActiveSessionOverride`), and writes nothing else: the curve that
   * lands — every other edit, too — saves the profile and the state file,
   * clears the override and renders from the profile again. One that never
   * lands, the app quit mid-song, leaves the profile on the last curve that
   * did, which is what a cancelled measurement puts back. Switching output
   * meanwhile keeps the step playing there, as any live-only sound is kept
   * (`applyDeviceState`).
   */
  const handleLiveUpdateCore = async (
    event: TReplySink,
    channel: ChannelEnum | string,
  ) => {
    const editorGeneration = session.outputEditGeneration;
    const engine = await writableEngine(event, channel);
    if (engine === undefined) {
      return;
    }
    try {
      await prepareConfig(engine);
      if (session.outputEditGeneration === editorGeneration) {
        syncAutoPreAmp();
        session.hasActiveSessionOverride = true;
        playOutputs(channel);
      }
    } catch (error) {
      log.error(`A step on ${channel} could not be played`, error);
      handleError(event, channel, ErrorCode.FAILURE);
      return;
    }
    const reply: TSuccess<void> = { result: undefined };
    event.reply(channel, reply);
  };

  const handleLiveUpdate = (event: TReplySink, channel: ChannelEnum | string) =>
    diskSync.whileAppWrites(() => handleLiveUpdateCore(event, channel));

  const handleUpdateHelper = async <T>(
    event: TReplySink,
    channel: ChannelEnum | string,
    response: T,
    syncActiveProfile = false,
    useActiveSessionOverride = false,
  ) =>
    diskSync.whileAppWrites(() =>
      handleUpdateHelperCore(
        event,
        channel,
        response,
        syncActiveProfile,
        useActiveSessionOverride,
      ),
    );

  const handleUpdate = async (
    event: TReplySink,
    channel: ChannelEnum | string,
    syncActiveProfile = false,
    useActiveSessionOverride = false,
  ) => {
    return handleUpdateHelper<void>(
      event,
      channel,
      undefined,
      syncActiveProfile,
      useActiveSessionOverride,
    );
  };

  /**
   * Rewrite the current state into whichever engine is chosen now, and say
   * whether it landed.
   *
   * This is what an engine switch, an install and an attach all end in: the
   * chain has to reach the engine that is live now, and none of those
   * requests is the channel the update path replies on. So the update path is
   * run against a sink instead of an event, and the error it would have
   * replied with is handed back to the caller rather than logged and dropped —
   * a reflush that failed after a switch is precisely the failure that
   * otherwise reaches the window as "the switch worked" while nothing is being
   * processed.
   *
   * Deliberately no `adoptExistingApoConfig()`, unlike the health check: that
   * believes the config on disk over the app's state, which is right once at
   * startup and wrong here. The directory being flushed into belongs to the
   * engine that was NOT in use, so whatever it holds is older than what the
   * user is listening to — adopting it would replace the live chain with a
   * stale one at the moment of the switch.
   */
  const reflushCurrentState = async (): Promise<TReflushResult> => {
    let failure: TError | undefined;
    const sink: TReplySink = {
      reply: (channel, ...args) => {
        const [payload] = args;
        if (isErrorReply(payload)) {
          log.error(`Reflush failed on ${channel}`, payload);
          // The first refusal is the one that describes the switch: anything
          // after it is a consequence of the same missing engine.
          failure = failure ?? payload;
        }
      },
    };
    // A label for the log and for the "saved because of" note on the profile,
    // not a channel anyone listens on — the reply goes to the sink above.
    const channel = 'engineReflush';
    if (await updateConfigPath(sink, channel)) {
      await handleUpdate(sink, channel);
      // The update path answers before the files land; a switch has to know
      // they did, or a chain that never reached the new engine reads as
      // the switch working.
      try {
        await lastFlush;
      } catch (error) {
        log.error('Reflush could not write the engine files', error);
        failure = failure ?? { errorCode: ErrorCode.FAILURE };
      }
    }
    return failure ? { ok: false, error: failure } : { ok: true };
  };

  const doesFilterIdExist = (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum,
    filterId: string,
  ) => {
    // Filter id must exist
    if (!(filterId in state.filters)) {
      handleError(event, channel + filterId, ErrorCode.INVALID_PARAMETER);
      return false;
    }
    return true;
  };

  return {
    updateConfigPath,
    handleUpdateHelper,
    handleUpdate,
    handleLiveUpdate,
    reflushCurrentState,
    doesFilterIdExist,
  };
};
