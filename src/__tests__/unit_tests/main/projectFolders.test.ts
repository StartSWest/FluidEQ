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
import { readProject } from '../../../main/memberScenes/project';
import {
  createProjectFolder,
  findProjectFolders,
  findScenesInside,
  folderNameFor,
  sceneIdFor,
} from '../../../main/memberScenes/projectFolders';

let base: string;
let root: string;

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-projects-'));
  // Not made yet: the first project makes the projects folder too.
  root = path.join(base, 'FluidEQ Studio');
});

afterEach(() => {
  fs.rmSync(base, { recursive: true, force: true });
});

describe('a new project’s folder name', () => {
  // The control: an ordinary name is kept as it was typed.
  it('keeps an ordinary name, accents and all', () => {
    expect(folderNameFor('Auroras boreales')).toBe('Auroras boreales');
    expect(folderNameFor('  Café   Nocturno ')).toBe('Café Nocturno');
    expect(folderNameFor('北极光')).toBe('北极光');
  });

  it('can never climb out of the projects folder or name two of them', () => {
    expect(folderNameFor('../../Windows')).toBe('Windows');
    expect(folderNameFor('a/b\\c')).toBe('a b c');
    expect(folderNameFor('..')).toBeUndefined();
    expect(folderNameFor('.')).toBeUndefined();
    expect(folderNameFor('C:\\Users')).toBe('C Users');
  });

  it('refuses what Windows will not make, and drops what it would drop', () => {
    expect(folderNameFor('con')).toBeUndefined();
    expect(folderNameFor('LPT1.txt')).toBeUndefined();
    expect(folderNameFor('Neon city...')).toBe('Neon city');
    expect(folderNameFor('What? <A> "scene" |*|')).toBe('What A scene');
    expect(folderNameFor('\u0000\u001f')).toBeUndefined();
    expect(folderNameFor('   ')).toBeUndefined();
  });

  it('is never longer than a scene name', () => {
    expect(folderNameFor('x'.repeat(90))).toHaveLength(40);
  });
});

describe('a new project’s pack id', () => {
  it('is the name in the letters a pack id allows', () => {
    expect(sceneIdFor('Auroras Boreales')).toBe('auroras-boreales');
    expect(sceneIdFor('Café — Nocturno!')).toBe('cafe-nocturno');
  });

  it('is its own for every name an id cannot say whole', () => {
    const names = [
      '北极光',
      '夜景',
      '42',
      '1 Lake',
      '2 Lake',
      'Night 夜',
      'Night 朝',
    ];
    const ids = names.map(sceneIdFor);
    expect(new Set(ids).size).toBe(names.length);
    ids.forEach((id) => expect(id).toMatch(/^[a-z][a-z0-9-]{1,47}$/));
    expect(sceneIdFor('3D Road Trip')).toMatch(/^d-road-trip-[0-9a-f]{8}$/);
  });

  it('is never longer than a pack id may be', () => {
    expect(sceneIdFor('scene '.repeat(20)).length).toBeLessThanOrEqual(48);
    expect(sceneIdFor('scene夜 '.repeat(20)).length).toBeLessThanOrEqual(48);
  });
});

describe('making a new project', () => {
  it('makes the projects folder, the project in it, and a scene named for it', async () => {
    const made = await createProjectFolder(root, 'Northern Lights');
    expect(made).toEqual({
      ok: true,
      folder: path.join(root, 'Northern Lights'),
    });
    const build = await readProject(path.join(root, 'Northern Lights'));
    expect(build.ok && build.pack.names.en).toBe('Northern Lights');
    expect(build.ok && build.pack.id).toBe('northern-lights');
  });

  it('makes a blank one: the scene and its manifest, and nothing to take out', async () => {
    const made = await createProjectFolder(root, 'From Nothing', 'blank');
    expect(made.ok).toBe(true);
    const folder = path.join(root, 'From Nothing');
    expect(fs.readdirSync(folder).sort()).toEqual(['pack.json', 'scene.frag']);
    const build = await readProject(folder);
    expect(build.ok && build.pack.names.en).toBe('From Nothing');
    // The time of day alone, which the Studio asks of every scene.
    expect(build.ok && build.pack.params.map(({ id }) => id)).toEqual([
      'daylight',
    ]);
    expect(build.ok && build.pack.artwork).toBeUndefined();
    expect(build.ok && build.pack.ambient).toBeUndefined();
    // Control: the template, beside it, has all of that to take out.
    await createProjectFolder(root, 'Template');
    const template = await readProject(path.join(root, 'Template'));
    expect(template.ok && template.pack.params.length).toBeGreaterThan(1);
    expect(template.ok && template.pack.artwork).toBeDefined();
  });

  it('never touches a folder that is already there', async () => {
    fs.mkdirSync(path.join(root, 'Mine'), { recursive: true });
    fs.writeFileSync(path.join(root, 'Mine', 'notes.txt'), 'keep me');
    expect(await createProjectFolder(root, 'Mine')).toEqual({
      ok: false,
      reason: 'exists',
    });
    expect(fs.readdirSync(path.join(root, 'Mine'))).toEqual(['notes.txt']);
  });

  it('refuses a name with nothing usable in it, and makes nothing', async () => {
    expect(await createProjectFolder(root, '..')).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(fs.existsSync(root)).toBe(false);
  });
});

describe('the scenes inside a folder', () => {
  const scene = async (name: string) => {
    const folder = path.join(root, name);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'pack.json'), '{}');
    return folder;
  };

  it('lists every folder directly inside that holds a scene, in name order', async () => {
    const ten = await scene('Scene 10');
    const two = await scene('Scene 2');
    fs.mkdirSync(path.join(root, 'notes'));
    fs.mkdirSync(path.join(root, '.hidden'));
    fs.writeFileSync(path.join(root, '.hidden', 'pack.json'), '{}');
    expect(await findScenesInside(root)).toEqual([two, ten]);
    // Opened as a whole, the same folder stands for those scenes.
    expect(await findProjectFolders(root)).toEqual([two, ten]);
  });

  it('finds none in a folder without scenes or one that is not there', async () => {
    fs.mkdirSync(path.join(root, 'notes'), { recursive: true });
    expect(await findScenesInside(root)).toEqual([]);
    expect(await findScenesInside(path.join(base, 'missing'))).toEqual([]);
    // Opened, an empty folder is still one project, where a chat saves.
    expect(await findProjectFolders(root)).toEqual([root]);
  });
});
