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
 * things"): the scenes in the projects folder and in listed folders of
 * scenes that are not on the list yet; never FluidWallpapers' (2026-12-21:
 * "lets NOT show the wallpers app scenes inside fluid eq studio").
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

const folders = (scan: { found: string[] }) => scan.found;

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
    const studio = path.join(documents, 'My scenes');
    const skyline = scene(path.join(studio, 'Lilin', 'Skyline'));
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
  it('keeps its projects: none is found here, listed there or not', async () => {
    const wallpapers = path.join(documents, 'FluidWallpapers Studio', 'Lilin');
    const skyline = scene(path.join(wallpapers, 'Skyline'));
    scene(path.join(wallpapers, 'Unlisted'));
    // FluidEQ's own, whatever the other app's list says of it.
    const adopted = scene(path.join(projectsRoot, 'Dancing Pet'));
    wallpapersList({
      root: wallpapers,
      projects: [
        { id: 'a', folder: skyline, openedAt: 5 },
        { id: 'c', folder: adopted, openedAt: 3 },
      ],
    });
    const theirs = await readFluidWallpapersStudio(appData, documents);
    expect(theirs.roots).toEqual([
      wallpapers,
      path.join(documents, 'FluidWallpapers Studio'),
    ]);
    // Its folder opened as a folder of projects once does not bring them back.
    const list: IProjectList = { projects: [], roots: [wallpapers] };
    expect(folders(await findNewProjects(list, projectsRoot, theirs))).toEqual([
      adopted,
    ]);
    // The control: not known to be its folder, they are found.
    expect(folders(await findNewProjects(list, projectsRoot))).toHaveLength(3);
  });

  it('hides nothing of FluidEQ’s when its folder is one that holds FluidEQ’s', async () => {
    const mine = scene(path.join(documents, 'Loose scene'));
    const known = scene(path.join(projectsRoot, 'Known'));
    const list: IProjectList = { projects: [], roots: [documents] };
    const scan = await findNewProjects(list, projectsRoot, {
      roots: [documents],
    });
    expect(folders(scan).sort()).toEqual([known, mine].sort());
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
