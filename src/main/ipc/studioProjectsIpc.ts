import { dialog, ipcMain, shell, type BrowserWindow } from 'electron';
import path from 'path';
import type { IScenePack } from '../../common/scenePacks';
import { STUDIO_SCENE_KIND, type TSceneKind } from '../../common/sceneKind';
import { createPublishedMarks } from '../memberScenes/publishedMarks';
import type { IProjectPublished } from '../memberScenes/publishedRecords';
import {
  mayAddProject as mayAdd,
  mayUseProject,
  settledList,
  type IStudioAccess,
} from '../memberScenes/projectAccess';
import { defaultProjectsRoot } from '../memberScenes/projectFolders';
import {
  kindOfProject,
  readFluidWallpapersStudio,
} from '../memberScenes/fluidWallpapersStudio';
import createStudioLooksCopy from './studioLooksCopy';
import {
  findAgentProject,
  type TAgentProject,
} from '../studioAgent/agentProject';
import type { IMemberSceneStore } from '../memberScenes/store';
import {
  isLookInside,
  readProjectList,
  withActive,
  without,
  writeProjectList,
  type IProjectList,
  type IStoredProject,
} from '../memberScenes/studioProjects';
import { originOf, withTrusted } from '../memberScenes/projectOrigin';
import {
  studioStateOf,
  type IStudioState,
  type TInspection,
  type TProjectRestore,
} from './studioProjectTypes';
import { createProjectBench } from './studioProjectBench';
import { registerStudioProjectAdding } from './studioProjectAdding';
import { registerStudioProjectRenaming } from './studioProjectRenaming';
import { createProjectMaking } from './studioProjectMaking';
import { registerStudioProjectPanes } from './studioProjectPanes';

/**
 * The Studio's projects, as the renderer sees them.
 *
 * NO PATH EVER COMES FROM THE PAGE. Folders are chosen in the system dialog
 * here and named to the page by an id made here; a new project's name is the
 * one thing the page sends, and it becomes a single folder name inside the
 * projects folder (see `projectFolders.ts`). "Add to my looks" saves the
 * build this process made from the open project's folder — never a pack the
 * renderer hands back. The renderer is told each folder's path so the member
 * can see which is which; it cannot send one.
 *
 * Only the open project is watched, and only while the Studio is open.
 * Switching projects, closing the Studio, signing out or quitting stops the
 * watcher; the projects not open are a line in a list and cost nothing.
 *
 * Which projects may be used at all is `projectAccess.ts`, which is asked and
 * never re-derived here.
 */

interface IDialogLike {
  showOpenDialog: typeof dialog.showOpenDialog;
}

export interface IStudioProjectsIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  /** The member's Documents folder, where projects go until they choose. */
  documentsDir: string;
  /**
   * Where every app keeps its data folder, for FluidWallpapers' list of
   * projects (`fluidWallpapersStudio.ts`); the folder holding userData's.
   */
  appDataDir?: string;
  store: IMemberSceneStore;
  /** Read fresh on every call: the Studio is any signed-in account's. */
  accountId: () => string | undefined;
  /** The member scenes list changed: "Add to my looks" and a settings save. */
  announceScenes: () => void;
  logger?: { info(message: string): void; warn(message: string): void };
  dialogImpl?: IDialogLike;
  openPath?: (target: string) => Promise<string>;
  /** What was last published from a folder here (`publishedRecords.ts`). */
  publishedOf?: (folder: string) => Promise<IProjectPublished | undefined>;
  /**
   * Records the folders holding a publication this computer holds, which a
   * scene published before records existed has none of
   * (`publishedAdoption.ts`); true when one was.
   */
  adoptPublished?: (folders: readonly string[]) => Promise<boolean>;
  /**
   * What an earlier FluidEQ left in a project folder that belongs in
   * FluidEQ itself taken back out - its brief in the notes, its skills in
   * `.agents/skills` - for every project on the list, once at start.
   */
  tidyProject?: (folder: string) => void;
  /** The member trusted a scene from outside FluidEQ (`studioChat.ts`). */
  onTrusted?: (id: string) => void;
  /**
   * A project's folder was renamed: its chat, shared with FluidWallpapers
   * by its folder (`studioShare/sharedChats.ts`), follows it.
   */
  onFolderMoved?: (from: string, to: string) => void;
  /** A project's chat lets go of its folder; false while it is answering. */
  leaveFolder?: (id: string) => Promise<boolean>;
}

