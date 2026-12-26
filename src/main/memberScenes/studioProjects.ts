import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { isSceneKind, type TSceneKind } from '../../common/sceneKind';
import writeFileAtomically from '../atomicWrite';

/**
 * The Studio's projects: every folder a member has worked on here, and which
 * one is open.
 *
 * The page names a project by an id made here, never by its folder, so the
 * rule that no path comes from the page holds with many folders as it did
 * with one. Only the open project is watched and only it plays; the others
 * are a line in a list until somebody picks them.
 *
 * The file used to hold one linked folder, `{ folder }`. That reads as a list
 * of one, open.
 */

export interface IStoredProject {
  id: string;
  folder: string;
  /** When it was last opened, so the list leads with the recent ones. */
  openedAt: number;
  /**
   * The FluidEQ scene this project was opened from, to look inside and take
   * ideas from. Such a project is never added to looks, exported or
   * published. Kept here, in the app's own data, and not in the folder,
   * where anyone could delete it.
   */
  official?: string;
  /**
   * A member's published scene, copied here to look inside. Like `official`
   * it is never added to looks, exported or published, and it is always
   * `origin: 'opened'`: somebody else wrote its files, so its chat asks
   * before every command and the scene can never be marked as trusted.
   */
  member?: IMemberCopyMark;
  /**
   * A folder FluidEQ did not make, which the member opened
   * (`projectOrigin.ts`). Absent on a project made here, and on one the
   * member said they trust.
   */
  origin?: 'opened';
  /**
   * What the scene publishes as, where it is not FluidEQ's: a project
   * FluidWallpapers' Studio made as a live wallpaper keeps that type when
   * it is published from here (`fluidWallpapersStudio.ts`). Absent is
   * FluidEQ's, as it always was.
   */
  kind?: TSceneKind;
}

/** Which member's scene, and which version of it, a copy was made from. */
export interface IMemberCopyMark {
  authorId: string;
  sceneId: string;
  version: number;
  /** The maker's name as the gallery showed it, for the Studio to say. */
  maker: string;
}

export interface IProjectList {
  projects: IStoredProject[];
  active?: string;
  /** Where "New project" makes its folders, once the member has chosen. */
  root?: string;
  /**
   * Folders of projects the member opened - "Open a folder" on a folder of
   * scenes rather than a scene - looked through again for new ones on every
   * scan (`projectScan.ts`). Never projects themselves.
   */
  roots?: string[];
  /**
   * Folders the member took off the list, which no scan puts back: a scan
   * of the projects folder on every opening of the picker brought a project
   * removed a moment ago straight back. Opening one again by hand ("Open a
   * folder", New project, an import) takes it off this list.
   */
  forgotten?: string[];
}

/**
 * More than anyone keeps going at once; the least recent fall off. It was
 * 40, and Ivan's own projects folder held 46 scenes on 2026-11-29: the list
 * was full, and the seven newest scenes in it could never get on.
 */
export const MAX_STUDIO_PROJECTS = 200;

const PROJECT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PACK_ID = /^[a-z][a-z0-9-]{1,47}$/;
/** The longest maker name kept; the gallery's own names are shorter. */
const MAX_MAKER_NAME = 80;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A member copy's mark as written, or nothing when any part is not one. */
export const readMemberCopyMark = (
  value: unknown,
): IMemberCopyMark | undefined =>
  isRecord(value) &&
  typeof value.authorId === 'string' &&
  PROJECT_ID.test(value.authorId) &&
  typeof value.sceneId === 'string' &&
  PACK_ID.test(value.sceneId) &&
  typeof value.version === 'number' &&
  Number.isInteger(value.version) &&
  value.version > 0 &&
  typeof value.maker === 'string' &&
  value.maker.length <= MAX_MAKER_NAME
    ? {
        authorId: value.authorId,
        sceneId: value.sceneId,
        version: value.version,
        maker: value.maker,
      }
    : undefined;

/**
 * What stands for a member copy's mark that could not be read: still a
 * mark, so the copy stays locked and careful, naming nobody.
 */
const UNREADABLE_MEMBER_MARK: IMemberCopyMark = {
  authorId: '00000000-0000-4000-8000-000000000000',
  sceneId: 'unknown',
  version: 1,
  maker: '',
};

/**
 * Opened to look inside, never the member's own: one of FluidEQ's scenes or
 * a copy of another member's. Never added, exported, published or renamed.
 */
export const isLookInside = (project: IStoredProject) =>
  project.official !== undefined || project.member !== undefined;

/** One folder written two ways is still one project. */
export const sameFolder = (a: string, b: string) =>
  path.relative(path.resolve(a), path.resolve(b)) === '';

