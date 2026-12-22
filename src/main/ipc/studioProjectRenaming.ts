import { ipcMain } from 'electron';
import { renameProjectFolder } from '../memberScenes/projectRename';
import {
  isLookInside,
  withProjectFolder,
  type IProjectList,
} from '../memberScenes/studioProjects';
import type { IProjectBench } from './studioProjectBench';
import type { TRenameProjectResult } from './studioProjectTypes';

/**
 * Renaming a Studio project: its scene and its folder, where the folder
 * already is, under the same id. Apart from `studioProjectsIpc.ts`, which
 * hands it the list, how to adopt one and the bench that watches the open
 * project - the one thing a rename has to wait on.
 */

export interface IStudioProjectRenamingDeps {
  /** The list as it is now. */
  list: () => IProjectList;
  /** Takes a list on: settles, writes and announces it. */
  adopt: (list: IProjectList) => void;
  bench: Pick<
    IProjectBench,
    | 'isRenaming'
    | 'setRenaming'
    | 'watching'
    | 'stop'
    | 'start'
    | 'refreshNames'
  >;
  /** Its chat lets go of its folder; false while it is answering in it. */
  leaveFolder?: (id: string) => Promise<boolean>;
  /**
   * A project's folder was renamed: its chat, shared with FluidWallpapers
   * by its folder (`studioShare/sharedChats.ts`), follows it.
   */
  onFolderMoved?: (from: string, to: string) => void;
  logger?: { warn(message: string): void };
}

/** Registers `studio-rename-project`; the returned function removes it. */
export const registerStudioProjectRenaming = ({
  list,
  adopt,
  bench,
  leaveFolder,
  onFolderMoved,
  logger,
}: IStudioProjectRenamingDeps) => {
  // Renames a project's scene and its folder, where the folder already is,
  // under the same id. The folder is let go of first — its watcher closed and
  // the build it was reading finished — and the project then opens again from
  // its new folder, or from the old one when the rename could not happen.
  ipcMain.handle(
    'studio-rename-project',
    async (
      _event,
      id: unknown,
      name: unknown,
    ): Promise<TRenameProjectResult> => {
      // A member's own project is theirs to rename; a scene opened to look
      // inside, FluidEQ's or another member's, is nobody's to rename.
      const project = list().projects.find((entry) => entry.id === id);
      if (project && isLookInside(project)) {
        return 'refused';
      }
      if (!project || typeof name !== 'string') {
        return 'invalid';
      }
      if (bench.isRenaming()) {
        return 'failed';
      }
      bench.setRenaming(true);
      if (leaveFolder && !(await leaveFolder(project.id))) {
        bench.setRenaming(false);
        return 'working';
      }
      const holding =
        project.id === list().active ? bench.watching() : undefined;
      if (holding) {
        bench.stop();
        await holding.settled();
      }
      try {
        const renamed = await renameProjectFolder(project.folder, name);
        if (!renamed.ok) {
          return renamed.reason;
        }
        adopt(withProjectFolder(list(), project.id, renamed.folder));
        if (renamed.folder !== project.folder) {
          try {
            onFolderMoved?.(project.folder, renamed.folder);
          } catch (error) {
            logger?.warn(
              `A renamed project's chat did not follow its folder: ${String(error)}`,
            );
          }
        }
        return 'renamed';
      } catch (error) {
        logger?.warn(`Renaming a Studio project failed: ${String(error)}`);
        return 'failed';
      } finally {
        bench.setRenaming(false);
        if (!bench.watching()) {
          bench.start();
        }
        await bench.refreshNames();
      }
    },
  );
  return () => ipcMain.removeHandler('studio-rename-project');
};