export interface IStudioProjectsIpcRegistration {
  /** The open project's folder, for export and publish. */
  activeFolder(): string | undefined;
  /** Whether the open project is a FluidEQ scene, opened only to look inside. */
  activeIsInspection(): boolean;
  /** What the open project's scene publishes as (`fluidWallpapersStudio.ts`). */
  activeKind(): Promise<TSceneKind>;
  /** Whether the open project may be used by who is asking (`projectAccess.ts`). */
  mayUseActive(): boolean;
  /** The member's own imported scene, back on the Studio's list. */
  restoreOwnProject(pack: IScenePack): Promise<TProjectRestore>;
  /** One of FluidEQ's own, written out as a project to look inside. */
  openInspection(pack: IScenePack): Promise<TInspection>;
  /** The project the member's AI names by folder, or the open one (`agentProject.ts`). */
  agentProject(folder?: string): TAgentProject;
  /** A listed project's folder, by its id: where its chat is kept, shared with FluidWallpapers. */
  folderOf(id: string): string | undefined;
  /** Whether a project's chat must ask before every command (`projectOrigin.ts`). */
  chatMustAsk(id: string): boolean;
  /** The folders of the member's own projects, never one only opened (`sceneRecovery.ts`). */
  ownProjectFolders(): readonly string[];
  /**
   * The account changed, or what it owns: the bench settles on a project
   * the account may use and the Studio is told.
   */
  accountChanged(): void;
  /** The Studio told again, so the bench shows its looks copy as it now is. */
  announceStudio(): void;
  /** A chat's reply ended: any project's files may have changed. */
  publishedMayHaveChanged(): void;
  dispose(): void;
}

const CHANNELS = [
  'studio-open',
  'studio-close',
  'studio-select-project',
  'studio-forget-project',
  'studio-trust-project',
  'studio-add-to-looks',
  'studio-show-folder',
] as const;

const STUDIO_FILE = path.join('member-scenes', 'studio.json');

