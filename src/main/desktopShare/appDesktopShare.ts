/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { app } from 'electron';
import log from 'electron-log';
import type { LocaleCode } from '../../common/i18n';
import {
  cleanText,
  LOOK_ID,
  MAX_LOOK_ID,
  MAX_SCENE_TEXT,
  type IShareScene,
} from '../../common/desktopShare/protocol';
import {
  isPremiumLookId,
  packIdOfLook,
  resolveSceneName,
} from '../../common/scenePacks';
import storedScenePack from '../../common/sceneStoredPack';
import { appVersion } from '../appVersion';
import type { IWallpaperSharing } from '../wallpaper/sharing';
import type { IMemberLooks, IOfficialLooks } from '../wallpaper/scenes';
import { createDesktopShare } from './desktopShare';
import {
  bindInstallCalls,
  createInstalledCheck,
} from './fluidWallpapersInstalled';
import { createHelperRunning } from './helperRunning';
import { listenerAccountOfPipe } from './listenerAccount';
import { newTakeId } from './peerCrypto';
import { createPeerKeyReader, peerKeyReadFolders } from './peerKey';
import { createPeerLink } from './peerLink';
import { desktopPipeName } from './pipeName';
import { createShareChannel } from './shareChannel';
import { currentSessionId } from './windowsSession';

/**
 * Desktop sharing as FluidEQ's main runs it: made beside the desktop
 * backgrounds, and started once Electron is ready — which, without
 * FluidWallpapers, is one install check and nothing more (FluidWallpapers' one-engine design,
 * §5.2.4). Windows only: elsewhere FluidEQ has no desktop backgrounds.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

export interface IAppDesktopShareDeps {
  official: IOfficialLooks;
  member: IMemberLooks;
  /** The window's language, for our scenes' names. */
  locale(): LocaleCode;
}

/**
 * What FluidEQ reads and answers: both halves (spec §5.10), and engine
 * priority (`send`): while FluidWallpapers runs, its engine plays everything
 * and FluidEQ sends it each scene the person sets.
 */
const FEATURES = ['show', 'share', 'send'];

/**
 * One of the member's own scenes as the pack FluidEQ plays it, for
 * FluidWallpapers to play (engine priority, §3): the stored form every member
 * rule is checked against (`checkMemberScene`), as UTF-8 JSON. Nothing else
 * is ever given: a published scene goes by its look id alone.
 */
export const ownPackOf =
  ({ member }: Pick<IAppDesktopShareDeps, 'member'>) =>
  (lookId: string): string | undefined => {
    const scene = member.loadVisible(lookId);
    return scene?.own === true
      ? JSON.stringify(storedScenePack(scene.pack))
      : undefined;
  };

/** Our scene for the other app: a lookup key and a name, nothing it could run. */
export const shareSceneOf =
  ({ official, member, locale }: IAppDesktopShareDeps) =>
  (lookId: string): IShareScene | undefined => {
    if (!LOOK_ID.test(lookId) || lookId.length > MAX_LOOK_ID) {
      return undefined;
    }
    if (isPremiumLookId(lookId)) {
      const pack = official.store.load(packIdOfLook(lookId));
      const name = pack ? resolveSceneName(pack, locale()) : '';
      return {
        lookId,
        name: cleanText(name, MAX_SCENE_TEXT),
        author: 'FluidEQ',
        origin: 'server',
      };
    }
    const scene = member.loadVisible(lookId);
    return {
      lookId,
      name: cleanText(
        scene ? resolveSceneName(scene.pack, locale()) : '',
        MAX_SCENE_TEXT,
      ),
      // The member's own scenes — Studio projects and their copies — are a
      // pack only this computer has (spec §5.3.1): the other app never plays
      // a pack of its own in their place. A gallery scene the account added
      // is the server's.
      origin: scene?.own === true ? 'local' : 'server',
    };
  };

export const createAppDesktopShare = (
  deps: IAppDesktopShareDeps,
): IWallpaperSharing | undefined => {
  const localAppData = process.env.LOCALAPPDATA;
  if (process.platform !== 'win32' || !localAppData) {
    return undefined;
  }
  const installed = createInstalledCheck({
    bind: bindInstallCalls,
    development: !app.isPackaged,
    logger: log,
  });
  const readKey = createPeerKeyReader({
    owner: false,
    folders: peerKeyReadFolders(localAppData),
    logger: log,
  });
  const keyNow = () => {
    try {
      return readKey();
    } catch {
      // No key yet: no channel this round (said once by the reader).
      return undefined;
    }
  };
  const channel = createShareChannel({
    installed,
    makeLink: () =>
      createPeerLink({
        pipeName: () =>
          desktopPipeName({ key: keyNow(), sessionId: currentSessionId }),
        listenerAccount: listenerAccountOfPipe,
        app: 'fluideq',
        // The shipped version, never Electron's: Electron's own version
        // call answers Electron's in `pnpm dev`, and FluidWallpapers logs
        // and compares what is said here.
        appVersion: appVersion(),
        features: FEATURES,
        readKey,
        logger: log,
      }),
    logger: log,
  });
  const share = createDesktopShare({
    channel,
    helperRunning: createHelperRunning({ sessionId: currentSessionId }),
    sceneOf: shareSceneOf(deps),
    isOwnScene: (lookId) =>
      !isPremiumLookId(lookId) && deps.member.loadVisible(lookId)?.own === true,
    ownPack: ownPackOf(deps),
    newTakeId: () => newTakeId(),
    logger: log,
  });
  // Once Electron is ready, beside the desktop backgrounds it serves; the
  // launch restore waits on the channel, so it never runs before this.
  app
    .whenReady()
    .then(() => channel.start())
    .catch((error: unknown) =>
      log.warn(`Desktop sharing did not start: ${String(error)}`),
    );
  return share;
};
