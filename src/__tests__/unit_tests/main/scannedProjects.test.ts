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
  withoutWallpapers,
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
 * 2026-11-29: "find scan new things"; 2026-12-21: "lets NOT show the wallpers
 * app scenes inside fluid eq studio").
 */

const at = (name: string) => path.join(path.resolve('/scenes'), name);

describe('projects found by a scan', () => {
  it('adds the folders not listed, leaves the open one open, and lists nothing twice', () => {
    let list = withFolder({ projects: [] }, at('city'), 5);
    const open = list.active;
    const found = withScanned(list, [
      at('city'),
      at('sea'),
      at('sea'),
      at('forest'),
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
    expect(withScanned(list, [at('sea')])).toEqual({
      list,
      added: 0,
    });
  });

  it('never pushes a project the member opened off a full list', () => {
    let list: IProjectList = { projects: [] };
    for (let index = 0; index < MAX_STUDIO_PROJECTS; index += 1) {
      list = withFolder(list, at(`opened-${index}`), index + 1);
    }
    const found = withScanned(list, [at('late')]);
    expect(found.added).toBe(0);
    expect(found.list.projects).toHaveLength(MAX_STUDIO_PROJECTS);
    // The control: one place free, and the found folder takes it.
    const roomy = withScanned({ ...list, projects: list.projects.slice(1) }, [
      at('late'),
    ]);
    expect(roomy.added).toBe(1);
  });

  it('never puts back a project the member took off the list', () => {
    let list = withFolder({ projects: [] }, at('city'), 1);
    list = withFolder(list, at('sea'), 2);
    const sea = list.projects.find((project) => project.folder === at('sea'));
    list = without(list, sea?.id ?? '');
    expect(withScanned(list, [at('sea')]).added).toBe(0);
    // The control: a folder never taken off is added.
    expect(withScanned(list, [at('forest')]).added).toBe(1);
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
      found: [skyline],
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
      found: [at('shelf/one')],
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

describe('what is FluidWallpapers’', () => {
  const HOME = at('FluidEQ Studio');
  const THEIRS = { roots: [at('FluidWallpapers Studio')] };
  const inside = (root: string, name: string) => path.join(root, name);
  const project = (folder: string, openedAt: number, kind?: 'wallpaper') => ({
    id: `00000000-0000-4000-8000-${String(openedAt).padStart(12, '0')}`,
    folder,
    openedAt,
    ...(kind ? { kind } : {}),
  });
  const bloom = project(inside(HOME, 'Bloom'), 4);
  const glow = project(at('Glow'), 2);
  const savanna = project(inside(THEIRS.roots[0], 'Savanna'), 9, 'wallpaper');
  const cat = project(inside(THEIRS.roots[0], 'Cat'), 1);

  it('goes off the list, and nothing of FluidEQ’s does', () => {
    const list = {
      projects: [savanna, bloom, glow, cat],
      active: bloom.id,
      roots: [THEIRS.roots[0], at('shelf')],
      root: HOME,
    };
    expect(withoutWallpapers(list, THEIRS, HOME)).toEqual({
      projects: [bloom, glow],
      active: bloom.id,
      roots: [at('shelf')],
      root: HOME,
    });
  });

  it('hands the bench to the project worked on last when it was the open one', () => {
    const list = { projects: [savanna, glow, bloom], active: savanna.id };
    expect(withoutWallpapers(list, THEIRS, HOME).active).toBe(bloom.id);
    // Nobody's left to open: none is.
    expect(
      withoutWallpapers(
        { projects: [savanna], active: savanna.id },
        THEIRS,
        HOME,
      ),
    ).toEqual({ projects: [] });
  });

  it('is never what lives in FluidEQ’s own folder, whatever is said of it', () => {
    const list = {
      projects: [project(inside(HOME, 'Vortex'), 3, 'wallpaper')],
    };
    // The same list back, so nothing is written.
    expect(withoutWallpapers(list, THEIRS, HOME)).toBe(list);
  });
});
