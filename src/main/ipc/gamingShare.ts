/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import { BrowserWindow, dialog } from 'electron';
import ChannelEnum from '../../common/channels';
import { ErrorCode } from '../../common/errors';
import type { IYoursGamingProfile } from '../../common/gaming';
import {
  encodeGamingShareCode,
  GAMING_CODE_MAX,
  readGamingShareCode,
  type ISharedGamingProfile,
} from '../../common/gamingShare/gamingShareCode';
import {
  shareInputOfSound,
  soundOfSharedProfile,
} from '../../common/gamingShare/gamingShareSound';
import {
  asGamingForumPost,
  asGamingPeopleSource,
} from '../../common/gamingShare/gamingProfileExtras';
import type { IPresetV2 } from '../../common/profileTypes';
import type { TSuccess } from '../../renderer/utils/equalizerApi';
import { doesPresetExist, savePreset } from '../flush';
import {
  gameCopyFromSeed,
  gameCopyName,
  gameOriginName,
  withGameMode,
  type TYoursExtras,
} from '../gameSound';
import mainText from '../mainText';
import neutralProfileSound from '../neutralProfileSound';
import { createGameSounds } from './gameCopySound';
import type { IGameSoundIpcDeps } from './gameSound';
import createGameSoundPlay from './gameSoundPlay';
import { asGameId, asSeed, isObject } from './gameSoundValues';
import onWindowMessage from './windowMessages';

/** What the poster chose to send with a profile (`GamingShareMenu`). */
interface IShareChoices {
  room: boolean;
  headphone: boolean;
  madeFor: string[];
}

const asChoices = (value: unknown): IShareChoices =>
  isObject(value)
    ? {
        room: value.room !== false,
        headphone: value.headphone === true,
        madeFor: Array.isArray(value.madeFor)
          ? value.madeFor.filter(
              (name): name is string => typeof name === 'string',
            )
          : [],
      }
    : { room: true, headphone: false, madeFor: [] };

const asCode = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length <= GAMING_CODE_MAX + 4096
    ? value
    : undefined;

/** Community's word on a profile, each field in its own shape only. */
const asExtras = (value: unknown): TYoursExtras | undefined => {
  if (!isObject(value)) {
    return undefined;
  }
  const extras: TYoursExtras = {};
  if (value.listed === true || value.listed === false) {
    extras.listed = value.listed;
  }
  if (value.forumPost === null) {
    extras.forumPost = undefined;
  } else {
    const forumPost = asGamingForumPost(value.forumPost);
    if (forumPost) {
      extras.forumPost = forumPost;
    }
  }
  return extras;
};

/** A file name a save dialog can offer, from a name a stranger may have chosen. */
const fileNameOf = (name: string): string =>
  name
    .replace(/[^\p{L}\p{N}\- ]+/gu, '')
    .trim()
    .slice(0, 60) || 'Gaming';

/**
 * A Gaming profile shared and taken (Ivan, 2026-12-03: "approved, build the
 * gaming sharing"): its code, a code or a post kept in Yours, a profile
 * exported to a file, and a Community profile tried on a game before Use
 * keeps it (`gameTrials.ts`). The code is made and read here, where the
 * profile's whole sound is, so the window never holds a profile's
 * correction to send it.
 */
