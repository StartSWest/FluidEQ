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

import { app, BrowserWindow, safeStorage } from 'electron';
import log from 'electron-log';
import fs from 'fs';
import path from 'path';
import { premiumLookId } from '../common/scenePacks';
import { ACCOUNT_CONFIG, isAccountConfigured } from '../common/accountConfig';
import type { TAudioEngine } from '../common/audioEngine';
import { createEngineCount } from './account/engineCount';
import { appVersion } from './appVersion';
import { registerAccountIpc } from './ipc/account';
import { registerCreatorIpc } from './ipc/creator';
import { registerMemberScenesIpc } from './ipc/memberScenes';
import { registerMemberSharingIpc } from './ipc/memberSharing';
import registerSharedPresetLinksIpc from './ipc/sharedPresetLinks';
import registerSharedPresetRatingsIpc from './ipc/sharedPresetRatings';
import { registerPlusGalleryIpc } from './ipc/plusGallery';
import { registerGalleryClipIpc } from './ipc/plusGalleryClip';
import { registerPublicScenesIpc } from './ipc/plusPublicScenes';
import registerSceneDownloadsPausedNotice from './ipc/sceneDownloadsPaused';
import { registerPlusProfileIpc } from './ipc/plusProfile';
import { registerPlusPublishingIpc } from './ipc/plusPublishing';
import { registerPlusReviewIpc } from './ipc/plusReview';
import { registerPlusTermsNoticeIpc } from './ipc/plusTermsNotice';
import { registerSceneAnnouncementsIpc } from './ipc/sceneAnnouncements';
import { registerSceneStoreIpc } from './ipc/sceneStore';
import registerStoreStepsIpc from './ipc/storeSteps';
import { createStoreStepCount } from './plus/storeStepCount';
import { registerLookStoreIpc } from './ipc/lookStore';
import { bundledLookFolders, readBundledLooks } from './plus/bundledLooks';
import type { ILookPack } from '../common/lookPack';
import { createLookFiles } from './plus/lookFiles';
import { isLookStoreRecord } from './plus/keptLooks';
import { createLookStore } from './plus/lookStore';
import { createServerListings } from './plus/serverListings';
import { pictureShelfDir } from './plus/keptPictures';
import { ownedSceneDir } from './plus/ownedSceneCache';
import openLookPage from './plus/lookPageFile';
import { createLookPageDisk, createLookPageStore } from './plus/lookPageStore';
import { createLookPreviewDiskCache } from './plus/lookPreviewDiskCache';
import { createDefaultLook, isDefaultLookRecord } from './plus/defaultLook';
import { createWornLookReporter } from './plus/wornLookReport';
import { createWornLooksSent } from './plus/wornLooksSent';
import { fetchSceneMedia } from './plus/sceneMediaApi';
import { verifyScenePackEnvelope } from './scenePackVerify';
import forgetListening from './usage/forgetListening';
import { VERSION_PINS_FILE } from './keptVersions';
import { registerScenePacksIpc } from './ipc/scenePacks';
import { registerStudioInspectIpc } from './ipc/studioInspect';
import {
  createEncryptedJsonStore,
  secureEncryptionAvailable,
} from './encryptedJsonStore';
import { createGalleryAccess } from './plus/galleryAccess';
import { createGalleryCatalogServices } from './plus/galleryCatalogServices';
import { registerSceneRecoveryIpc } from './ipc/sceneRecovery';
import { createKeptSceneSync } from './plus/syncKeptScenes';
import {
  createSceneOwnership,
  isSceneStoreRecord,
} from './plus/sceneOwnership';
import { createAccountPush } from './plus/accountPush';
import { createCreditsPush } from './plus/creditsPush';
import { registerPlusSubscription } from './plusSubscriptionServices';
import openExternalIfSafe from './safeExternal';
import { createStudioAgentDoor } from './studioAgent/studioAgentDoor';
import { createStudioChat } from './studioChat/studioChat';
import type { ISoundLibrary } from './soundChat/soundChat';
import {
  readShippedSkills,
  removePlacedSkills,
  type IStudioSkill,
} from './studioChat/studioSkills';
import { markNotesPublished, stripStoredBrief } from './ipc/studioNotes';
import { createHeldPublications } from './memberScenes/heldPublications';
import {
  createPublishedAdoption,
  sceneSha256,
} from './memberScenes/publishedAdoption';
import {
  createPublicationRecorder,
  createPublishedRecords,
} from './memberScenes/publishedRecords';
import { sceneIdOf } from './studioChat/noteDue';
import { chatLauncherFor } from './studioChat/chatRelayClient';
import registerFluidWallpapersIpc from './fluidWallpapers/register';
import { createMovedNotice } from './fluidWallpapers/movedNotice';
import { createSceneLookLoader } from './sceneLooks';
import registerSceneBuildsIpc from './ipc/sceneBuilds';
import { moveSharedChat, sharedChatsRoot } from './studioShare/sharedChats';
import { createSceneBuilds, type ISceneBuilds } from './sceneBuilds';
import { registerSceneFailureIpc } from './sceneFailures';

