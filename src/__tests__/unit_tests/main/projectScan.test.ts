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
import findNewScenes from '../../../main/memberScenes/projectScan';
import type { IProjectList } from '../../../main/memberScenes/studioProjects';

/**
 * The scan behind the project picker's "Find new projects" (Ivan,
 * 2026-11-29: "find scan new things"): the scenes in the projects folder
 * and in listed folders of scenes that are not on the list yet.
 */

let base: string;
let projectsRoot: string;

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-scan-'));
  projectsRoot = path.join(base, 'FluidEQ Studio');
  fs.mkdirSync(projectsRoot);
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

describe('finding new scenes', () => {
  it('finds the scenes in the projects folder that are not listed', async () => {
    const known = scene(path.join(projectsRoot, 'Known'));
    const fresh = scene(path.join(projectsRoot, 'Fresh'));
    fs.mkdirSync(path.join(projectsRoot, 'Not a scene'));
    expect(await findNewScenes(listed(known), projectsRoot)).toEqual([fresh]);
    // The control: listed, it is not new.
    expect(await findNewScenes(listed(known, fresh), projectsRoot)).toEqual([]);
  });

  it('looks inside a listed folder of scenes, never inside a scene', async () => {
    const shelf = path.join(base, 'shelf');
    const later = scene(path.join(shelf, 'Later'));
    const project = scene(path.join(base, 'project'));
    // A scene's own sub-folder holding a pack.json is part of the scene.
    scene(path.join(project, 'variant'));
    expect(await findNewScenes(listed(shelf, project), projectsRoot)).toEqual([
      later,
    ]);
  });

  it('never looks inside a scene opened to look inside', async () => {
    const official = path.join(base, 'official');
    scene(path.join(official, 'inside'));
    const list: IProjectList = {
      projects: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          folder: official,
          openedAt: 1,
          official: 'aurora',
        },
      ],
    };
    expect(await findNewScenes(list, projectsRoot)).toEqual([]);
    // The control: the same folder as the member's own is looked inside.
    expect(await findNewScenes(listed(official), projectsRoot)).toEqual([
      path.join(official, 'inside'),
    ]);
  });

  it('finds nothing where the projects folder is not there yet', async () => {
    expect(
      await findNewScenes(listed(), path.join(base, 'never made')),
    ).toEqual([]);
  });
});
