/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { randomUUID } from 'crypto';
import type { BrowserWindow } from 'electron';
import type { TLocalizedName } from '../../common/scenePacks';
import {
  readProjectNames,
  readProjectSceneId,
  type TProjectBuild,
} from '../memberScenes/project';
import {
  readProjectGlance,
  type IProjectGlance,
} from '../memberScenes/projectGlance';
import {
  watchProject,
  type IProjectWatcher,
} from '../memberScenes/projectWatcher';
import { createSourceFeed } from '../memberScenes/sourceFeed';
import type { IProjectList } from '../memberScenes/studioProjects';

/**
 * What is watching the open project, and what it has read.
 *
 * Only the open project is watched, and only while the Studio is open.
 * Switching projects, closing the Studio or quitting stops the watcher, and
 * so does losing Plus on one of FluidEQ's own scenes opened to look inside;
 * the projects not open are a line in a list and cost nothing.
 */

export interface IProjectBenchDeps {
  getMainWindow: () => BrowserWindow | null;
  /** The list as it is now, and whether its open project may be used. */
  list: () => IProjectList;
  activeFolder: () => string | undefined;
  mayUseActive: () => boolean;
  /** Whether the Studio is on screen at all. */
  isOpen: () => boolean;
  /** A build landed, or a name changed: tell the page. */
  announce: () => void;
}

export interface IProjectBench {
  /** Each project's scene name, read from its `pack.json`, by project id. */
  readonly names: ReadonlyMap<string, TLocalizedName>;
  /** Each project's scene id, from the same `pack.json`, by project id. */
  readonly sceneIds: ReadonlyMap<string, string>;
  /** When each was last worked on and drawn (`projectGlance.ts`), by id. */
  readonly glances: ReadonlyMap<string, IProjectGlance>;
  /** The latest build of the open project, while the Studio is open. */
  lastBuild(): TProjectBuild | undefined;
  /**
   * Which build that is: new with every build the watcher makes, the same
   * however often the Studio is told again (`IStudioState.buildId`).
   */
  lastBuildId(): string | undefined;
  /** The watcher now, for a rename that has to wait for it to settle. */
  watching(): IProjectWatcher | undefined;
  start(): void;
  stop(): void;
  refreshNames(): Promise<void>;
  /** One project's own files or its picture changed: read it again. */
  look(id: string): Promise<void>;
  forget(id: string): void;
  /**
   * While a project's folder is being renamed nothing may watch it: a watcher
   * reads the move as the folder being gone, and the stage said the scene's
   * files were missing until the project opened again.
   */
  setRenaming(renaming: boolean): void;
  isRenaming(): boolean;
  /** The source the code pane is shown, fed from the watcher's own reads. */
  readSource: ReturnType<typeof createSourceFeed>['reader'];
}

export const createProjectBench = ({
  getMainWindow,
  list,
  activeFolder,
  mayUseActive,
  isOpen,
  announce,
}: IProjectBenchDeps): IProjectBench => {
  const names = new Map<string, TLocalizedName>();
  const sceneIds = new Map<string, string>();
  const glances = new Map<string, IProjectGlance>();
  let watcher: IProjectWatcher | undefined;
  let build: TProjectBuild | undefined;
  let buildId: string | undefined;
  let renaming = false;
  const sourceFeed = createSourceFeed((source) =>
    getMainWindow()?.webContents.send('studio-source-changed', source),
  );

  const look = async (id: string) => {
    const folder = list().projects.find((project) => project.id === id)?.folder;
    if (!folder) {
      return;
    }
    const before = glances.get(id);
    const now = await readProjectGlance(folder);
    glances.set(id, now);
    if (
      now.workedAt !== before?.workedAt ||
      now.pictureAt !== before?.pictureAt
    ) {
      announce();
    }
  };

  const stop = () => {
    watcher?.close();
    watcher = undefined;
    sourceFeed.reset();
    build = undefined;
    buildId = undefined;
  };

  const start = () => {
    stop();
    const folder = activeFolder();
    const { active } = list();
    if (!folder || !active || !isOpen() || !mayUseActive() || renaming) {
      return;
    }
    watcher = watchProject(
      folder,
      (next) => {
        build = next;
        buildId = randomUUID();
        // Held by the id this watcher started with, so a build that lands as
        // the member switches projects cannot rename the one they switched to.
        if (next.ok) {
          names.set(active, next.pack.names);
          sceneIds.set(active, next.pack.id);
        }
        announce();
        // Read again by `refreshNames` whenever the list opens; a failure
        // here leaves the last answer.
        look(active).catch(() => undefined);
      },
      {
        read: sourceFeed.reader(),
        onNotes: () =>
          getMainWindow()?.webContents.send('studio-notes-changed', active),
      },
    );
  };

  /** Every project's name, read afresh: they are edited outside the app. */
  const refreshNames = async () => {
    await Promise.all(
      list().projects.map(async (project) => {
        const [read, sceneId, glance] = await Promise.all([
          readProjectNames(project.folder),
          readProjectSceneId(project.folder),
          readProjectGlance(project.folder),
        ]);
        glances.set(project.id, glance);
        if (read) {
          names.set(project.id, read);
        } else {
          names.delete(project.id);
        }
        if (sceneId) {
          sceneIds.set(project.id, sceneId);
        } else {
          sceneIds.delete(project.id);
        }
      }),
    );
    announce();
  };

  return {
    names,
    sceneIds,
    glances,
    lastBuild: () => build,
    lastBuildId: () => buildId,
    watching: () => watcher,
    start,
    stop,
    refreshNames,
    look,
    forget: (id) => {
      names.delete(id);
      sceneIds.delete(id);
      glances.delete(id);
    },
    setRenaming: (next) => {
      renaming = next;
    },
    isRenaming: () => renaming,
    readSource: () => sourceFeed.reader(),
  };
};