export interface IMemberServicesDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  /** The audio engine chosen on this computer, for its anonymous daily count. */
  getEngine: () => TAudioEngine | null;
  /**
   * The Library's questions, for the sound chat to find and measure the
   * member's songs; nothing until the Library is open.
   */
  getLibrary?: () => ISoundLibrary | undefined;
}

/**
 * The account and everything that rides on it: the Plus membership, its
 * terms, the looks, the members' scenes and the Studio, the gallery and its
 * review and the desktop backgrounds.
 *
 * Registers the channels and reads whatever session is already on disk; it
 * contacts nothing. A build with no backend configured resolves to a store
 * that reports signed out forever, so this costs an unconfigured checkout one
 * file read that finds nothing.
 */
const registerMemberServices = ({
  getMainWindow,
  userDataDir,
  getEngine,
  getLibrary,
}: IMemberServicesDeps) => {
  // DEVELOPMENT ONLY, and compiled to nothing in a packaged build:
  // `isPackaged` is decided by the binary's name, which nothing here can
  // change. Two environment variables let the premium path be looked at
  // before a backend exists — a pretend subscription, and a directory of
  // signed packs from the publishing tool. Neither loosens anything: the
  // server still serves only paying accounts, and a pack still has to verify
  // against the compiled-in key.
  const developmentEntitlement =
    !app.isPackaged && process.env.FLUIDEQ_DEV_ENTITLED === '1'
      ? { state: 'active' as const, plan: 'library-monthly', renewing: true }
      : undefined;

  const accountIpc = registerAccountIpc({
    getMainWindow,
    userDataDir,
    logger: log,
    developmentEntitlement,
  });

  // The leaderboard's listening tally and computer id, gone with the board.
  forgetListening(userDataDir, log);

  // The terms promise that an account is told when they change. Asks the
  // server which version this one agreed to when it signs in and when
  // somebody comes back, and only until it knows.
  const plusTermsNoticeIpc = registerPlusTermsNoticeIpc({
    getMainWindow,
    userDataDir,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    onIdentityChange: accountIpc.onIdentityChange,
    logger: log,
  });

  // How many computers run each engine, as anonymous daily totals (premium
  // 0110): once a day, for an account shown the terms that say so.
  const engineCount = createEngineCount({
    config: ACCOUNT_CONFIG,
    userDataDir,
    getEngine,
    accountId: () => accountIpc.session.state().identity?.id,
    accessToken: () => accountIpc.session.accessToken(),
    toldOf: plusTermsNoticeIpc.toldOf,
    logger: log,
  });

  // Which scenes this account may play: the ones it bought, and every one
  // while it has Plus. Every gate below asks it, so a scene is one answer on
  // the graph, the desktop and the lamps (premium 0055).
  const sceneOwnership = createSceneOwnership({
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    entitlement: accountIpc.entitlement,
    onIdentityChange: accountIpc.onIdentityChange,
    store: createEncryptedJsonStore(
      userDataDir,
      'scene-store.json',
      isSceneStoreRecord,
    ),
    logger: log,
    // While a pack is paid for in the browser, the server's word that it
    // landed (premium 0099), so the credits arrive with no click.
    createCreditsPush: (onCredits) =>
      createCreditsPush({
        config: ACCOUNT_CONFIG,
        session: accountIpc.session,
        onCredits,
        logger: log,
      }),
  });
  // The gallery's public listing from fluideq.com, kept on disk, and the
  // account's own likes and adds over it (`plus/galleryCatalogServices.ts`).
  const galleryCatalog = createGalleryCatalogServices({
    userDataDir,
    getMainWindow,
    accountId: () => accountIpc.session.state().identity?.id,
    knownStore: () => sceneOwnership.known(),
    // Late-bound, as the looks' is: both are asked at events, after this.
    isTold: () => serverListings.isTold('gallery'),
    logger: log,
  });
  // Credits, a buy and a pack paid for in the browser, for the window.
  const sceneStoreIpc = registerSceneStoreIpc({
    getMainWindow,
    config: ACCOUNT_CONFIG,
    ownership: sceneOwnership,
    openExternal: openExternalIfSafe,
  });
  // Which looks and scenes are opened, tried and gone to buy, as anonymous
  // daily totals (premium 0194): held here and sent together once a day, for
  // an account shown the terms that say so.
  const storeStepCount = createStoreStepCount({
    config: ACCOUNT_CONFIG,
    userDataDir,
    accountId: () => accountIpc.session.state().identity?.id,
    accessToken: () => accountIpc.session.accessToken(),
    toldOf: plusTermsNoticeIpc.toldOf,
    isMaker: () => sceneOwnership.known()?.everything === true,
    logger: log,
  });
  const disposeStoreSteps = registerStoreStepsIpc(storeStepCount);
  // The Store's looks (premium 0156): listed by the server, a pack's file
  // fetched only once it is the account's, checked against FluidEQ's own key
  // and kept encrypted, so it draws without a connection.
  // The looks that come with the app: read once, from its own resources.
  let bundledLooks: Promise<ILookPack[]> | undefined;
  // The default theme: the app's own, or the newer one an account brought.
  const defaultLook = createDefaultLook(
    createEncryptedJsonStore(
      userDataDir,
      'default-look.json',
      isDefaultLookRecord,
    ),
    () => {
      bundledLooks ??= readBundledLooks(
        bundledLookFolders(process.resourcesPath),
        log,
      );
      return bundledLooks;
    },
  );
  const lookStore = createLookStore({
    defaultLook,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    entitlement: accountIpc.entitlement,
    store: createEncryptedJsonStore(
      userDataDir,
      'look-store.json',
      isLookStoreRecord,
    ),
    files: createLookFiles(
      path.join(userDataDir, 'look-files'),
      {
        available: secureEncryptionAvailable,
        encrypt: (text) => safeStorage.encryptString(text),
        decrypt: (bytes) => safeStorage.decryptString(bytes),
      },
      log,
    ),
    verify: verifyScenePackEnvelope,
    media: (auth, item, maxBytes) => fetchSceneMedia(auth, item, maxBytes),
    appVersion: appVersion(),
    isMaker: () => sceneOwnership.known()?.everything === true,
    isTold: () => serverListings.isTold('looks'),
    // Store pictures kept between sessions (`plus/lookPreviewDiskCache.ts`).
    previewDisk: createLookPreviewDiskCache(
      pictureShelfDir(userDataDir, 'looks'),
    ),
    logger: log,
    // A look bought moves the credits' balance the scene store shows.
    onSpent: () => {
      sceneOwnership.refreshNow().catch(() => undefined);
    },
  });
  // The server says when a list is another one, while the window is shown;
  // with nobody saying so, each is asked by its age (`plus/serverListings.ts`).
  const serverListings = createServerListings({
    isConfigured: isAccountConfigured(ACCOUNT_CONFIG),
    session: accountIpc.session,
    auth: lookStore.auth,
    isWindowShown: () => getMainWindow()?.isVisible() ?? false,
    onIdentityChange: accountIpc.onIdentityChange,
    looks: lookStore,
    gallery: galleryCatalog.catalog,
    logger: log,
  });
  const lookStoreIpc = registerLookStoreIpc({
    getMainWindow,
    config: ACCOUNT_CONFIG,
    looks: lookStore,
    pages: createLookPageStore({
      packOf: lookStore.pack,
      auth: lookStore.auth,
      media: (auth, item, maxBytes) => fetchSceneMedia(auth, item, maxBytes),
      disk: createLookPageDisk(path.join(userDataDir, 'look-pages')),
      open: openLookPage,
      logger: log,
    }),
    everybodys: defaultLook,
    onIdentityChange: accountIpc.onIdentityChange,
    // Which looks a signed-in member wears, kept for FluidEQ's maker as a scene
    // added is (premium 0179): told only when it changes.
    worn: createWornLookReporter({
      config: ACCOUNT_CONFIG,
      session: accountIpc.session,
      sent: createWornLooksSent(userDataDir),
      logger: log,
    }),
  });
  // Creators paid for their scenes: their figures, and signing up on Stripe's
  // own pages (premium 0064).
  const creatorIpc = registerCreatorIpc({
    getMainWindow,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    openExternal: openExternalIfSafe,
  });

  // A scene plays its latest version only: the pins an earlier FluidEQ kept
  // to play an older one go (`keptVersions.ts`), as the stores let go of
  // the older copies themselves.
  fs.rmSync(path.join(userDataDir, VERSION_PINS_FILE), { force: true });

  // The premium looks ride on the account: they are listed only while the
  // subscription is live, and fetched on the same "somebody is back at the
  // machine" events. Registering reads the cache; it contacts nothing.
  const scenePacksIpc = registerScenePacksIpc({
    getMainWindow,
    userDataDir,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    entitlement: accountIpc.entitlement,
    ownership: sceneOwnership,
    logger: log,
    // Late-bound: the gallery is registered further down, and this is only
    // called once the looks are opened.
    refreshGalleryScenes: () => plusGalleryIpc.refreshIfDue(),
    // With the catalog held, a scene is updated when played, never swept.
    sweepsUpdates: () => galleryCatalog.catalog.scenes() === undefined,
    gallery: galleryCatalog.catalog,
    onPlayed: (id) => galleryCatalog.played(premiumLookId(id)),
  });

  // Scenes members make in the Studio. Registering watches nothing: the open
  // project's folder is watched only while the Studio is open.
  // Which version went out from each project's folder, and what the folder
  // held then: the project list's Published mark.
  const publishedRecords = createPublishedRecords(userDataDir, log);
  // When each of the member's scenes went out at the version the gallery
  // has, by scene id, as the gallery last said (the Studio asks when it
  // opens): an update note written before that is that version's.
  const galleryTimes = new Map<string, number>();
  // A scene published before records were kept is recognised by the copy
  // of it that came back here: FluidEQ's own in the scene store, a member's
  // in the looks — never a copy kept from the bench, which is the project
  // as it stood, sent or not (`isHeldPublication`). Read only once the
  // Studio asks, after both exist.
  const heldPublications = createHeldPublications({
    official: () => scenePacksIpc.store,
    member: () => memberScenesIpc.store,
    accountId: () => accountIpc.session.state().identity?.id,
  });
  const publishedAdoption = createPublishedAdoption({
    records: publishedRecords,
    heldOf: heldPublications.heldOf,
    keptFromBench: heldPublications.keptFromBench,
    differsFile: path.join(userDataDir, 'studio-published-checked.json'),
    logger: log,
  });
  // The last version of each look that built here (`sceneBuilds.ts`): made
  // once both stores exist, and told of a look removed from the member's.
  let sceneBuilds: ISceneBuilds | undefined;
  // The Studio's chat is made after the projects it works in, so the trust
  // a project is given reaches it through this, once it exists.
  const chatTrust: {
    trusted?: (id: string) => void;
    leaveFolder?: (id: string) => Promise<boolean>;
  } = {};
  // The Studio's chats, kept in the member's own folder by each project's
  // folder and shared with FluidWallpapers: the same chat in either app
  // (`studioShare/sharedChats.ts`).
  const sharedChats = sharedChatsRoot(app.getPath('home'));
  const memberScenesIpc = registerMemberScenesIpc({
    onPlayed: (lookId) => galleryCatalog.played(lookId),
    onTrusted: (id) => chatTrust.trusted?.(id),
    leaveFolder: (id) => chatTrust.leaveFolder?.(id) ?? Promise.resolve(true),
    onFolderMoved: (from, to) => {
      moveSharedChat(sharedChats, from, to, 'fluideq');
    },
    forgetBuild: (lookId) => sceneBuilds?.forget(lookId),
    getMainWindow,
    userDataDir,
    documentsDir: app.getPath('documents'),
    appDataDir: app.getPath('appData'),
    session: accountIpc.session,
    ownership: sceneOwnership,
    logger: log,
    publishedOf: publishedRecords.stateOf,
    adoptPublished: publishedAdoption.adopt,
    tidyProject: (() => {
      // What FluidEQ ships, read once: the copies an earlier version placed
      // are recognised by being, byte for byte, these.
      let shipped: IStudioSkill[] | undefined;
      return (folder: string) => {
        try {
          shipped ??= readShippedSkills();
          const briefOut = stripStoredBrief(folder);
          const skillsOut = removePlacedSkills(folder, shipped);
          if (briefOut || skillsOut) {
            log.info(
              `Took FluidEQ's own ${[briefOut ? 'brief' : '', skillsOut ? 'skills' : ''].filter(Boolean).join(' and ')} back out of ${folder}`,
            );
          }
        } catch (error) {
          log.warn(
            `What FluidEQ left in ${folder} could not be taken back out: ${String(error)}`,
          );
        }
      };
    })(),
  });

  const loadLook = createSceneLookLoader(scenePacksIpc, memberScenesIpc);
  const builds = createSceneBuilds({
    dir: path.join(userDataDir, 'scene-builds'),
    // A look this account may not play has no last build to hand out either:
    // FluidEQ's own store loads a pack whatever the membership.
    loadScene: (lookId) =>
      sceneOwnership.owns(lookId) ? loadLook(lookId) : undefined,
    logger: log,
  });
  sceneBuilds = builds;
  const disposeSceneBuilds = registerSceneBuildsIpc(builds);
  const disposeSceneFailures = registerSceneFailureIpc();

  // Desktop wallpapers are FluidWallpapers' (Ivan, 2026-12-04): the places
  // that say so ask whether it is installed, and open it or its download.
  const disposeFluidWallpapers = registerFluidWallpapersIpc({
    getMainWindow,
    movedNotice: createMovedNotice(userDataDir, log),
  });

  // Sharing them between members: export signed by the server, import
  // verified against the member key, likes, and the block list.
  const memberSharingIpc = registerMemberSharingIpc({
    getMainWindow,
    userDataDir,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    ownership: sceneOwnership,
    store: memberScenesIpc.store,
    activeFolder: memberScenesIpc.activeFolder,
    activeIsInspection: memberScenesIpc.activeIsInspection,
    restoreOwnProject: memberScenesIpc.restoreOwnProject,
    announce: memberScenesIpc.announce,
    onTermsAgreed: plusTermsNoticeIpc.agreed,
    onLiked: (authorId, sceneId, liked) => {
      const me = accountIpc.session.state().identity?.id;
      if (me) {
        galleryCatalog.marks.note(me, 'liked', authorId, sceneId, liked);
      }
    },
    logger: log,
  });

  // Short links for shared presets (fluideq.com/p/<id>): made with the
  // account's token, opened by anyone.
  const sharedPresetLinksIpc = registerSharedPresetLinksIpc({
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    logger: log,
  });
  // Reports on them, made by members. Their likes and reviews, and Featured
  // and Community, are the forum's (`ipc/forum.ts`): nothing of this server.
  const sharedPresetRatingsIpc = registerSharedPresetRatingsIpc({
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    logger: log,
  });

  // The Plus gallery: members' published scenes, found, added and reported;
  // and the member's own side of it — the Studio's Publish, their published
  // scenes, taking one down.
  const galleryAccess = createGalleryAccess({
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    entitlement: accountIpc.entitlement,
    ownership: sceneOwnership,
  });
  // Plus, the scene subscription: its checkout and portal, what an add
  // means to it, and the downloads it brought, deleted once the server
  // confirms it ended.
  const plusSubscription = registerPlusSubscription({
    getMainWindow,
    userDataDir,
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
    entitlement: accountIpc.entitlement,
    onIdentityChange: accountIpc.onIdentityChange,
    ownership: sceneOwnership,
    galleryAccess,
    official: { store: scenePacksIpc.store, announce: scenePacksIpc.announce },
    members: {
      store: memberScenesIpc.store,
      announce: memberScenesIpc.announce,
    },
    forgetBuild: (lookId) => builds.forget(lookId),
    openExternal: openExternalIfSafe,
    logger: log,
  });
  const plusGalleryIpc = registerPlusGalleryIpc({
    access: galleryAccess,
    store: memberScenesIpc.store,
    refreshBlocked: memberSharingIpc.refreshBlocked,
    announce: memberScenesIpc.announce,
    officialStore: scenePacksIpc.store,
    announceOfficial: scenePacksIpc.announce,
    onAdded: plusSubscription.added,
    logger: log,
    // Gallery pictures kept between sessions, so a card seen before is not
    // downloaded again (`plus/pictureDiskCache.ts`).
    pictureDir: pictureShelfDir(userDataDir, 'gallery'),
    catalog: galleryCatalog.catalog,
    marks: galleryCatalog.marks,
    ownedOutright: galleryCatalog.ownedOutright,
    // An owner's previewed scene files, kept by version (`ownedSceneCache.ts`).
    ownedSceneDir: ownedSceneDir(userDataDir),
  });
  galleryCatalog.bindPlayed((lookId) => {
    plusGalleryIpc.updateOnPlay(lookId).catch(() => undefined);
  });
  // A look that will not play is put right from its maker's project or the
  // gallery's copy (`memberScenes/sceneRecovery.ts`).
  const sceneRecoveryIpc = registerSceneRecoveryIpc({
    access: galleryAccess,
    store: memberScenesIpc.store,
    ownProjectFolders: memberScenesIpc.ownProjectFolders,
    announce: memberScenesIpc.announce,
    keptVersionOf: (lookId) =>
      sceneOwnership
        .known()
        ?.unpublished?.find((scene) => scene.lookId === lookId)?.version,
    logger: log,
  });
  // Scenes this account owns that their makers unpublished, brought onto
  // this computer from the copy kept for their owners (premium 0103).
  const keptSceneSync = createKeptSceneSync({
    access: galleryAccess,
    ownership: sceneOwnership,
    store: memberScenesIpc.store,
    announce: memberScenesIpc.announce,
    logger: log,
  });
  keptSceneSync.run().catch(() => undefined);
  // A published scene's ten-second clip, for the page of a scene this
  // account does not own; kept like the pictures (`ipc/plusGalleryClip.ts`).
  const galleryClipIpc = registerGalleryClipIpc({
    access: galleryAccess,
    isBlocked: (authorId, sceneId) =>
      memberScenesIpc.store.isBlocked(authorId, sceneId),
    clipDir: path.join(userDataDir, 'gallery-clips'),
    catalog: galleryCatalog.catalog,
    logger: log,
  });
  // Signed out: the gallery's public posters and clips, from the catalog
  // (`ipc/plusPublicScenes.ts`).
  const publicScenesIpc = registerPublicScenesIpc({
    catalog: galleryCatalog.catalog,
    posterDir: path.join(userDataDir, 'gallery-public-posters'),
    logger: log,
  });
  // The server's daily download allowance, said in words (server 0117).
  const disposeDownloadsPaused = registerSceneDownloadsPausedNotice({
    getMainWindow,
  });
  // Scenes under review (premium migration 0037): a maker's list of what
  // they sent, and the corner notice telling them an answer came. Signing
  // out must take the notice away too, which the membership alone never says
  // (`onIdentityChange`).
  const plusReviewIpc = registerPlusReviewIpc({
    getMainWindow,
    userDataDir,
    access: galleryAccess,
    onAccountChange: (listener) => {
      const offMembership = accountIpc.entitlement.subscribe(listener);
      const offIdentity = accountIpc.onIdentityChange(listener);
      return () => {
        offMembership();
        offIdentity();
      };
    },
    // A scene sent for review decided, heard at once (premium 0102).
    createReviewPush: (onDecided) =>
      createAccountPush({
        config: ACCOUNT_CONFIG,
        session: accountIpc.session,
        topicOf: (userId) => `scene-review:${userId}`,
        event: 'decided',
        name: 'scene review',
        onEvent: onDecided,
        logger: log,
      }),
    logger: log,
  });
  // The member's own AI looking at the scene it is writing, over MCP on this
  // computer only — shut until the member opens it on the Studio's card.
  const studioAgentDoor = createStudioAgentDoor({
    userDataDir,
    getMainWindow,
    agentProject: memberScenesIpc.agentProject,
    appVersion: appVersion(),
    logger: log,
  });
  // The Studio's chat: the member's own Claude Code, working in the open
  // project, looking and hearing as the door above does, and having
  // pictures, videos and models made with the member's own Higgsfield.
  const studioChat = createStudioChat({
    userDataDir,
    sharedRoot: sharedChats,
    folderOf: (id) => memberScenesIpc.folderOf(id),
    getMainWindow,
    agentProject: (folder) => memberScenesIpc.agentProject(folder),
    ownFolders: () => memberScenesIpc.ownProjectFolders(),
    door: {
      look: studioAgentDoor.look,
      hear: studioAgentDoor.hear,
      shapeNow: studioAgentDoor.shapeNow,
    },
    version: appVersion(),
    launcher: chatLauncherFor(path.join(userDataDir, 'studio-chat'), log),
    // An AI may have written into a scene that is not the open one, so the
    // project list reads its publications again.
    onReplyEnded: () => memberScenesIpc.publishedMayHaveChanged(),
    mustAsk: (projectId) => memberScenesIpc.chatMustAsk(projectId),
    isPublished: (folder) =>
      publishedRecords.has(folder) || galleryTimes.has(sceneIdOf(folder) ?? ''),
    galleryAt: (sceneId) => galleryTimes.get(sceneId),
    ...(getLibrary ? { library: getLibrary } : {}),
    logger: log,
  });
  chatTrust.trusted = studioChat.trusted;
  chatTrust.leaveFolder = studioChat.leaveFolder;
  const plusPublishingIpc = registerPlusPublishingIpc({
    access: galleryAccess,
    userDataDir,
    activeFolder: memberScenesIpc.activeFolder,
    activeIsInspection: memberScenesIpc.activeIsInspection,
    activeKind: memberScenesIpc.activeKind,
    mayPublishActive: memberScenesIpc.mayUseActive,
    onTermsAgreed: plusTermsNoticeIpc.agreed,
    // The update note went out with this version: taken from the notes too.
    recordPublished: createPublicationRecorder({
      records: publishedRecords,
      hashOfScene: sceneSha256,
      stampNotes: (folder) => {
        markNotesPublished(folder, Date.now());
      },
      askAgain: () => memberScenesIpc.publishedMayHaveChanged(),
    }),
    onPublishedRead: (folder, pack) => {
      publishedAdoption
        .settle(folder, pack)
        .then((moved) => {
          if (moved) {
            memberScenesIpc.publishedMayHaveChanged();
          }
          return undefined;
        })
        .catch((error: unknown) =>
          log.warn('A published scene could not be compared', error),
        );
    },
    onMine: (scenes) => {
      scenes.forEach(({ sceneId, updatedAt }) => {
        const at = Date.parse(updatedAt);
        if (Number.isFinite(at)) {
          galleryTimes.set(sceneId, at);
        }
      });
    },
    // One of FluidEQ's own, just published: its maker's copy fetched now.
    refreshOwnCopy: (sceneId, version) =>
      scenePacksIpc.refreshFor(sceneId, version),
    logger: log,
    onPublished: (author, pack) => {
      memberScenesIpc.keepPublished(author, pack);
      // The scene is the author's to play now: the store says so, the
      // Studio's draft mark goes and the graph may show it.
      sceneOwnership
        .refreshNow()
        .catch((error) =>
          log.warn('Scene store refresh after publication failed', error),
        );
      plusGalleryIpc
        .refreshIfDue(true)
        .catch((error) =>
          log.warn('Gallery refresh after publication failed', error),
        );
      // A member's publication waits for review now: their list says so.
      plusReviewIpc.refreshNow().catch(() => undefined);
    },
  });

  // "Open in Studio" for FluidEQ's own scenes: a project to look inside and
  // take ideas from, never one to add, export or publish.
  const disposeStudioInspect = registerStudioInspectIpc({
    access: galleryAccess,
    officialStore: scenePacksIpc.store,
    openInspection: memberScenesIpc.openInspection,
    logger: log,
  });

  // The big card announcing new scenes (premium migrations 0047, 0050).
  const sceneAnnouncementsIpc = registerSceneAnnouncementsIpc({
    getMainWindow,
    userDataDir,
    access: galleryAccess,
    onAccountChange: (listener) => {
      const offMembership = accountIpc.entitlement.subscribe(listener);
      const offIdentity = accountIpc.onIdentityChange(listener);
      return () => {
        offMembership();
        offIdentity();
      };
    },
    logger: log,
  });
  // The member's name in the gallery. Registering contacts
  // nothing; the Plus tab asks for it when it opens.
  const plusProfileIpc = registerPlusProfileIpc({
    config: ACCOUNT_CONFIG,
    session: accountIpc.session,
  });

  /** Everything above let go of, at quit. */
  const dispose = () => {
    // Aborts a sign-in that is still waiting on the browser. Without it the
    // loopback socket outlives the quit, and the next launch cannot bind while
    // the old listener is still holding a port nobody is going to answer on.
    accountIpc.dispose();
    plusTermsNoticeIpc.dispose();
    sceneStoreIpc.dispose();
    disposeStoreSteps();
    lookStoreIpc.dispose();
    serverListings.dispose();
    creatorIpc.dispose();
    plusSubscription.dispose();
    sceneOwnership.dispose();
    scenePacksIpc.dispose();
    plusReviewIpc.dispose();
    disposeStudioInspect();
    disposeSceneBuilds();
    disposeSceneFailures();
    disposeFluidWallpapers();
    plusPublishingIpc.dispose();
    plusGalleryIpc.dispose();
    sceneRecoveryIpc.dispose();
    keptSceneSync.dispose();
    galleryClipIpc.dispose();
    publicScenesIpc.dispose();
    galleryCatalog.dispose();
    disposeDownloadsPaused();
    memberSharingIpc.dispose();
    sharedPresetLinksIpc.dispose();
    sharedPresetRatingsIpc.dispose();
    memberScenesIpc.dispose();
    // Its listening socket, like the forum's, must not outlive the app.
    studioAgentDoor.dispose().catch(() => undefined);
    // Claude Code ends with the app: nothing works in the member's project
    // once FluidEQ is gone.
    studioChat.dispose();
    plusProfileIpc.dispose();
    sceneAnnouncementsIpc.dispose();
  };

  return {
    accountIpc,
    sceneOwnership,
    serverListings,
    // What the lamps ask: the account's own scenes in its looks count, as
    // they play on the graph, approved or not.
    ownsAnyScene: () =>
      sceneOwnership.ownsAnything(memberScenesIpc.heldLookIds()),
    plusTermsNoticeIpc,
    engineCount,
    storeStepCount,
    scenePacksIpc,
    memberSharingIpc,
    plusGalleryIpc,
    plusReviewIpc,
    sceneAnnouncementsIpc,
    dispose,
  };
};

export default registerMemberServices;
