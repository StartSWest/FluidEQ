/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import type { TLocalizedName } from '../../common/scenePacks';
import type { TProjectBuild } from '../memberScenes/project';
import type { IProjectGlance } from '../memberScenes/projectGlance';
import type { IProjectPublished } from '../memberScenes/publishedRecords';
import type { IMemberSceneSummary } from '../memberScenes/store';
import { originOf } from '../memberScenes/projectOrigin';
import {
  byRecent,
  isLookInside,
  type IProjectList,
  type IStoredProject,
} from '../memberScenes/studioProjects';

/**
 * What the Studio's projects look like to the page, and what each of its
 * calls can answer.
 *
 * Apart from the handlers because the renderer imports every one of these
 * and should not be reaching into the IPC to get them.
 */

export interface IStudioProject {
  /** What the page names it by. Its folder is never accepted back. */
  id: string;
  /** The folder's own name and where it is, for display only. */
  folderName: string;
  path: string;
  /** What its scene is called, when its `pack.json` could be read. */
  names?: TLocalizedName;
  /** Its scene's id, from the same `pack.json`, when it could be read. */
  sceneId?: string;
  /**
   * A FluidEQ scene, opened to look inside and take ideas from: never added
   * to looks, exported or published.
   */
  official?: true;
  /**
   * A copy of another member's published scene, to look inside: never added
   * to looks, exported or published, and its chat always asks before a
   * command. Who made it and which version, for the Studio to say.
   */
  member?: { maker: string; version: number };
  /**
   * Its files came from outside FluidEQ (`projectOrigin.ts`): the chat asks
   * before every command until the member says the scene is theirs, which
   * a member copy can never be.
   */
  outside?: true;
  /**
   * What was last published from its folder here, and whether the folder
   * still holds exactly that (`publishedRecords.ts`). The page asks the
   * gallery whether that version is live.
   */
  published?: IProjectPublished;
  /** When somebody last worked on it (`projectGlance.ts`). */
  workedAt?: number;
  /** When its picture was drawn, when it has one: the page asks for it. */
  pictureAt?: number;
}

export interface IStudioState {
  /**
   * Whether another project may be started or opened: always, for an
   * account that is signed in. Decided here: the page is told, never asked.
   */
  mayAddProject: boolean;
  /** Where "New project" makes its folders, for display only. */
  projectsRoot: string;
  /** Most recently opened first. */
  projects: IStudioProject[];
  /** The project on the bench: the only one watched, the only one playing. */
  activeId?: string;
  /** The latest build of the open project, while the Studio is open. */
  build?: TProjectBuild;
  /**
   * Which build `build` is, beside it. Every announcement carries the
   * latest build, a name read or a mark moved as much as a save, and the page
   * took each as a new version: the stage compiled the same scene again, and
   * a Publish window still being prepared was closed without a word, as for a
   * real save (a tester's 3.0, 2026-12-20: Publish pressed, nothing sent,
   * nothing said).
   */
  buildId?: string;
  /** The open project's copy in the member's looks, once they kept one. */
  look?: IStudioLookCopy;
}

/**
 * A scene's copy in the member's looks, beside the same scene on the bench:
 * its version number, and whether it is exactly what the bench plays.
 */
export interface IStudioLookCopy {
  version: number;
  current: boolean;
}

export type TNewProjectResult =
  | 'written'
  /** The projects folder already has a folder of that name. */
  | 'exists'
  /** Nothing of the name is usable as a folder name. */
  | 'invalid'
  | 'failed'
  /** Nobody is signed in to keep a project under. */
  | 'signed-out';

/**
 * What a scan for new projects did: the list as it is after, and how many
 * folders it found that were not on it.
 */
export interface IRescanProjectsResult {
  state: IStudioState;
  added: number;
  /** The list changed: scenes added, or a folder of projects taken off it. */
  changed: boolean;
}

/** What "Open a folder…" did. */
export interface ILinkFolderResult {
  state: IStudioState;
  /** `wallpapers`: all it holds is FluidWallpapers', which opens it itself. */
  outcome: 'linked' | 'cancelled' | 'signed-out' | 'wallpapers';
}

export type TAddOutcome =
  | {
      ok: true;
      scene: IMemberSceneSummary;
      /** The look was already there, and now plays this version. */
      updated: boolean;
    }
  | {
      ok: false;
      reason: 'signed-out' | 'no-build' | 'refused' | 'inspect-only';
    };

export type TRenameProjectResult =
  | 'renamed'
  | 'exists'
  | 'invalid'
  | 'failed'
  | 'refused'
  /** Its assistant is answering in it, and is not cut short for a name. */
  | 'working';

/**
 * What importing one's own scene did to the Studio's list: made a project of
 * it, found one already holding it, or could make none — no name left to
 * give its folder, or every numbered variant of that name taken.
 */
export type TProjectRestore = 'restored' | 'present' | 'invalid' | 'taken';

/**
 * What opening a FluidEQ scene in the Studio did: made a project of it, went
 * back to the one already made, or could make none.
 */
export type TInspection = 'opened' | 'present' | 'invalid' | 'taken';

/**
 * The Studio as the page draws it: every project, and the open one when the
 * member may use it — the bench never holds one they may not.
 *
 * Pure, so what the page is told can be read without the watcher, the dialogs
 * and the eleven handlers around it.
 */
export const studioStateOf = (
  list: IProjectList,
  seen: {
    mayAddProject: boolean;
    projectsRoot: string;
    /** Each project's scene name, read from its `pack.json`, by project id. */
    names: ReadonlyMap<string, TLocalizedName>;
    /** Each project's scene id, from the same file, by project id. */
    sceneIds?: ReadonlyMap<string, string>;
    /** When each was worked on and drawn, by project id. */
    glances?: ReadonlyMap<string, IProjectGlance>;
    usable: (project: IStoredProject) => boolean;
    /** The latest build of the open project, while the Studio is open. */
    build?: TProjectBuild;
    /** Which build that is (`IStudioState.buildId`). */
    buildId?: string;
    /** What was last published from a folder here (`publishedRecords.ts`). */
    publishedOf?: (folder: string) => IProjectPublished | undefined;
  },
): IStudioState => ({
  mayAddProject: seen.mayAddProject,
  projectsRoot: seen.projectsRoot,
  projects: byRecent(list).map((project) => {
    const names = seen.names.get(project.id);
    const sceneId = seen.sceneIds?.get(project.id);
    const published = isLookInside(project)
      ? undefined
      : seen.publishedOf?.(project.folder);
    return {
      id: project.id,
      folderName: path.basename(project.folder),
      path: project.folder,
      ...(names ? { names } : {}),
      ...(sceneId ? { sceneId } : {}),
      ...(project.official ? { official: true as const } : {}),
      ...(project.member
        ? {
            member: {
              maker: project.member.maker,
              version: project.member.version,
            },
          }
        : {}),
      ...(originOf(project) === 'outside' ? { outside: true as const } : {}),
      ...(published ? { published } : {}),
      ...seen.glances?.get(project.id),
    };
  }),
  ...(list.active &&
  list.projects.some(
    (project) => project.id === list.active && seen.usable(project),
  )
    ? { activeId: list.active }
    : {}),
  ...(seen.build ? { build: seen.build } : {}),
  ...(seen.build && seen.buildId ? { buildId: seen.buildId } : {}),
});
