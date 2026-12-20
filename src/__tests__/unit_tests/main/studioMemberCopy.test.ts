/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A member's published scene in the Studio as a copy to look inside: locked
 * like one of FluidEQ's own, careful whatever its stored mark says, never
 * trusted, and still all of that after the list is saved and read. Only the
 * admin add-on ever opened one, and it left FluidEQ in 2.6; a copy already
 * on a computer is still read this way.
 */

import { randomUUID } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { studioStateOf } from '../../../main/ipc/studioProjectTypes';
import {
  originOf,
  withTrusted,
} from '../../../main/memberScenes/projectOrigin';
import {
  isLookInside,
  readMemberCopyMark,
  readProjectList,
  withFolder,
  writeProjectList,
  type IMemberCopyMark,
  type IProjectList,
} from '../../../main/memberScenes/studioProjects';

const KAI = '5e1f0c2a-7b3d-4c8e-9f10-2a3b4c5d6e7f';
const mark = (over: Partial<IMemberCopyMark> = {}): IMemberCopyMark => ({
  authorId: KAI,
  sceneId: 'glass-garden',
  version: 6,
  maker: 'kai',
  ...over,
});

/** A list with a member copy's folder in it, marked and open, as the admin left one. */
const withMemberCopy = (
  list: IProjectList,
  folder: string,
  now: number,
  member: IMemberCopyMark,
): IProjectList => {
  const id = randomUUID();
  return {
    projects: [
      ...list.projects,
      { id, folder, openedAt: now, member, origin: 'opened' },
    ],
    active: id,
  };
};

let root: string;
const file = () => path.join(root, 'member-scenes', 'studio.json');
const folderAt = (name: string) => path.join(root, name);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-member-copy-'));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const writeRaw = (projects: unknown[]) => {
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify({ projects }));
};

describe('a member copy on the Studio’s list', () => {
  it('is opened marked, careful and locked, beside the member’s own', () => {
    const mine = withFolder({ projects: [] }, folderAt('mine'), 1);
    const list = withMemberCopy(
      mine,
      folderAt('Glass Garden (kai v6)'),
      2,
      mark(),
    );
    const copy = list.projects.find((project) => project.member);
    expect(copy?.member).toEqual(mark());
    expect(list.active).toBe(copy?.id);
    expect(copy && originOf(copy)).toBe('outside');
    expect(copy && isLookInside(copy)).toBe(true);
    // The control: the member's own project is neither.
    const own = list.projects.find((project) => !project.member);
    expect(own && originOf(own)).toBe('own');
    expect(own && isLookInside(own)).toBe(false);
  });

  it('keeps its mark and its care through saving and reading again', () => {
    const list = withMemberCopy({ projects: [] }, folderAt('copy'), 1, mark());
    writeProjectList(file(), list);
    const [read] = readProjectList(file()).projects;
    expect(read?.member).toEqual(mark());
    expect(read?.origin).toBe('opened');
  });

  it('is careful even when its stored origin was lost', () => {
    writeRaw([
      {
        id: '00000000-0000-4000-8000-000000000002',
        folder: folderAt('copy'),
        openedAt: 1,
        member: mark(),
      },
    ]);
    const [read] = readProjectList(file()).projects;
    expect(read?.origin).toBe('opened');
    expect(read && originOf(read)).toBe('outside');
    // And the rule itself, apart from the reading: a mark is enough.
    expect(
      originOf({
        id: '00000000-0000-4000-8000-000000000005',
        folder: folderAt('bare'),
        openedAt: 1,
        member: mark(),
      }),
    ).toBe('outside');
  });

  it('keeps a mark it cannot read as a mark, never as an ordinary project', () => {
    writeRaw([
      {
        id: '00000000-0000-4000-8000-000000000003',
        folder: folderAt('odd'),
        openedAt: 1,
        member: { authorId: 'nobody', sceneId: 42 },
      },
      // The control: no mark at all reads as the member's own.
      {
        id: '00000000-0000-4000-8000-000000000004',
        folder: folderAt('plain'),
        openedAt: 2,
      },
    ]);
    const { projects } = readProjectList(file());
    const odd = projects.find((project) => project.folder === folderAt('odd'));
    const plain = projects.find(
      (project) => project.folder === folderAt('plain'),
    );
    expect(odd?.member).toBeDefined();
    expect(odd && isLookInside(odd)).toBe(true);
    expect(odd && originOf(odd)).toBe('outside');
    expect(plain?.member).toBeUndefined();
    expect(plain && isLookInside(plain)).toBe(false);
  });

  it('reads a mark only when every part of it is one', () => {
    expect(readMemberCopyMark(mark())).toEqual(mark());
    expect(readMemberCopyMark(mark({ version: 0 }))).toBeUndefined();
    expect(readMemberCopyMark(mark({ version: 1.5 }))).toBeUndefined();
    expect(readMemberCopyMark(mark({ sceneId: '../x' }))).toBeUndefined();
    expect(readMemberCopyMark(mark({ authorId: 'kai' }))).toBeUndefined();
    expect(readMemberCopyMark(mark({ maker: 'k'.repeat(81) }))).toBeUndefined();
  });

  it('can never be trusted, where a folder from outside can', () => {
    let list: IProjectList = withMemberCopy(
      { projects: [] },
      folderAt('copy'),
      1,
      mark(),
    );
    list = withFolder(list, folderAt('opened'), 2);
    list = {
      ...list,
      projects: list.projects.map((project) =>
        project.folder === folderAt('opened')
          ? { ...project, origin: 'opened' as const }
          : project,
      ),
    };
    const ids = Object.fromEntries(
      list.projects.map((project) => [
        path.basename(project.folder),
        project.id,
      ]),
    );
    const trusted = withTrusted(withTrusted(list, ids.copy), ids.opened);
    const after = Object.fromEntries(
      trusted.projects.map((project) => [
        path.basename(project.folder),
        originOf(project),
      ]),
    );
    expect(after).toEqual({ copy: 'outside', opened: 'own' });
    // Its stored care is left exactly as it was, not only overruled.
    expect(
      trusted.projects.find((project) => project.id === ids.copy)?.origin,
    ).toBe('opened');
  });

  it('tells the page whose scene it is, and that its chat asks', () => {
    const list = withMemberCopy({ projects: [] }, folderAt('copy'), 1, mark());
    const state = studioStateOf(list, {
      mayAddProject: true,
      projectsRoot: root,
      names: new Map(),
      usable: () => true,
      publishedOf: () => ({ version: 6, unchanged: true }) as never,
    });
    expect(state.projects[0]).toMatchObject({
      member: { maker: 'kai', version: 6 },
      outside: true,
    });
    // A copy carries nothing published from its folder: it was never the
    // admin's to publish.
    expect(state.projects[0]?.published).toBeUndefined();
    expect(state.projects[0]?.official).toBeUndefined();
  });
});
