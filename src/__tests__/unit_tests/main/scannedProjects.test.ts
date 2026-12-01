/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import path from 'path';
import {
  applyScan,
  withRoots,
  withScanned,
} from '../../../main/memberScenes/scannedProjects';
import {
  MAX_STUDIO_PROJECTS,
  withFolder,
  without,
  type IProjectList,
} from '../../../main/memberScenes/studioProjects';

/**
 * What a scan for new projects does to the Studio's list (Ivan,
 * 2026-11-29: "find scan new things", "I can't open FluidWallpapers scenes
 * in FluidEQ Studio??").
 */

const at = (name: string) => path.join(path.resolve('/scenes'), name);

describe('projects found by a scan', () => {
  it('adds the folders not listed, leaves the open one open, and lists nothing twice', () => {
    let list = withFolder({ projects: [] }, at('city'), 5);
    const open = list.active;
    const found = withScanned(list, [
      { folder: at('city') },
      { folder: at('sea') },
      { folder: at('sea') },
      { folder: at('forest') },
    ]);
    expect(found.added).toBe(2);
    list = found.list;
    expect(list.active).toBe(open);
    expect(list.projects.map((project) => project.folder).sort()).toEqual(
      [at('city'), at('forest'), at('sea')].sort(),
    );
    // Found, not made here: careful until the member trusts it.
    expect(
      list.projects.find((project) => project.folder === at('sea'))?.origin,
    ).toBe('opened');
    // Nothing new: the same list back, untouched.
    expect(withScanned(list, [{ folder: at('sea') }])).toEqual({
      list,
      added: 0,
    });
  });

  it('keeps a wallpaper FluidWallpapers made as the member’s own, and a wallpaper', () => {
    const { list } = withScanned({ projects: [] }, [
      { folder: at('skyline'), kind: 'wallpaper', own: true },
      { folder: at('fluid'), kind: 'fluideq', own: true },
    ]);
    const skyline = list.projects.find(
      (project) => project.folder === at('skyline'),
    );
    expect(skyline?.kind).toBe('wallpaper');
    expect(skyline?.origin).toBeUndefined();
    // FluidEQ's own kind is the absent one, as every project's always was.
    expect(
      list.projects.find((project) => project.folder === at('fluid'))?.kind,
    ).toBeUndefined();
  });

  it('never pushes a project the member opened off a full list', () => {
    let list: IProjectList = { projects: [] };
    for (let index = 0; index < MAX_STUDIO_PROJECTS; index += 1) {
      list = withFolder(list, at(`opened-${index}`), index + 1);
    }
    const found = withScanned(list, [{ folder: at('late') }]);
    expect(found.added).toBe(0);
    expect(found.list.projects).toHaveLength(MAX_STUDIO_PROJECTS);
    // The control: one place free, and the found folder takes it.
    const roomy = withScanned({ ...list, projects: list.projects.slice(1) }, [
      { folder: at('late') },
    ]);
    expect(roomy.added).toBe(1);
  });

  it('never puts back a project the member took off the list', () => {
    let list = withFolder({ projects: [] }, at('city'), 1);
    list = withFolder(list, at('sea'), 2);
    const sea = list.projects.find((project) => project.folder === at('sea'));
    list = without(list, sea?.id ?? '');
    expect(withScanned(list, [{ folder: at('sea') }]).added).toBe(0);
    // The control: a folder never taken off is added.
    expect(withScanned(list, [{ folder: at('forest') }]).added).toBe(1);
  });

  it('keeps more projects than one projects folder held on the day it was raised', () => {
    // Ivan's OneDrive folder held 46 scenes on 2026-11-29; 40 was the cap.
    expect(MAX_STUDIO_PROJECTS).toBeGreaterThanOrEqual(100);
  });
});

describe('a folder of projects listed as a project', () => {
  it('is taken off as a project and kept as a folder of projects', () => {
    let list = withFolder({ projects: [] }, at('city'), 1);
    list = withFolder(list, at('FluidWallpapers Studio'), 2);
    const rooted = withRoots(list, [at('FluidWallpapers Studio')]);
    expect(rooted.projects.map((project) => project.folder)).toEqual([
      at('city'),
    ]);
    expect(rooted.roots).toEqual([at('FluidWallpapers Studio')]);
    // Kept once, however often it is found.
    expect(withRoots(rooted, [at('FluidWallpapers Studio')]).roots).toEqual([
      at('FluidWallpapers Studio'),
    ]);
  });

  it('hands the bench to its first scene when it was the open one', () => {
    let list = withFolder({ projects: [] }, at('city'), 1);
    list = withFolder(list, at('FluidWallpapers Studio'), 2);
    const skyline = at('FluidWallpapers Studio/LilinWallpapers/Skyline');
    const applied = applyScan(list, {
      found: [{ folder: skyline, kind: 'wallpaper', own: true }],
      roots: [{ folder: at('FluidWallpapers Studio'), first: skyline }],
    });
    expect(applied.changed).toBe(true);
    expect(applied.added).toBe(1);
    const open = applied.list.projects.find(
      (project) => project.id === applied.list.active,
    );
    expect(open?.folder).toBe(skyline);
    expect(
      applied.list.projects.some(
        (project) => project.folder === at('FluidWallpapers Studio'),
      ),
    ).toBe(false);
  });

  it('leaves the open project open when the root was not it, and says nothing changed when nothing did', () => {
    let list = withFolder({ projects: [] }, at('shelf'), 1);
    list = withFolder(list, at('city'), 2);
    const applied = applyScan(list, {
      found: [{ folder: at('shelf/one') }],
      roots: [{ folder: at('shelf'), first: at('shelf/one') }],
    });
    expect(
      applied.list.projects.find(
        (project) => project.id === applied.list.active,
      )?.folder,
    ).toBe(at('city'));
    const still = applyScan(applied.list, { found: [], roots: [] });
    expect(still).toEqual({ list: applied.list, added: 0, changed: false });
  });
});