const readEntry = (value: unknown): IStoredProject | undefined => {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !PROJECT_ID.test(value.id) ||
    typeof value.folder !== 'string' ||
    !path.isAbsolute(value.folder) ||
    typeof value.openedAt !== 'number' ||
    !Number.isFinite(value.openedAt)
  ) {
    return undefined;
  }
  const entry: IStoredProject = {
    id: value.id,
    folder: value.folder,
    openedAt: value.openedAt,
    // `outside` and `trusted` are marks of the first version, whose
    // between-turns check marked the member's own projects: both are read
    // as their own. Any other mark that cannot be read is the careful one.
    ...(value.origin === undefined ||
    value.origin === 'outside' ||
    value.origin === 'trusted'
      ? {}
      : { origin: 'opened' as const }),
    ...(isSceneKind(value.kind) && value.kind !== 'fluideq'
      ? { kind: value.kind }
      : {}),
  };
  // A mark that cannot be read still marks the project: dropping it would
  // turn a FluidEQ scene, or a member's, into one that can be published.
  const member =
    value.member === undefined
      ? undefined
      : (readMemberCopyMark(value.member) ?? UNREADABLE_MEMBER_MARK);
  const marked: IStoredProject = member
    ? { ...entry, member, origin: 'opened' }
    : entry;
  if (value.official === undefined) {
    return marked;
  }
  return {
    ...marked,
    official:
      typeof value.official === 'string' && PACK_ID.test(value.official)
        ? value.official
        : 'unknown',
  };
};

/** A stored list of folders: every absolute one, each once. */
const foldersIn = (value: unknown): string[] =>
  (Array.isArray(value) ? value : []).filter(
    (folder, index, all): folder is string =>
      typeof folder === 'string' &&
      path.isAbsolute(folder) &&
      all.findIndex(
        (other) => typeof other === 'string' && sameFolder(other, folder),
      ) === index,
  );

/** `folders` no longer forgotten: the member opened them again by hand. */
const remembering = (
  list: IProjectList,
  folders: readonly string[],
): IProjectList => {
  const forgotten = (list.forgotten ?? []).filter(
    (folder) => !folders.some((opened) => sameFolder(opened, folder)),
  );
  const { forgotten: _was, ...rest } = list;
  return forgotten.length > 0 ? { ...rest, forgotten } : rest;
};

/** Whether the member took `folder` off the list (`IProjectList.forgotten`). */
export const isForgotten = (list: IProjectList, folder: string) =>
  (list.forgotten ?? []).some((gone) => sameFolder(gone, folder));

/** Lists that could not be read and still stand where the next is written. */
const unreadLists = new Set<string>();

/**
 * A list that cannot be read, kept beside its place under a name of its own:
 * the next one was written over it, with every project opened outside the
 * projects folder gone from it for good.
 */
const setListAside = (file: string) => {
  try {
    const { mtimeMs } = fs.statSync(file);
    fs.renameSync(file, `${file}.${Math.floor(mtimeMs)}.unreadable`);
    unreadLists.delete(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      unreadLists.delete(file);
      return;
    }
    unreadLists.add(file);
  }
};

export const readProjectList = (file: string): IProjectList => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    setListAside(file);
    return { projects: [] };
  }
  if (!isRecord(parsed)) {
    setListAside(file);
    return { projects: [] };
  }
  if (typeof parsed.folder === 'string' && path.isAbsolute(parsed.folder)) {
    const id = randomUUID();
    return {
      projects: [{ id, folder: parsed.folder, openedAt: 0 }],
      active: id,
    };
  }
  const projects: IStoredProject[] = [];
  (Array.isArray(parsed.projects) ? parsed.projects : []).forEach((raw) => {
    const entry = readEntry(raw);
    if (
      entry &&
      !projects.some(
        (kept) => kept.id === entry.id || sameFolder(kept.folder, entry.folder),
      )
    ) {
      projects.push(entry);
    }
  });
  const active =
    typeof parsed.active === 'string' &&
    projects.some((project) => project.id === parsed.active)
      ? parsed.active
      : undefined;
  const root =
    typeof parsed.root === 'string' && path.isAbsolute(parsed.root)
      ? parsed.root
      : undefined;
  const roots = foldersIn(parsed.roots);
  const forgotten = foldersIn(parsed.forgotten);
  return {
    projects,
    ...(active ? { active } : {}),
    ...(root ? { root } : {}),
    ...(roots.length > 0 ? { roots } : {}),
    ...(forgotten.length > 0 ? { forgotten } : {}),
  };
};

export const writeProjectList = (file: string, list: IProjectList) => {
  if (unreadLists.has(file)) {
    setListAside(file);
    if (unreadLists.has(file)) {
      // Still held: this one lasts until FluidEQ closes, and the one on disk
      // is read again when it opens.
      return;
    }
  }
  writeFileAtomically(file, JSON.stringify(list));
};

