import { dialog, ipcMain, shell, type BrowserWindow } from 'electron';
import { memberLookId, parseMemberLookId } from '../../common/memberScenes';
import type { IScenePack } from '../../common/scenePacks';
import type { IAccountSession } from '../account/session';
import type { IProjectPublished } from '../memberScenes/publishedRecords';
import type { ISceneOwnership } from '../plus/sceneOwnership';
import {
  createMemberSceneStore,
  type IMemberSceneStore,
} from '../memberScenes/store';
import {
  loadVisibleScene,
  sceneListing,
  visibleScenes,
  type IMemberScenesListing,
  type ISceneViewer,
  type IVisibleScene,
} from '../memberScenes/visibleScenes';
import {
  registerStudioProjectsIpc,
  type IStudioProjectsIpcRegistration,
} from './studioProjectsIpc';
import type { TInspection, TProjectRestore } from './studioProjectTypes';

/**
 * Member scenes, as the renderer sees them, and the Studio hung off them.
 *
 * A member scene plays for an account that owns it — bought, or its own,
 * published or not (`mayPlayLook`) — asked fresh on every call rather than once at
 * startup, exactly as FluidEQ's own looks are. Removing one does not ask: a
 * member can always take a scene out of the app.
 *
 * What is here is the scenes themselves — which of them this account may see,
 * load and remove. The Studio's projects are `studioProjectsIpc.ts`, which
 * this starts and hands the two things it cannot answer for itself: who is
 * signed in, and how to say the scene list has changed.
 */

export type { IMemberScenesListing } from '../memberScenes/visibleScenes';
export type {
  ILinkFolderResult,
  IRescanProjectsResult,
  IStudioProject,
  IStudioState,
  TAddOutcome,
  TInspection,
  TNewProjectResult,
  TProjectRestore,
  TRenameProjectResult,
} from './studioProjectTypes';

interface IDialogLike {
  showOpenDialog: typeof dialog.showOpenDialog;
}

export interface IMemberScenesIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  /** The member's Documents folder, where projects go until they choose. */
  documentsDir: string;
  /** Where every app keeps its data folder (FluidWallpapers' list is there). */
  appDataDir?: string;
  session: IAccountSession;
  /** Which scenes this account may play (`plus/sceneOwnership.ts`). */
  ownership: Pick<ISceneOwnership, 'owns' | 'subscribe'>;
  logger?: { info(message: string): void; warn(message: string): void };
  dialogImpl?: IDialogLike;
  openPath?: (target: string) => Promise<string>;
  /** What was last published from a project's folder (`publishedRecords.ts`). */
  publishedOf?: (folder: string) => Promise<IProjectPublished | undefined>;
  /** Records the folders holding a publication held here (`publishedAdoption.ts`). */
  adoptPublished?: (folders: readonly string[]) => Promise<boolean>;
  /** What an earlier FluidEQ left in a project folder, taken back out (`studioProjectsIpc.ts`). */
  tidyProject?: (folder: string) => void;
  /** The member trusted a scene from outside FluidEQ (`studioProjectsIpc.ts`). */
  onTrusted?: (id: string) => void;
  /** A project's folder was renamed: its shared chat follows it (`studioProjectsIpc.ts`). */
  onFolderMoved?: (from: string, to: string) => void;
  /** A project's chat lets go of its folder; false while it is answering. */
  leaveFolder?: (id: string) => Promise<boolean>;
  /** A look removed from this computer: its last build goes with it (`sceneBuilds.ts`). */
  forgetBuild?: (lookId: string) => void;
  /**
   * A scene was handed out to be drawn — the graph, a desktop background:
   * where a newer version the catalog lists is fetched (`updateOnPlay`).
   */
  onPlayed?: (lookId: string) => void;
}

export interface IMemberScenesIpcRegistration {
  store: IMemberSceneStore;
  /**
   * The same account and ownership check as the renderer's load request,
   * and whether this account made the scene: a desktop background is run
   * by who made it (`sceneRules.ts`), as the window's own list says.
   */
  loadVisible(lookId: unknown): IVisibleScene | undefined;
  /**
   * The look ids of every scene this account holds here, playable or not:
   * what the lamps' gate counts a maker's own scene from. Read again only
   * after the list is announced, because the gate asks on every frame.
   */
  heldLookIds(): readonly string[];
  subscribeScenes(listener: () => void): () => void;
  /** The open project's folder, for export and publish. */
  activeFolder(): string | undefined;
  /** Whether the open project is a FluidEQ scene, opened only to look inside. */
  activeIsInspection(): boolean;
  /** What the open project's scene publishes as. */
  activeKind: IStudioProjectsIpcRegistration['activeKind'];
  /** Whether the open project may be used; what publishing asks. */
  mayUseActive(): boolean;
  /** The member's own imported scene, back on the Studio's list. */
  restoreOwnProject(pack: IScenePack): Promise<TProjectRestore>;
  /** One of FluidEQ's own, written out as a project to look inside. */
  openInspection(pack: IScenePack): Promise<TInspection>;
  /** The Studio's list, as far as the member's AI may reach it. */
  agentProject: IStudioProjectsIpcRegistration['agentProject'];
  /** A listed project's folder, by its id: where its shared chat is kept. */
  folderOf: IStudioProjectsIpcRegistration['folderOf'];
  /** Whether a project's chat must ask before every command (`projectOrigin.ts`). */
  chatMustAsk: IStudioProjectsIpcRegistration['chatMustAsk'];
  /** The member's own project folders, for a look that will not play (`sceneRecovery.ts`). */
  ownProjectFolders: IStudioProjectsIpcRegistration['ownProjectFolders'];
  /** The scene list changed outside this file: an import, a takedown. */
  announce(): void;
  /**
   * A publication landed: what went out becomes the author's own look, so
   * the graph plays it from that moment (Ivan, 2026-10-21: "after publishing
   * an scene it needs to show in grahp").
   */
  keepPublished(author: string, pack: IScenePack): void;
  /** A chat's reply ended: the project list reads its folders again. */
  publishedMayHaveChanged(): void;
  dispose(): void;
}

