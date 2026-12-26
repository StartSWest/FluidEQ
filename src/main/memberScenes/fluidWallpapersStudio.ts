import fs from 'fs';
import path from 'path';
import {
  isSceneKind,
  STUDIO_SCENE_KIND,
  type TSceneKind,
} from '../../common/sceneKind';
import { sameFolder, type IStoredProject } from './studioProjects';

/**
 * FluidWallpapers' Studio projects, read only: which folders are its own, so
 * that FluidEQ's Studio leaves them to it (Ivan, 2026-12-21: "lets NOT show
 * the wallpers app scenes inside fluid eq studio"; from 2026-11-29 until then
 * they were listed here), and what a folder both list publishes as.
 *
 * The mirror of what FluidWallpapers reads of FluidEQ
 * (`FluidWallpapers/src/main/studio/adopt/findFluideqStudio.ts`,
 * `fluideqLists.ts`): its own data folders' lists of projects, each list's
 * projects folder or its default, `Documents\FluidWallpapers Studio`.
 * FluidEQ never writes, moves or deletes anything there; it reads the list
 * the way FluidWallpapers wrote it - the same `member-scenes/studio.json`
 * format as FluidEQ's own, plus each project's `kind`.
 */

/** Where each data folder keeps its Studio list, the same place as FluidEQ's. */
const LIST_FILE = path.join('member-scenes', 'studio.json');

/** FluidWallpapers' projects folder while its list names none. */
export const FLUIDWALLPAPERS_STUDIO_FOLDER = 'FluidWallpapers Studio';

/** The ids FluidWallpapers adopted from FluidEQ's own list: FluidEQ's scenes. */
const ADOPTION_FILE = 'studio-adopted.json';

/**
 * FluidWallpapers' data folders under `appDataDir`: its product name, which
 * the installed app and `pnpm dev` share, and its package name, which a
 * case-sensitive system keeps apart. Either, both or neither may be there.
 */
export const fluidWallpapersUserDataDirs = (appDataDir: string): string[] =>
  [
    path.join(appDataDir, 'FluidWallpapers'),
    path.join(appDataDir, 'fluidwallpapers'),
  ].filter(
    (dir, index, all) =>
      all.findIndex((other) => sameFolder(other, dir)) === index,
  );

/** A project FluidWallpapers lists, as FluidEQ takes it. */
export interface IFluidWallpapersProject {
  folder: string;
  /** What its scene publishes as, by FluidWallpapers' own rule. */
  kind: TSceneKind;
  /** The member made it in FluidWallpapers' Studio, or said it is theirs. */
  own: boolean;
}

export interface IFluidWallpapersStudio {
  projects: IFluidWallpapersProject[];
  /** Its projects folders: each list's, and the default. */
  roots: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readJson = async (file: string): Promise<unknown> => {
  try {
    return JSON.parse(await fs.promises.readFile(file, 'utf8'));
  } catch {
    // Not there, or not a list: it names nothing, as FluidWallpapers reads it.
    return undefined;
  }
};

const adoptedIds = async (userData: string): Promise<Set<string>> => {
  const record = await readJson(path.join(userData, ADOPTION_FILE));
  const entries =
    isRecord(record) && Array.isArray(record.projects) ? record.projects : [];
  return new Set(
    entries
      .map((entry) => (isRecord(entry) ? entry.id : undefined))
      .filter((id): id is string => typeof id === 'string'),
  );
};

/**
 * One list's projects, kinds by FluidWallpapers' rule (`kindOfProject`): the
 * kind the member chose, else FluidEQ's for a scene adopted from FluidEQ or
 * opened from elsewhere, else a wallpaper, which is what its Studio makes.
 * Scenes it opened to look inside are left out: they are FluidEQ's own
 * scenes, or another member's, which FluidEQ opens its own way.
 */
const projectsOf = (
  list: Record<string, unknown>,
  adopted: ReadonlySet<string>,
): IFluidWallpapersProject[] =>
  (Array.isArray(list.projects) ? list.projects : []).flatMap((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.folder !== 'string' ||
      !path.isAbsolute(entry.folder) ||
      entry.official !== undefined ||
      entry.member !== undefined
    ) {
      return [];
    }
    const opened = entry.origin === 'opened';
    const fromFluideq = typeof entry.id === 'string' && adopted.has(entry.id);
    let kind: TSceneKind = opened || fromFluideq ? 'fluideq' : 'wallpaper';
    if (isSceneKind(entry.kind)) {
      kind = entry.kind;
    }
    return [{ folder: entry.folder, kind, own: !opened }];
  });

export const readFluidWallpapersStudio = async (
  appDataDir: string,
  documentsDir: string,
): Promise<IFluidWallpapersStudio> => {
  const read = await Promise.all(
    fluidWallpapersUserDataDirs(appDataDir).map(async (userData) => {
      const list = await readJson(path.join(userData, LIST_FILE));
      return isRecord(list)
        ? { list, adopted: await adoptedIds(userData) }
        : undefined;
    }),
  );
  const lists = read.filter(
    (each): each is NonNullable<typeof each> => each !== undefined,
  );
  const roots = [
    ...lists.map(({ list }) =>
      typeof list.root === 'string' && path.isAbsolute(list.root)
        ? list.root
        : undefined,
    ),
    path.join(documentsDir, FLUIDWALLPAPERS_STUDIO_FOLDER),
  ].filter(
    (root, index, all): root is string =>
      root !== undefined &&
      all.findIndex(
        (other) => other !== undefined && sameFolder(other, root),
      ) === index,
  );
  const projects = lists
    .flatMap(({ list, adopted }) => projectsOf(list, adopted))
    .filter(
      (project, index, all) =>
        all.findIndex((other) => sameFolder(other.folder, project.folder)) ===
        index,
    );
  return { projects, roots };
};

/**
 * What a project's scene publishes as: the type its list entry keeps, else
 * the one FluidWallpapers' Studio gives the same folder - a project both
 * Studios list publishes as the member set it there - else FluidEQ's.
 * Publishing from FluidEQ never flips it silently.
 */
export const kindOfProject = (
  project: IStoredProject,
  theirs: IFluidWallpapersStudio,
): TSceneKind =>
  project.kind ??
  theirs.projects.find((each) => sameFolder(each.folder, project.folder))
    ?.kind ??
  STUDIO_SCENE_KIND;

/** Whether `folder` is `root` or anywhere below it. */
const isWithin = (folder: string, root: string): boolean => {
  const way = path.relative(root, folder);
  return way === '' || (!way.startsWith('..') && !path.isAbsolute(way));
};

/**
 * Whether a project is FluidWallpapers': it lives in one of its projects
 * folders, or was listed here as a wallpaper while they were. Never one in
 * FluidEQ's own projects folder, whatever else is said of it, and a projects
 * folder of theirs that holds FluidEQ's (somebody pointed it at Documents)
 * says nothing about what is in it.
 */
export const isFluidWallpapersProject = (
  project: Pick<IStoredProject, 'folder' | 'kind'>,
  theirs: Pick<IFluidWallpapersStudio, 'roots'>,
  projectsRoot: string,
): boolean =>
  !isWithin(project.folder, projectsRoot) &&
  (project.kind === 'wallpaper' ||
    theirs.roots.some(
      (root) => !isWithin(projectsRoot, root) && isWithin(project.folder, root),
    ));
