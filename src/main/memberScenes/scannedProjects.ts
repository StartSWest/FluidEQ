import { randomUUID } from 'crypto';
import type { TSceneKind } from '../../common/sceneKind';
import {
  byRecent,
  isForgotten,
  MAX_STUDIO_PROJECTS,
  sameFolder,
  type IProjectList,
  type IStoredProject,
} from './studioProjects';

/**
 * What a scan for new projects does to the Studio's list
 * (`projectScan.ts` finds them): the scenes it found put on it, and the
 * folders of scenes that were listed as projects turned back into what they
 * are.
 */

/** A scene a scan found, and what is known of it where it was found. */
export interface IFoundScene {
  folder: string;
  /** Its type, where another Studio's list or folder says (`IStoredProject.kind`). */
  kind?: TSceneKind;
  /**
   * Made by the member in another Studio (FluidWallpapers' own list says
   * so): theirs, as a project made here is. Otherwise found files are
   * somebody's until the member says they trust them.
   */
  own?: true;
}

/**
 * The list with `found` added, found by a scan rather than opened: the
 * project open stays open, and each new one is dated as never opened, so
 * past `MAX_STUDIO_PROJECTS` it is a found folder that falls off, never one
 * the member worked on. Each is `origin: 'opened'` unless it is the
 * member's own from another Studio - FluidEQ did not make it here, and a
 * folder copied in or synced from elsewhere is somebody's files until the
 * member says they trust them (`projectOrigin.ts`). `added` counts the
 * ones that made it onto the list.
 */
export const withScanned = (
  list: IProjectList,
  found: readonly IFoundScene[],
): { list: IProjectList; added: number } => {
  const fresh = found
    .filter(
      (scene, index) =>
        !isForgotten(list, scene.folder) &&
        !list.projects.some((project) =>
          sameFolder(project.folder, scene.folder),
        ) &&
        found.findIndex((other) => sameFolder(other.folder, scene.folder)) ===
          index,
    )
    .map((scene): IStoredProject => ({
      id: randomUUID(),
      folder: scene.folder,
      openedAt: 0,
      ...(scene.own ? {} : { origin: 'opened' as const }),
      ...(scene.kind && scene.kind !== 'fluideq' ? { kind: scene.kind } : {}),
    }));
  if (fresh.length === 0) {
    return { list, added: 0 };
  }
  const projects = byRecent({
    projects: [...list.projects, ...fresh],
  }).slice(0, MAX_STUDIO_PROJECTS);
  return {
    list: { ...list, projects },
    added: fresh.filter((entry) => projects.includes(entry)).length,
  };
};

/**
 * The list with each of `roots` taken off as a project and kept as a
 * folder of projects instead (`IProjectList.roots`): a folder of scenes
 * opened as one project only ever said "pack.json is missing" (Ivan,
 * 2026-11-29, his "FluidWallpapers Studio"). Nothing on disk is touched,
 * nor the chat kept under its id. A root that was open hands the bench to
 * `next`, the first of its own projects.
 */
export const withRoots = (
  list: IProjectList,
  roots: readonly string[],
  next?: string,
): IProjectList => {
  if (roots.length === 0) {
    return list;
  }
  const isRoot = (folder: string) =>
    roots.some((root) => sameFolder(root, folder));
  const projects = list.projects.filter((project) => !isRoot(project.folder));
  const kept = [...(list.roots ?? [])];
  roots.forEach((root) => {
    if (!kept.some((other) => sameFolder(other, root))) {
      kept.push(root);
    }
  });
  const activeGone =
    list.active !== undefined &&
    !projects.some((project) => project.id === list.active);
  const { active: _gone, ...rest } = list;
  let active: string | undefined = activeGone ? next : list.active;
  if (active !== undefined && !projects.some((p) => p.id === active)) {
    active = undefined;
  }
  return {
    ...rest,
    projects,
    roots: kept,
    ...(active ? { active } : {}),
  };
};

/**
 * A scan's findings put on the list as it is now (a project picked while
 * the folders were read stays picked): the new scenes, then the folders of
 * projects listed as projects turned back into folders of projects. A root
 * that was open hands the bench to its first scene. `changed` when the list
 * is not the one it was.
 */
export const applyScan = (
  list: IProjectList,
  scan: {
    found: readonly IFoundScene[];
    roots: readonly { folder: string; first: string }[];
  },
): { list: IProjectList; added: number; changed: boolean } => {
  const scanned = withScanned(list, scan.found);
  const openRoot = scan.roots.find((root) =>
    scanned.list.projects.some(
      (project) =>
        project.id === scanned.list.active &&
        sameFolder(project.folder, root.folder),
    ),
  );
  const next = openRoot
    ? scanned.list.projects.find((project) =>
        sameFolder(project.folder, openRoot.first),
      )?.id
    : undefined;
  const settled = withRoots(
    scanned.list,
    scan.roots.map((root) => root.folder),
    next,
  );
  return {
    list: settled,
    added: scanned.added,
    changed: scanned.added > 0 || settled !== scanned.list,
  };
};