/** Most recently opened first. */
export const byRecent = (list: IProjectList): IStoredProject[] =>
  [...list.projects].sort((a, b) => b.openedAt - a.openedAt);

/** Open events can share a millisecond or follow a wall-clock correction.
 * Keep their persisted order strictly newer, without waiting for the clock.
 */
const nextOpening = (list: IProjectList, now: number, count: number): number =>
  list.projects.reduce(
    (latest, project) => Math.max(latest, project.openedAt + count),
    now,
  );

/**
 * The list with `folder` in it and open: a folder already there is reopened
 * rather than listed twice. `official` marks it as a FluidEQ scene opened to
 * look inside; a mark once given is never taken away here.
 */
export const withFolder = (
  given: IProjectList,
  folder: string,
  now: number,
  official?: string,
): IProjectList => {
  const list = remembering(given, [folder]);
  const known = list.projects.find((project) =>
    sameFolder(project.folder, folder),
  );
  if (known) {
    const marked: IProjectList =
      official && !known.official
        ? {
            ...list,
            projects: list.projects.map((project) =>
              project.id === known.id ? { ...project, official } : project,
            ),
          }
        : list;
    return withActive(marked, known.id, now);
  }
  const id = randomUUID();
  const projects = byRecent({
    projects: [
      ...list.projects,
      {
        id,
        folder,
        openedAt: nextOpening(list, now, 1),
        ...(official ? { official } : {}),
      },
    ],
  }).slice(0, MAX_STUDIO_PROJECTS);
  return { ...list, projects, active: id };
};

/**
 * The list with every one of `folders` in it and the first of them open. A
 * folder already there is reopened rather than listed twice, and keeps its
 * mark. Each is dated a millisecond behind the one before it, so the list
 * leads with the one that opened and the rest follow in the order given; past
 * `MAX_STUDIO_PROJECTS` the least recent fall off, as they always have.
 */
export const withFolders = (
  given: IProjectList,
  folders: readonly string[],
  now: number,
): IProjectList => {
  const list = remembering(given, folders);
  const [first] = folders;
  if (first === undefined) {
    return list;
  }
  const newest = nextOpening(list, now, folders.length);
  const projects = folders.reduce<IStoredProject[]>((kept, folder, index) => {
    const openedAt = newest - index;
    const known = kept.find((project) => sameFolder(project.folder, folder));
    return known
      ? kept.map((project) =>
          project.id === known.id ? { ...project, openedAt } : project,
        )
      : // A folder the member points at was made somewhere else.
        [...kept, { id: randomUUID(), folder, openedAt, origin: 'opened' }];
  }, list.projects);
  const opened = projects.find((project) => sameFolder(project.folder, first));
  return {
    ...list,
    projects: byRecent({ projects }).slice(0, MAX_STUDIO_PROJECTS),
    ...(opened ? { active: opened.id } : {}),
  };
};

/** The list with `id` open, or unchanged when there is no such project. */
export const withActive = (
  list: IProjectList,
  id: string,
  now: number,
): IProjectList =>
  list.projects.some((project) => project.id === id)
    ? {
        ...list,
        projects: list.projects.map((project) =>
          project.id === id
            ? { ...project, openedAt: nextOpening(list, now, 1) }
            : project,
        ),
        active: id,
      }
    : list;

/**
 * The list without `id`. Its folder is left exactly as it is on disk. When it
 * was the open one, the most recent of the rest opens in its place, so the
 * Studio never shows an empty bench while there is work to show.
 */
export const without = (list: IProjectList, id: string): IProjectList => {
  const gone = list.projects.find((project) => project.id === id);
  if (!gone) {
    return list;
  }
  const projects = list.projects.filter((project) => project.id !== id);
  // A scene opened to look inside is FluidEQ's copy, which no scan finds.
  const forgotten =
    isLookInside(gone) || isForgotten(list, gone.folder)
      ? list.forgotten
      : [...(list.forgotten ?? []), gone.folder];
  const { active, forgotten: _was, ...rest } = list;
  const kept: IProjectList = {
    ...rest,
    projects,
    ...(forgotten && forgotten.length > 0 ? { forgotten } : {}),
  };
  if (active !== id) {
    return active ? { ...kept, active } : kept;
  }
  const [next] = byRecent({ projects });
  return next ? { ...kept, active: next.id } : kept;
};

/**
 * The list with project `id` in `folder`: the same project, its folder renamed
 * on disk, keeping its id, its place in the list, its mark and whether it is
 * the open one.
 */
export const withProjectFolder = (
  list: IProjectList,
  id: string,
  folder: string,
): IProjectList => ({
  ...list,
  projects: list.projects.map((project) =>
    project.id === id ? { ...project, folder } : project,
  ),
});

/** The list with its projects folder set to `root`. */
export const withRoot = (list: IProjectList, root: string): IProjectList => ({
  ...list,
  root,
});