export const registerStudioProjectsIpc = ({
  getMainWindow,
  userDataDir,
  documentsDir,
  appDataDir = path.dirname(userDataDir),
  store,
  accountId,
  announceScenes,
  logger,
  dialogImpl = dialog,
  openPath = (target) => shell.openPath(target),
  publishedOf,
  adoptPublished,
  tidyProject,
  onTrusted,
  onFolderMoved,
  leaveFolder,
}: IStudioProjectsIpcDeps): IStudioProjectsIpcRegistration => {
  const studioPath = path.join(userDataDir, STUDIO_FILE);

  let projects: IProjectList = readProjectList(studioPath);
  // Scenes opened to look inside are written by FluidEQ from their packs
  // and hold nothing to take back.
  projects.projects
    .filter((project) => !isLookInside(project))
    .forEach((project) => tidyProject?.(project.folder));
  let studioOpen = false;

  const activeProject = () =>
    projects.projects.find((project) => project.id === projects.active);
  const activeFolder = () => activeProject()?.folder;
  const activeIsInspection = () => {
    const active = activeProject();
    return active !== undefined && isLookInside(active);
  };

  /** Who is asking, for the access rules in `projectAccess.ts`. */
  const asking = (): IStudioAccess => ({
    signedIn: accountId() !== undefined,
  });

  const usable = (project: IStoredProject | undefined) =>
    project !== undefined && mayUseProject(asking());

  const mayUseActive = () => usable(activeProject());

  /** The project the page names, when the member may use it. */
  const usableProject = (id: string) => {
    const project = projects.projects.find((entry) => entry.id === id);
    return usable(project) ? project : undefined;
  };

  const settled = (list: IProjectList): IProjectList =>
    settledList(list, asking());

  const mayAddProject = () => mayAdd(asking());

  const projectsRoot = () => projects.root ?? defaultProjectsRoot(documentsDir);

  const studioState = (): IStudioState => {
    const build = studioOpen ? bench.lastBuild() : undefined;
    const buildId = build ? bench.lastBuildId() : undefined;
    const look = looksCopy.copyOf(build);
    const state = studioStateOf(projects, {
      mayAddProject: mayAddProject(),
      projectsRoot: projectsRoot(),
      names: bench.names,
      sceneIds: bench.sceneIds,
      glances: bench.glances,
      usable,
      ...(build ? { build } : {}),
      ...(buildId ? { buildId } : {}),
      ...(marks ? { publishedOf: marks.of } : {}),
    });
    return look ? { ...state, look } : state;
  };

  const tellStudio = () =>
    getMainWindow()?.webContents.send('studio-changed', studioState());

  // Each project's publication, read apart from any announcement
  // (`publishedMarks.ts`).
  const marks = publishedOf
    ? createPublishedMarks({
        stateOf: publishedOf,
        ...(adoptPublished ? { adopt: adoptPublished } : {}),
        folders: () =>
          projects.projects
            .filter((project) => !isLookInside(project))
            .map((project) => project.folder),
        isOpen: () => studioOpen,
        changed: tellStudio,
        ...(logger ? { logger } : {}),
      })
    : undefined;

  /** The Studio told; the open scene may have changed, so its mark is read. */
  const announceStudio = () => {
    tellStudio();
    const folder = activeFolder();
    if (folder && !activeIsInspection()) {
      marks?.refresh(folder);
    }
  };

  // The project's copy in the looks: kept from here, compared on the bench.
  const looksCopy = createStudioLooksCopy({
    store,
    accountId,
    activeFolder,
    activeIsInspection,
    announceScenes,
    announceStudio: () => announceStudio(),
    ...(logger ? { logger } : {}),
  });

  // What is watching the open project, and what it has read.
  const bench = createProjectBench({
    getMainWindow,
    list: () => projects,
    activeFolder,
    mayUseActive,
    isOpen: () => studioOpen,
    announce: announceStudio,
  });

  const adopt = (list: IProjectList) => {
    const next = settled(list);
    const switched = next.active !== projects.active;
    projects = next;
    writeProjectList(studioPath, next);
    if (switched || !bench.watching()) {
      bench.start();
    }
    // A folder just added may hold a scene published before records were
    // kept; one already compared costs a look at its pack.json.
    marks?.refresh();
  };

  // Making a project out of a scene, and the folder dialog both "open a
  // folder" paths use: `studioProjectMaking.ts`, which writes to the list
  // through `adopt` like everything else here.
  const { restoreOwnProject, openInspection, chooseFolder } =
    createProjectMaking({
      getMainWindow,
      list: () => projects,
      projectsRoot,
      adopt,
      refreshNames: bench.refreshNames,
      dialogImpl,
    });

  // Opening a folder, New project, the projects folder chosen and the scan
  // for new projects: `studioProjectAdding.ts`, writing to the list through
  // `adopt` like everything else here.
  const adding = registerStudioProjectAdding({
    list: () => projects,
    adopt,
    keep: (list) => {
      projects = list;
      writeProjectList(studioPath, projects);
    },
    studioState,
    mayAddProject,
    projectsRoot,
    chooseFolder,
    refreshNames: bench.refreshNames,
    appDataDir,
    documentsDir,
    ...(logger ? { logger } : {}),
  });
  const { scanProjects } = adding;

  ipcMain.handle('studio-open', async () => {
    studioOpen = true;
    // The list as saved may open on a project another account left open.
    adopt(projects);
    // And may list a folder of projects as one, which opened as nothing but
    // "pack.json is missing": the scan sorts it out before the bench shows it.
    await scanProjects();
    bench.start();
    bench.refreshNames().catch(() => undefined);
    return studioState();
  });

  ipcMain.handle('studio-close', () => {
    studioOpen = false;
    bench.stop();
  });

  // Choosing a project reads it afresh from its folder, every time, the one
  // already open included (Ivan, 2026-11-18: "when loading a project in the
  // Studio, refresh everything so it always loads any new change"). Its
  // pack.json and code are edited outside the app - by the member's editor,
  // by their AI, by a script writing through a temp file and a rename - and
  // choosing the open project again used to change nothing, so an edit the
  // watcher had not been told of stayed unread until FluidEQ restarted.
  // A switch starts the bench through `adopt`; a reselect restarts it here.
  // The names on the list are read again too.
  ipcMain.handle('studio-select-project', (_event, id: unknown) => {
    const wanted = projects.projects.find((project) => project.id === id);
    if (typeof id === 'string' && usable(wanted)) {
      const reselect = id === projects.active;
      adopt(withActive(projects, id, Date.now()));
      if (reselect) {
        bench.start();
      }
      bench.refreshNames().catch(() => undefined);
    }
    return studioState();
  });

  // The member says a scene from outside is theirs. From the Studio's own
  // page only, never from the chat: the AI has no way to this channel.
  ipcMain.handle('studio-trust-project', (_event, id: unknown) => {
    const project = projects.projects.find((entry) => entry.id === id);
    if (typeof id === 'string' && project && originOf(project) === 'outside') {
      adopt(withTrusted(projects, id));
      onTrusted?.(id);
    }
    return studioState();
  });

  // Takes the project off the list. Its folder, and every file in it, stays
  // exactly where it is. A FluidEQ scene opened to look inside and opened
  // again from its folder comes back as the member's own project; that gives
  // nothing away, because it plays outside the Studio only once published,
  // and the server refuses to publish a copy of FluidEQ's own
  // (`official_copy`).
  ipcMain.handle('studio-forget-project', (_event, id: unknown) => {
    const project = projects.projects.find((entry) => entry.id === id);
    if (typeof id === 'string' && project) {
      adopt(without(projects, id));
      bench.forget(id);
    }
    return studioState();
  });

  // Renaming a project's scene and its folder: `studioProjectRenaming.ts`.
  const disposeRenaming = registerStudioProjectRenaming({
    list: () => projects,
    adopt,
    bench,
    ...(onFolderMoved ? { onFolderMoved } : {}),
    ...(leaveFolder ? { leaveFolder } : {}),
    ...(logger ? { logger } : {}),
  });

  ipcMain.handle('studio-show-folder', async () => {
    const folder = activeFolder();
    if (folder && mayUseActive()) {
      await openPath(folder);
    }
  });

  // The notes, the Pictures card, the picture for the member's AI and the
  // scene's settings: `studioProjectPanes.ts`.
  const disposePanes = registerStudioProjectPanes({
    getMainWindow,
    usableProject,
    mayUseActive,
    activeFolder,
    pictureDrawn: (id) => {
      bench.look(id).catch(() => undefined);
    },
    // A settings save refreshes a copy already in the looks; that gives the
    // account nothing it did not have, so it asks only that this is the
    // member's own project.
    mayUpdateLook: () => !activeIsInspection(),
    accountId,
    store,
    announceScenes,
    dialogImpl,
    ...(logger ? { logger } : {}),
  });

  const activeKind = async (): Promise<TSceneKind> => {
    const active = activeProject();
    return active
      ? kindOfProject(
          active,
          await readFluidWallpapersStudio(appDataDir, documentsDir),
        )
      : STUDIO_SCENE_KIND;
  };

  return {
    activeFolder,
    activeIsInspection,
    activeKind,
    mayUseActive,
    restoreOwnProject,
    openInspection,
    agentProject: (folder) => findAgentProject(projects, folder, usable),
    folderOf: (id) =>
      projects.projects.find((entry) => entry.id === id)?.folder,
    chatMustAsk: (id) => {
      const project = projects.projects.find((entry) => entry.id === id);
      return project === undefined || originOf(project) === 'outside';
    },
    ownProjectFolders: () =>
      projects.projects
        .filter(
          (project) =>
            !isLookInside(project) &&
            originOf(project) === 'own' &&
            usable(project),
        )
        .map((project) => project.folder),
    accountChanged: () => {
      adopt(projects);
      bench.start();
      announceStudio();
    },
    announceStudio,
    publishedMayHaveChanged: () => {
      marks?.refresh();
      // The reply may have been a scene other than the open one's, which
      // nothing watches: it is the one being worked on now.
      if (studioOpen) {
        bench.refreshNames().catch(() => undefined);
      }
    },
    dispose: () => {
      bench.stop();
      disposePanes();
      adding.dispose();
      disposeRenaming();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