const CHANNELS = [
  'member-scenes-list',
  'member-scenes-load',
  'member-scenes-remove',
] as const;

export const registerMemberScenesIpc = ({
  getMainWindow,
  userDataDir,
  documentsDir,
  appDataDir,
  session,
  ownership,
  logger,
  dialogImpl = dialog,
  openPath = (target) => shell.openPath(target),
  publishedOf,
  adoptPublished,
  tidyProject,
  forgetBuild,
  onTrusted,
  onFolderMoved,
  leaveFolder,
  onPlayed,
}: IMemberScenesIpcDeps): IMemberScenesIpcRegistration => {
  const store = createMemberSceneStore({ userDataDir, logger });

  const accountId = () => session.state().identity?.id;

  /** Who is asking, for the rules in `visibleScenes.ts`. */
  const viewer: ISceneViewer = {
    accountId,
    owns: (lookId) => ownership.owns(lookId),
  };

  const visible = () => visibleScenes(store, viewer);

  const listing = (): IMemberScenesListing => sceneListing(store, viewer);

  const loadVisible = (lookId: unknown): IVisibleScene | undefined => {
    const scene = loadVisibleScene(store, viewer, lookId);
    // Drawn from the copy here; a newer version is fetched behind it.
    if (scene && typeof lookId === 'string') {
      onPlayed?.(lookId);
    }
    return scene;
  };

  const sceneListeners = new Set<() => void>();

  // Every change to the store, and every change of account or ownership, is
  // announced, so the ids read since the last announcement are still true.
  let held: readonly string[] | undefined;
  const heldLookIds = () => {
    held ??= visible().map((scene) => scene.lookId);
    return held;
  };

  const announceScenes = () => {
    held = undefined;
    getMainWindow()?.webContents.send('member-scenes-changed', listing());
    sceneListeners.forEach((listener) => listener());
  };

  const studio = registerStudioProjectsIpc({
    getMainWindow,
    userDataDir,
    documentsDir,
    ...(appDataDir ? { appDataDir } : {}),
    store,
    accountId,
    announceScenes,
    dialogImpl,
    openPath,
    ...(logger ? { logger } : {}),
    ...(publishedOf ? { publishedOf } : {}),
    ...(adoptPublished ? { adoptPublished } : {}),
    ...(tidyProject ? { tidyProject } : {}),
    ...(onTrusted ? { onTrusted } : {}),
    ...(onFolderMoved ? { onFolderMoved } : {}),
    ...(leaveFolder ? { leaveFolder } : {}),
  });

  // A buy, a publication, an account changing, Plus: which scenes play
  // changed, and the Studio settles on a project the account may use.
  const unsubscribe = ownership.subscribe(() => {
    studio.accountChanged();
    announceScenes();
  });

  ipcMain.handle('member-scenes-list', () => listing());

  ipcMain.handle('member-scenes-load', (_event, lookId: unknown) => {
    return loadVisible(lookId)?.pack;
  });

  ipcMain.handle('member-scenes-remove', (_event, lookId: unknown) => {
    const ref =
      typeof lookId === 'string' ? parseMemberLookId(lookId) : undefined;
    // Only a scene this account can see may be removed by it. Not gated on
    // Plus: a member whose membership ended may still take their work out.
    const seen =
      ref !== undefined &&
      visible().some(
        (scene) =>
          scene.authorId === ref.authorId && scene.packId === ref.packId,
      );
    if (!ref || !seen) {
      return false;
    }
    const removed = store.remove(ref.authorId, ref.packId);
    if (removed) {
      forgetBuild?.(memberLookId(ref.authorId, ref.packId));
      announceScenes();
    }
    return removed;
  });

  return {
    store,
    loadVisible,
    heldLookIds,
    subscribeScenes: (listener) => {
      sceneListeners.add(listener);
      return () => {
        sceneListeners.delete(listener);
      };
    },
    activeFolder: studio.activeFolder,
    activeIsInspection: studio.activeIsInspection,
    activeKind: studio.activeKind,
    mayUseActive: studio.mayUseActive,
    restoreOwnProject: studio.restoreOwnProject,
    openInspection: studio.openInspection,
    agentProject: studio.agentProject,
    folderOf: studio.folderOf,
    chatMustAsk: studio.chatMustAsk,
    ownProjectFolders: studio.ownProjectFolders,
    announce: announceScenes,
    publishedMayHaveChanged: () => studio.publishedMayHaveChanged(),
    keepPublished: (author, pack) => {
      try {
        store.save(author, pack);
      } catch (error) {
        logger?.warn(
          `Keeping published scene ${pack.id} in the looks failed: ${String(error)}`,
        );
        return;
      }
      announceScenes();
      studio.announceStudio();
    },
    dispose: () => {
      unsubscribe();
      studio.dispose();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
