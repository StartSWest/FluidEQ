/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { readFluidWallpapersStudio } from '../../../main/memberScenes/fluidWallpapersStudio';
import findNewProjects from '../../../main/memberScenes/projectScan';
import type { IProjectList } from '../../../main/memberScenes/studioProjects';

/**
 * The scan behind the project picker (Ivan, 2026-11-29: "find scan new
 * things", "I can't open FluidWallpapers scenes in FluidEQ Studio?? we
 * should be able to, as we do in FluidWallpapers where we open FluidEQ
 * scenes"): the scenes in the projects folder, in FluidWallpapers' Studio
 * and in listed folders of scenes, that are not on the list yet.
 */

let base: string;
let projectsRoot: string;
let appData: string;
let documents: string;

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-scan-'));
  documents = path.join(base, 'Documents');
  appData = path.join(base, 'AppData');
  projectsRoot = path.join(documents, 'FluidEQ Studio');
  fs.mkdirSync(projectsRoot, { recursive: true });
  fs.mkdirSync(appData, { recursive: true });
});

afterEach(() => {
  fs.rmSync(base, { recursive: true, force: true });
});

const scene = (folder: string) => {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'pack.json'), '{}');
  return folder;
};

const listed = (...folders: string[]): IProjectList => ({
  projects: folders.map((folder, index) => ({
    id: `00000000-0000-4000-8000-00000000000${index}`,
    folder,
    openedAt: index,
  })),
});

/** FluidWallpapers' own list, written as its Studio writes it. */
const wallpapersList = (list: unknown, adopted: string[] = []) => {
  const userData = path.join(appData, 'FluidWallpapers');
  fs.mkdirSync(path.join(userData, 'member-scenes'), { recursive: true });
  fs.writeFileSync(
    path.join(userData, 'member-scenes', 'studio.json'),
    JSON.stringify(list),
  );
  fs.writeFileSync(
    path.join(userData, 'studio-adopted.json'),
    JSON.stringify({ v: 1, projects: adopted.map((id) => ({ id })) }),
  );
};

const folders = (scan: { found: { folder: string }[] }) =>
  scan.found.map((scene_) => scene_.folder);

describe('finding new scenes', () => {
  it('finds the scenes in the projects folder that are not listed', async () => {
    const known = scene(path.join(projectsRoot, 'Known'));
    const fresh = scene(path.join(projectsRoot, 'Fresh'));
    fs.mkdirSync(path.join(projectsRoot, 'Not a scene'));
    expect(folders(await findNewProjects(listed(known), projectsRoot))).toEqual(
      [fresh],
    );
    // The control: listed, it is not new.
    expect(
      folders(await findNewProjects(listed(known, fresh), projectsRoot)),
    ).toEqual([]);
  });

  it('never looks inside a scene, nor inside one opened to look inside', async () => {
    const project = scene(path.join(base, 'project'));
    scene(path.join(project, 'variant'));
    const official = path.join(base, 'official');
    scene(path.join(official, 'inside'));
    const list: IProjectList = {
      projects: [
        ...listed(project).projects,
        {
          id: '00000000-0000-4000-8000-000000000009',
          folder: official,
          openedAt: 9,
          official: 'aurora',
        },
      ],
    };
    expect(folders(await findNewProjects(list, projectsRoot))).toEqual([]);
    // The control: the same folder as the member's own is looked inside.
    expect(
      folders(await findNewProjects(listed(official), projectsRoot)),
    ).toEqual([path.join(official, 'inside')]);
  });

  it('finds nothing where the projects folder is not there yet', async () => {
    expect(
      folders(await findNewProjects(listed(), path.join(base, 'never made'))),
    ).toEqual([]);
  });
});

