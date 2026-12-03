/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Gaming Lab's sharing requests to main (`main/ipc/gamingShare.ts`): a
 * profile's code, a code kept in Yours, a profile exported to a file,
 * Community's word on a profile, and a Community profile tried on a game.
 */

import ChannelEnum from '../../common/channels';
import type {
  IGamingPeopleSource,
  IYoursGamingProfile,
  TGameSeed,
} from '../../common/gaming';
import type { TGamingProfileExtras } from '../../common/gamingShare/gamingProfileExtras';
import {
  sendRequest,
  setterResponseHandler,
  simpleResponseHandler,
} from './ipcRequest';

/** What the poster sends with a profile: the Room, the correction, its games. */
export interface IGamingShareChoices {
  room: boolean;
  headphone: boolean;
  madeFor: readonly string[];
}

/** One of the listener's profiles as a share code, made in main. */
export const gamingProfileCode = (
  profileId: string,
  choices: IGamingShareChoices,
): Promise<string> =>
  sendRequest(
    ChannelEnum.GAMING_PROFILE_CODE,
    [profileId, choices],
    simpleResponseHandler<string>(),
  );

/**
 * A code, or somebody's post, kept as one of the listener's own profiles;
 * with `listed` false it is kept for a game and waits out of Yours.
 */
export const addGamingProfile = (
  code: string,
  people?: IGamingPeopleSource,
  listed = true,
): Promise<IYoursGamingProfile> =>
  sendRequest(
    ChannelEnum.GAMING_PROFILE_ADD,
    [code, people, listed],
    simpleResponseHandler<IYoursGamingProfile>(),
  );

/** A profile saved as a `.fluideq-gaming` file; false when the dialog was closed. */
export const exportGamingProfile = (
  profileId: string,
  choices: IGamingShareChoices,
): Promise<boolean> =>
  sendRequest(
    ChannelEnum.GAMING_PROFILE_EXPORT,
    [profileId, choices],
    simpleResponseHandler<boolean>(),
  );

/**
 * Community's word on a profile: shown in Yours, or its post. `forumPost:
 * null` forgets the post.
 */
export const markGamingProfile = (
  profileId: string,
  extras: Omit<TGamingProfileExtras, 'forumPost' | 'people'> & {
    forumPost?: TGamingProfileExtras['forumPost'] | null;
  },
): Promise<boolean> =>
  sendRequest(
    ChannelEnum.GAMING_PROFILE_MARK,
    [profileId, extras],
    simpleResponseHandler<boolean>(),
  );

/** A Community profile in the game's copy, until stopped or kept. */
export const tryGamingCode = (
  gameId: string,
  seed: TGameSeed,
  code: string,
  people: IGamingPeopleSource,
): Promise<void> =>
  sendRequest(
    ChannelEnum.GAME_SOUND_TRY,
    [gameId, seed, code, people],
    setterResponseHandler,
  );

/** The game's copy as it was before the trial. */
export const stopTryingGamingCode = (gameId: string): Promise<void> =>
  sendRequest(ChannelEnum.GAME_SOUND_TRY_STOP, [gameId], setterResponseHandler);

/** The trial kept: saved for the game, out of Yours until Add to Yours. */
export const keepTriedGamingCode = (
  gameId: string,
): Promise<IYoursGamingProfile> =>
  sendRequest(
    ChannelEnum.GAME_SOUND_TRY_KEEP,
    [gameId],
    simpleResponseHandler<IYoursGamingProfile>(),
  );
