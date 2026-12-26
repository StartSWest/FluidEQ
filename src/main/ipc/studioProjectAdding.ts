import { ipcMain } from 'electron';
import {
  isFluidWallpapersProject,
  readFluidWallpapersStudio,
} from '../memberScenes/fluidWallpapersStudio';
import { isProjectStart } from '../../common/studioProjectStart';
import {
  createProjectFolder,
  findProjectFolders,
} from '../memberScenes/projectFolders';
import findNewProjects from '../memberScenes/projectScan';
import {
  applyScan,
  withoutWallpapers,
  withRoots,
} from '../memberScenes/scannedProjects';
import {
  withFolder,
  withFolders,
  withRoot,
  type IProjectList,
} from '../memberScenes/studioProjects';
import type {
  ILinkFolderResult,
  IRescanProjectsResult,
  IStudioState,
  TNewProjectResult,
} from './studioProjectTypes';

/**
 * Every way a project gets onto the Studio's list from where the member
 * keeps it: "Open a folder…", "New project…", the projects folder chosen,
 * and the scan for new ones that the picker runs on every opening and on its
 * button (`projectScan.ts`). FluidWallpapers' projects are its own Studio's:
 * a scan takes them off, and "Open a folder" says where they open.
 * Apart from `studioProjectsIpc.ts`, which hands it the list and how to
 * adopt one; making a project out of a scene is `studioProjectMaking.ts`.
 *
 * NO PATH COMES FROM THE PAGE here either: folders are chosen in the system
 * dialog or found on disk, and a new project's name becomes one folder name
 * inside the projects folder (`projectFolders.ts`).
 */

export interface IStudioProjectAddingDeps {
  /** The list as it is now. */
  list: () => IProjectList;
  /** Takes a list on: settles, writes and announces it, and starts the bench. */
  adopt: (list: IProjectList) => void;
  /** Writes a list whose projects did not change (a new projects folder). */
  keep: (list: IProjectList) => void;
  studioState: () => IStudioState;
  mayAddProject: () => boolean;
  projectsRoot: () => string;
  /** The system's folder dialog (`studioProjectMaking.ts`). */
  chooseFolder: (
    properties: ('openDirectory' | 'createDirectory')[],
  ) => Promise<string | undefined>;
  /** Reads every project's scene name again. */
  refreshNames: () => Promise<void>;
  appDataDir: string;
  documentsDir: string;
  logger?: { warn(message: string): void };
}

const CHANNELS = [
  'studio-link-folder',
  'studio-rescan-projects',
  'studio-choose-root',
  'studio-create-project',
] as const;

export const registerStudioProjectAdding = ({
  list,
  adopt,
  keep,
  studioState,
  mayAddProject,
  projectsRoot,
  chooseFolder,
  refreshNames,
  appDataDir,
  documentsDir,
  logger,
}: IStudioProjectAddingDeps) => {
  /**
   * Adding a project runs one call at a time. The list is read before the
   * folder is made or chosen and written after, and two calls in flight
   * together each wrote the list they had read, so one of the two projects
   * was lost.
   */
  let adding: Promise<unknown> = Promise.resolve();
  const oneAtATime = <T>(work: () => Promise<T>): Promise<T> => {
    const run = adding.then(work, work);
    adding = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };

  // Scenes that appeared where the member keeps them since the list was
  // made (`projectScan.ts`), folders of projects listed as one taken back
  // off, and FluidWallpapers' projects too (`scannedProjects.ts`). Nothing
  // is written when nothing changed. Through `oneAtATime`, as every change
  // that adds to the list is, so a scan and "New project" can never each
  // write the list they read.
  const scanProjects = (): Promise<IRescanProjectsResult> =>
    oneAtATime(async () => {
      if (!mayAddProject()) {
        return { state: studioState(), added: 0, changed: false };
      }
      const theirs = await readFluidWallpapersStudio(appDataDir, documentsDir);
      const ours = () => withoutWallpapers(list(), theirs, projectsRoot());
      const scan = await findNewProjects(ours(), projectsRoot(), theirs);
      // Onto the list as it is now: a project picked while the folders
      // were read stays picked.
      const before = list();
      const applied = applyScan(ours(), scan);
      if (applied.list === before || !mayAddProject()) {
        return { state: studioState(), added: 0, changed: false };
      }
      adopt(applied.list);
      await refreshNames();
      return { state: studioState(), added: applied.added, changed: true };
    });

  ipcMain.handle('studio-link-folder', (): Promise<ILinkFolderResult> =>
    oneAtATime(async () => {
      if (!mayAddProject()) {
        return { state: studioState(), outcome: 'signed-out' };
      }
      const folder = await chooseFolder(['openDirectory']);
      if (!folder) {
        return { state: studioState(), outcome: 'cancelled' };
      }
      // A folder of scene folders lists every one of them, the first open.
      const theirs = await readFluidWallpapersStudio(appDataDir, documentsDir);
      const found = (await findProjectFolders(folder)).filter(
        (each) =>
          !isFluidWallpapersProject({ folder: each }, theirs, projectsRoot()),
      );
      if (!mayAddProject()) {
        return { state: studioState(), outcome: 'signed-out' };
      }
      if (found.length === 0) {
        return { state: studioState(), outcome: 'wallpapers' };
      }
      // A folder of projects is remembered as one, and looked through
      // again on every scan for the projects made in it later.
      const opened = withFolders(list(), found, Date.now());
      adopt(found.includes(folder) ? opened : withRoots(opened, [folder]));
      await refreshNames();
      return { state: studioState(), outcome: 'linked' };
    }),
  );

  ipcMain.handle('studio-rescan-projects', scanProjects);

  // Where new projects go: chosen once, in the system dialog, opening on
  // the folder in use now.
  ipcMain.handle('studio-choose-root', async () => {
    if (!mayAddProject()) {
      return studioState();
    }
    const root = await chooseFolder(['openDirectory', 'createDirectory']);
    if (root) {
      keep(withRoot(list(), root));
    }
    return studioState();
  });

  ipcMain.handle(
    'studio-create-project',
    (_event, name: unknown, start: unknown): Promise<TNewProjectResult> =>
      oneAtATime(async () => {
        if (!mayAddProject()) {
          return 'signed-out';
        }
        if (typeof name !== 'string') {
          return 'invalid';
        }
        const made = await createProjectFolder(
          projectsRoot(),
          name,
          isProjectStart(start) ? start : undefined,
        ).catch((error: unknown) => {
          logger?.warn(`A new Studio project failed: ${String(error)}`);
          return { ok: false, reason: 'failed' } as const;
        });
        if (!made.ok) {
          return made.reason;
        }
        adopt(withFolder(list(), made.folder, Date.now()));
        await refreshNames();
        return 'written';
      }),
  );

  return {
    scanProjects,
    dispose: () =>
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel)),
  };
};