const registerGamingShareIpc = (
  deps: IGameSoundIpcDeps,
  getMainWindow: () => BrowserWindow | null,
) => {
  const {
    state,
    session,
    deviceProfileSettings,
    presetDirForDevice,
    loans,
    yours,
    trials,
    getCurrentPreset,
    handleUpdate,
    handleError,
  } = deps;
  const { playProfile, onGameMessage } = createGameSoundPlay(deps);
  const { musicSound, copySound } = createGameSounds({
    state,
    session,
    deviceProfileSettings,
    loans,
    getCurrentPreset,
  });

  const profileOf = (id: unknown): IYoursGamingProfile | undefined =>
    typeof id === 'string'
      ? yours.list().find((one) => one.id === id)
      : undefined;

  const codeOf = async (
    profile: IYoursGamingProfile,
    choices: IShareChoices,
  ): Promise<string | undefined> => {
    const sound = yours.sound(profile.id);
    return sound
      ? encodeGamingShareCode({
          name: profile.name,
          ...shareInputOfSound(sound),
          madeFor: choices.madeFor,
          includeRoom: choices.room,
          includeHeadphone: choices.headphone,
        })
      : undefined;
  };

  /** A shared profile as it plays here: Game mode on, Auto normalize kept. */
  const soundOf = (shared: ISharedGamingProfile, music: IPresetV2) =>
    withGameMode(
      soundOfSharedProfile(shared, {
        ...neutralProfileSound(),
        isAutoPreAmpOn: music.isAutoPreAmpOn,
      }),
    );

  const readOrRefuse = async (code: string | undefined) => {
    const read = code ? await readGamingShareCode(code) : undefined;
    if (!read?.ok) {
      throw new Error(
        mainText(
          read?.problem === 'newer'
            ? 'gamingShare.error.newer'
            : 'gamingShare.error.damaged',
        ),
      );
    }
    return read.profile;
  };

  onGameMessage(
    ChannelEnum.GAMING_PROFILE_CODE,
    async (event, [rawId, rawChoices]) => {
      const channel = ChannelEnum.GAMING_PROFILE_CODE;
      const profile = profileOf(rawId);
      const code = profile
        ? await codeOf(profile, asChoices(rawChoices))
        : undefined;
      if (!code) {
        handleError(event, channel, ErrorCode.INVALID_PARAMETER);
        return;
      }
      const reply: TSuccess<string> = { result: code };
      event.reply(channel, reply);
    },
  );

  onGameMessage(
    ChannelEnum.GAMING_PROFILE_ADD,
    async (event, [rawCode, rawPeople, rawListed]) => {
      const channel = ChannelEnum.GAMING_PROFILE_ADD;
      const shared = await readOrRefuse(asCode(rawCode));
      const deviceId = session.activeAudioDeviceId;
      const music = musicSound(deviceId, presetDirForDevice(deviceId));
      const people = asGamingPeopleSource(rawPeople);
      const saved = await yours.save(
        shared.name,
        shared.madeFor[0] ?? '',
        soundOf(shared, music),
        {
          // Kept for a game alone, it waits out of Yours until Add to Yours.
          ...(rawListed === false ? { listed: false } : {}),
          ...(people ? { people } : {}),
        },
      );
      const reply: TSuccess<IYoursGamingProfile> = { result: saved };
      event.reply(channel, reply);
    },
  );

  onGameMessage(
    ChannelEnum.GAMING_PROFILE_MARK,
    async (event, [rawId, rawExtras]) => {
      const channel = ChannelEnum.GAMING_PROFILE_MARK;
      const extras = asExtras(rawExtras);
      if (typeof rawId !== 'string' || !extras) {
        handleError(event, channel, ErrorCode.INVALID_PARAMETER);
        return;
      }
      await yours.mark(rawId, extras);
      const reply: TSuccess<boolean> = { result: true };
      event.reply(channel, reply);
    },
  );

  onWindowMessage(ChannelEnum.GAMING_PROFILE_EXPORT, async (event, arg) => {
    const channel = ChannelEnum.GAMING_PROFILE_EXPORT;
    const args: unknown[] = Array.isArray(arg) ? arg : [];
    try {
      const profile = profileOf(args[0]);
      const code = profile
        ? await codeOf(profile, asChoices(args[1]))
        : undefined;
      if (!profile || !code) {
        handleError(event, channel, ErrorCode.INVALID_PARAMETER);
        return;
      }
      const options = {
        title: mainText('files.title.exportGaming'),
        defaultPath: `${fileNameOf(profile.name)}.fluideq-gaming`,
        filters: [
          {
            name: mainText('files.type.gamingProfile'),
            extensions: ['fluideq-gaming'],
          },
        ],
      };
      const parent = getMainWindow();
      const target = parent
        ? await dialog.showSaveDialog(parent, options)
        : await dialog.showSaveDialog(options);
      if (!target.canceled && target.filePath) {
        await fs.promises.writeFile(target.filePath, `${code}\n`, 'utf8');
      }
      const reply: TSuccess<boolean> = {
        result: !target.canceled && Boolean(target.filePath),
      };
      event.reply(channel, reply);
    } catch (error) {
      handleError(event, channel, ErrorCode.FAILURE, String(error));
    }
  });

  /** The game's copy heard now if it is the profile playing, else just answered. */
  const answer = async (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum,
    gameId: string,
    dir: string,
  ) => {
    const copy = gameCopyName(gameId);
    const deviceId = session.activeAudioDeviceId;
    if (
      dir === presetDirForDevice(deviceId) &&
      deviceProfileSettings.assignments[deviceId]?.presetName === copy
    ) {
      await playProfile(event, channel, copy, dir);
      return;
    }
    await handleUpdate(event, channel, false);
  };

  onGameMessage(
    ChannelEnum.GAME_SOUND_TRY,
    async (event, [rawId, rawSeed, rawCode, rawPeople]) => {
      const channel = ChannelEnum.GAME_SOUND_TRY;
      const gameId = asGameId(rawId);
      const seed = asSeed(rawSeed);
      const deviceId = session.activeAudioDeviceId;
      if (!gameId || !seed || !deviceId) {
        handleError(event, channel, ErrorCode.INVALID_PARAMETER);
        return;
      }
      const shared = await readOrRefuse(asCode(rawCode));
      const dir = presetDirForDevice(deviceId);
      const music = musicSound(deviceId, dir);
      await trials.recover(gameId, dir);
      // A game never played has no copy to come back to: it gets the one its
      // own profile makes, which is what Stop trying returns to.
      if (!doesPresetExist(gameCopyName(gameId), dir)) {
        const made = gameCopyFromSeed(
          music,
          seed,
          seed.kind === 'yours' ? yours.sound(seed.id) : undefined,
        );
        if (!made) {
          handleError(event, channel, ErrorCode.PRESET_FILE_ERROR);
          return;
        }
        await Promise.all([
          savePreset(gameCopyName(gameId), made, dir, 'game-copy'),
          savePreset(gameOriginName(gameId), made, dir, 'game-copy'),
        ]);
      }
      const live = copySound(gameId, dir);
      if (!live) {
        handleError(event, channel, ErrorCode.PRESET_FILE_ERROR);
        return;
      }
      const people = asGamingPeopleSource(rawPeople);
      await trials.begin(gameId, live, {
        dir,
        name: shared.name,
        madeFor: shared.madeFor,
        ...(people ? { people } : {}),
        sound: soundOf(shared, music),
      });
      await answer(event, channel, gameId, dir);
    },
  );

  onGameMessage(ChannelEnum.GAME_SOUND_TRY_STOP, async (event, [rawId]) => {
    const channel = ChannelEnum.GAME_SOUND_TRY_STOP;
    const gameId = asGameId(rawId);
    const dir = gameId ? await trials.stop(gameId) : undefined;
    if (!gameId || !dir) {
      // Nothing held: already stopped, or FluidEQ restarted since.
      await handleUpdate(event, channel, false);
      return;
    }
    await answer(event, channel, gameId, dir);
  });

  onGameMessage(ChannelEnum.GAME_SOUND_TRY_KEEP, async (event, [rawId]) => {
    const channel = ChannelEnum.GAME_SOUND_TRY_KEEP;
    const gameId = asGameId(rawId);
    const held = gameId ? trials.current(gameId) : undefined;
    if (!gameId || !held) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }
    // Saved first, so a failed save leaves the trial to stop or try again.
    const saved = await yours.save(
      held.name,
      held.madeFor[0] ?? '',
      held.sound,
      { listed: false, ...(held.people ? { people: held.people } : {}) },
    );
    await trials.keep(gameId);
    const reply: TSuccess<IYoursGamingProfile> = { result: saved };
    event.reply(channel, reply);
  });
};

export default registerGamingShareIpc;