describe('a folder of projects listed as a project', () => {
  it('is found to be one, two levels deep, with its first scene', async () => {
    // FluidWallpapers' layout on Ivan's machine.
    const studio = path.join(documents, 'FluidWallpapers Studio');
    const skyline = scene(path.join(studio, 'LilinWallpapers', 'Skyline'));
    const scan = await findNewProjects(listed(studio), projectsRoot);
    expect(scan.roots).toEqual([{ folder: studio, first: skyline }]);
    expect(folders(scan)).toEqual([skyline]);
  });

  it('is not one when nothing below it is a scene: an empty project stays a project', async () => {
    const empty = path.join(base, 'empty');
    fs.mkdirSync(path.join(empty, 'assets'), { recursive: true });
    const scan = await findNewProjects(listed(empty), projectsRoot);
    expect(scan.roots).toEqual([]);
    expect(scan.found).toEqual([]);
  });

  it('is looked through again once it is kept as one', async () => {
    const shelf = path.join(base, 'shelf');
    const later = scene(path.join(shelf, 'Later'));
    const list: IProjectList = { projects: [], roots: [shelf] };
    expect(folders(await findNewProjects(list, projectsRoot))).toEqual([later]);
  });
});

describe('FluidWallpapers’ Studio', () => {
  it('lists its projects with their kinds, as FluidWallpapers reads FluidEQ’s', async () => {
    const wallpapers = path.join(documents, 'FluidWallpapers Studio', 'Lilin');
    const skyline = scene(path.join(wallpapers, 'Skyline'));
    const madeForFluideq = scene(path.join(wallpapers, 'Glow'));
    const adoptedFromFluideq = scene(path.join(projectsRoot, 'Dancing Pet'));
    const opened = scene(path.join(base, 'Downloaded'));
    const unlisted = scene(path.join(wallpapers, 'Unlisted'));
    const lookInside = scene(path.join(base, 'FluidEQ - aurora'));
    wallpapersList(
      {
        root: wallpapers,
        projects: [
          { id: 'a', folder: skyline, openedAt: 5 },
          { id: 'b', folder: madeForFluideq, openedAt: 4, kind: 'fluideq' },
          { id: 'c', folder: adoptedFromFluideq, openedAt: 3 },
          { id: 'd', folder: opened, openedAt: 2, origin: 'opened' },
          { id: 'e', folder: lookInside, openedAt: 1, official: 'aurora' },
        ],
      },
      ['c'],
    );
    const theirs = await readFluidWallpapersStudio(appData, documents);
    expect(theirs.roots).toEqual([
      wallpapers,
      path.join(documents, 'FluidWallpapers Studio'),
    ]);
    const scan = await findNewProjects(listed(), projectsRoot, theirs);
    const byFolder = new Map(scan.found.map((each) => [each.folder, each]));
    expect(byFolder.get(skyline)).toEqual({
      folder: skyline,
      kind: 'wallpaper',
      own: true,
    });
    expect(byFolder.get(madeForFluideq)).toEqual({
      folder: madeForFluideq,
      own: true,
    });
    expect(byFolder.get(adoptedFromFluideq)).toEqual({
      folder: adoptedFromFluideq,
      own: true,
    });
    // Opened from elsewhere in FluidWallpapers: still somebody's files.
    expect(byFolder.get(opened)).toEqual({ folder: opened });
    // In its projects folder, unlisted: a wallpaper, careful.
    expect(byFolder.get(unlisted)).toEqual({
      folder: unlisted,
      kind: 'wallpaper',
    });
    // Its look-inside copies are FluidEQ's own scenes, opened FluidEQ's way.
    expect(byFolder.has(lookInside)).toBe(false);
  });

  it('reads nothing when FluidWallpapers is not on this computer', async () => {
    const theirs = await readFluidWallpapersStudio(appData, documents);
    expect(theirs.projects).toEqual([]);
    // Its default projects folder is still a place to look.
    expect(theirs.roots).toEqual([
      path.join(documents, 'FluidWallpapers Studio'),
    ]);
  });

  it('reads a list that is not one as naming nothing', async () => {
    const userData = path.join(appData, 'FluidWallpapers');
    fs.mkdirSync(path.join(userData, 'member-scenes'), { recursive: true });
    fs.writeFileSync(
      path.join(userData, 'member-scenes', 'studio.json'),
      'not json',
    );
    expect(
      (await readFluidWallpapersStudio(appData, documents)).projects,
    ).toEqual([]);
  });
});
