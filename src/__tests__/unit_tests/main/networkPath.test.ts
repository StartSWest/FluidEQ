/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { findAgentProject } from '../../../main/studioAgent/agentProject';
import { needsNoCard } from '../../../main/studioChat/chatForeign';
import { insideFolder } from '../../../main/studioChat/projectPath';
import { readPictureFile } from '../../../main/studioChat/sheetFiles';
import { isLocalRendererPath } from '../../../main/rendererPaths';
import { leavesForNetwork, reachesNetwork } from '../../../main/networkPath';
import { readProjectAnimation } from '../../../main/memberScenes/projectAnimations';
import {
  readManifest,
  resolveInside,
} from '../../../main/memberScenes/projectFiles';

/**
 * A path on another computer is refused before the disk is asked anything.
 * No test here reaches one: every name ends in `.invalid`, and every call to
 * the disk is watched. The cases are FluidWallpapers' too.
 */

/** Only Windows has shares spelled this way. */
const describeOnWindows =
  process.platform === 'win32' ? describe : describe.skip;

const HOST = 'files.example.invalid';

let root: string;
let project: string;
/** Every path the disk was asked about while a test ran. */
let asked: string[];

/** What `fs` really is, kept before anything is watched. */
const real = {
  native: fs.realpathSync.native,
  lstat: fs.lstatSync,
  readlink: fs.readlinkSync,
  realpath: fs.promises.realpath,
  lstatSoon: fs.promises.lstat,
  readlinkSoon: fs.promises.readlink,
  statSoon: fs.promises.stat,
};

/** Links the disk is made to have: this PC may not let a test create one. */
let links: Map<string, string>;

const isNetwork = (target: string) => /^[\\/]{2}/.test(target);

/** The disk of a test: what it is asked is noted, and no share is opened. */
const watched = (target: unknown): string => {
  const name = String(target);
  asked.push(name);
  if (isNetwork(name)) {
    throw Object.assign(new Error('a share was asked for'), {
      code: 'ENOENT',
    });
  }
  return name;
};

/** Following a link the test made asks for where it leads. */
const followed = (target: string): string => {
  const found = [...links].find(
    ([link]) => target === link || target.startsWith(`${link}${path.sep}`),
  );
  return found
    ? watched(`${found[1]}${target.slice(found[0].length)}`)
    : target;
};

beforeEach(() => {
  root = real.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'studio-network-path-')),
  );
  project = path.join(root, 'Lake');
  fs.mkdirSync(path.join(project, 'art'), { recursive: true });
  fs.mkdirSync(path.join(project, 'animations'));
  fs.writeFileSync(path.join(project, 'scene.frag'), 'void main() {}');
  fs.writeFileSync(path.join(project, 'pack.json'), '{"id":"lake"}');
  asked = [];
  links = new Map();
  jest
    .spyOn(fs.realpathSync, 'native')
    .mockImplementation(((target: string) =>
      real.native(followed(watched(target)))) as typeof fs.realpathSync.native);
  jest
    .spyOn(fs.promises, 'realpath')
    .mockImplementation((async (target: string) =>
      real.realpath(followed(watched(target)))) as typeof fs.promises.realpath);
  jest.spyOn(fs, 'lstatSync').mockImplementation(((
    target: string,
    options?: fs.StatSyncOptions,
  ) => {
    const name = watched(target);
    if (links.has(name)) {
      return { isSymbolicLink: () => true, isFile: () => false };
    }
    return real.lstat(followed(name), options);
  }) as typeof fs.lstatSync);
  jest
    .spyOn(fs, 'readlinkSync')
    .mockImplementation(
      ((target: string) =>
        links.get(watched(target)) ??
        real.readlink(target)) as typeof fs.readlinkSync,
    );
  jest.spyOn(fs.promises, 'lstat').mockImplementation((async (
    target: string,
  ) => {
    const name = watched(target);
    return links.has(name)
      ? { isSymbolicLink: () => true, isFile: () => false }
      : real.lstatSoon(followed(name));
  }) as typeof fs.promises.lstat);
  jest
    .spyOn(fs.promises, 'readlink')
    .mockImplementation(
      (async (target: string) =>
        links.get(watched(target)) ??
        real.readlinkSoon(target)) as typeof fs.promises.readlink,
    );
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

const shares = () => asked.filter(isNetwork);

/** Every way Windows lets another computer be named. */
const ELSEWHERE = [
  `\\\\${HOST}\\art\\walk.png`,
  `//${HOST}/art/walk.png`,
  `/\\${HOST}/art/walk.png`,
  `\\/${HOST}\\art\\walk.png`,
  `\\\\${HOST}@SSL@443\\art\\walk.png`,
  `\\\\?\\UNC\\${HOST}\\art\\walk.png`,
  `//?/UNC/${HOST}/art/walk.png`,
  `\\\\.\\UNC\\${HOST}\\art\\walk.png`,
  '\\\\.\\pipe\\anything',
  `\\\\${HOST}\\art\\..\\art\\walk.png`,
];

describeOnWindows('a path on another computer', () => {
  it.each(ELSEWHERE)(
    '%s is refused, and nothing asks for it',
    async (named) => {
      expect(insideFolder(project, named)).toBeUndefined();
      expect(needsNoCard(project, 'Read', { file_path: named })).toBe(false);
      expect(needsNoCard(project, 'Grep', { pattern: 'x', path: named })).toBe(
        false,
      );
      expect(typeof readPictureFile(project, named)).toBe('string');
      expect(shares()).toEqual([]);
    },
  );

  it.each([
    `file://${HOST}/art/walk.png`,
    `FILE:\\\\${HOST}\\art\\walk.png`,
    `smb://${HOST}/art/walk.png`,
    `https://${HOST}/art/walk.png`,
  ])('%s, an address and no path, is refused', (named) => {
    expect(insideFolder(project, named)).toBeUndefined();
    expect(shares()).toEqual([]);
  });

  it('a link in the project that leads there is never followed', async () => {
    const link = path.join(project, 'art', 'walk.png');
    links.set(link, `\\\\${HOST}\\art\\walk.png`);
    const folder = path.join(project, 'sheets');
    links.set(folder, `\\\\?\\UNC\\${HOST}\\art`);

    expect(insideFolder(project, 'art/walk.png')).toBeUndefined();
    expect(insideFolder(project, 'sheets/walk.png')).toBeUndefined();
    expect(insideFolder(project, 'sheets/not/there/yet.png')).toBeUndefined();
    expect(insideFolder(project, link)).toBeUndefined();
    expect(shares()).toEqual([]);
  });

  it('nor one link that leads to another', () => {
    const near = path.join(project, 'near');
    const far = path.join(root, 'far');
    links.set(near, '..\\far');
    links.set(far, `\\\\${HOST}\\art`);
    expect(insideFolder(project, 'near/walk.png')).toBeUndefined();
    expect(shares()).toEqual([]);
  });

  it('nor links that go round for ever', () => {
    links.set(path.join(project, 'a'), 'b');
    links.set(path.join(project, 'b'), 'a');
    expect(insideFolder(project, 'a/walk.png')).toBeUndefined();
  });

  it("nor a file the project's own files name that is such a link", async () => {
    links.set(path.join(project, 'scene.frag'), `\\\\${HOST}\\art\\a.frag`);
    links.set(path.join(project, 'pack.json'), `\\\\${HOST}\\art\\pack.json`);
    links.set(path.join(project, 'animations'), `\\\\${HOST}\\art`);
    await expect(
      resolveInside(project, 'scene.frag', 'source'),
    ).rejects.toThrow();
    await expect(readManifest(project)).rejects.toThrow();
    expect(await readProjectAnimation(project, 'walk')).toBeUndefined();
    expect(shares()).toEqual([]);
  });

  it('names no project to a tool that takes a folder', () => {
    const list = {
      active: 'lake',
      projects: [{ id: 'lake', folder: project, openedAt: 1 }],
    };
    const find = (folder: string) => findAgentProject(list, folder, () => true);
    ELSEWHERE.forEach((named) =>
      expect(find(named)).toEqual({ ok: false, reason: 'not-a-project' }),
    );
    expect(shares()).toEqual([]);
    expect(find(project)).toMatchObject({ ok: true, id: 'lake' });
    expect(find(`${project.toUpperCase()}\\`)).toMatchObject({ ok: true });
  });
});

describeOnWindows('a path the window names', () => {
  it.each(ELSEWHERE)('%s is refused', (named) => {
    expect(isLocalRendererPath(named)).toBe(false);
  });

  it('may be a drive of this computer, spelled at length', () => {
    expect(isLocalRendererPath('\\\\?\\C:\\Music\\a.mp3')).toBe(true);
    expect(isLocalRendererPath('C:\\Music\\a.mp3')).toBe(true);
  });
});

describe('a path in the project', () => {
  it('is what it was, whether the file is there or not', async () => {
    const at = (...parts: string[]) => path.join(project, ...parts);
    expect(insideFolder(project, 'scene.frag')).toBe(at('scene.frag'));
    expect(insideFolder(project, at('scene.frag'))).toBe(at('scene.frag'));
    expect(insideFolder(project, 'art/new.png')).toBe(at('art', 'new.png'));
    expect(insideFolder(project, 'new/deep/new.png')).toBe(
      at('new', 'deep', 'new.png'),
    );
    expect(insideFolder(project, '.')).toBe(project);
    expect(insideFolder(project, '../Elsewhere/x')).toBeUndefined();
    expect(insideFolder(project, path.join(root, 'x'))).toBeUndefined();
    expect(await resolveInside(project, 'scene.frag', 'source')).toBe(
      at('scene.frag'),
    );
    expect(await readManifest(project)).toEqual({ id: 'lake' });
  });

  it('may go through a link that stays on this computer', () => {
    fs.symlinkSync(
      path.join(project, 'art'),
      path.join(project, 'pictures'),
      'junction',
    );
    expect(insideFolder(project, 'pictures/walk.png')).toBe(
      path.join(project, 'art', 'walk.png'),
    );
    const outside = path.join(root, 'Outside');
    fs.mkdirSync(outside);
    fs.symlinkSync(outside, path.join(project, 'out'), 'junction');
    expect(insideFolder(project, 'out/walk.png')).toBeUndefined();
  });
});

describeOnWindows('a project kept on a network drive', () => {
  const share = `\\\\${HOST}\\work\\Lake`;

  it('reaches its own files, by whichever name', () => {
    const own = [share];
    expect(reachesNetwork(`${share}\\scene.frag`, own)).toBe(false);
    expect(reachesNetwork(`${share.toUpperCase()}\\art\\a.png`, own)).toBe(
      false,
    );
    expect(reachesNetwork(share, own)).toBe(false);
  });

  it('and nothing beside it, nor on another computer', () => {
    const own = [share];
    expect(reachesNetwork(`${share}2\\scene.frag`, own)).toBe(true);
    expect(reachesNetwork(`\\\\${HOST}\\work\\Other\\a.png`, own)).toBe(true);
    expect(reachesNetwork('\\\\other.invalid\\work\\Lake\\a', own)).toBe(true);
  });

  it.each([
    ['by the share’s name', share],
    ['by a drive that is one', 'Z:\\Lake'],
  ])('its own files are read, %s', async (_name, folder) => {
    // Stands on this PC's disk for the test; asked where it is, the disk
    // answers with the share's name, as Windows does for a mapped drive.
    const toDisk = (target: string) =>
      [share, folder].reduce(
        (name, from) =>
          name.toLowerCase().startsWith(from.toLowerCase())
            ? `${project}${name.slice(from.length)}`
            : name,
        target,
      );
    const away = path.join(folder, 'away.frag');
    const near = path.join(folder, 'near.frag');
    const leads = new Map([
      [away, `\\\\other.invalid\\art\\a.frag`],
      // A link in it, by the share's own name.
      [near, `${share}\\scene.frag`],
    ]);
    const read: string[] = [];
    jest.mocked(fs.promises.realpath).mockImplementation((async (
      target: string,
    ) => {
      read.push(target);
      const found = await real.realpath(toDisk(target));
      return `${share}${found.slice(project.length)}`;
    }) as typeof fs.promises.realpath);
    jest
      .mocked(fs.promises.lstat)
      .mockImplementation((async (target: string) =>
        leads.has(target)
          ? { isSymbolicLink: () => true }
          : real.lstatSoon(toDisk(target))) as typeof fs.promises.lstat);
    jest
      .mocked(fs.promises.readlink)
      .mockImplementation((async (target: string) =>
        leads.get(target)) as typeof fs.promises.readlink);

    jest
      .spyOn(fs.promises, 'stat')
      .mockImplementation((async (target: string) =>
        real.statSoon(toDisk(target))) as typeof fs.promises.stat);

    expect(await resolveInside(folder, 'scene.frag', 'source')).toBe(
      `${share}\\scene.frag`,
    );
    expect(await leavesForNetwork(folder, 'near.frag')).toBe(false);
    expect(await leavesForNetwork(folder, 'pack.json')).toBe(false);
    read.length = 0;
    await expect(
      resolveInside(folder, 'away.frag', 'source'),
    ).rejects.toThrow();
    // Only the project itself was looked up, never where the link leads.
    expect(read.filter((name) => name !== folder)).toEqual([]);
  });

  it('is judged whole: the folder on a share, or a drive that is one', () => {
    // The share stands on this PC's disk for the test: `Z:\` in life.
    const disk = path.join(root, 'nas');
    fs.mkdirSync(path.join(disk, 'art'), { recursive: true });
    fs.writeFileSync(path.join(disk, 'scene.frag'), 'x');
    const drive = path.join(root, 'drive');
    const toDisk = (target: string) =>
      [share, drive].reduce(
        (name, from) =>
          name.toLowerCase().startsWith(from.toLowerCase())
            ? `${disk}${name.slice(from.length)}`
            : name,
        target,
      );
    jest.mocked(fs.realpathSync.native).mockImplementation(((
      target: string,
    ) => {
      const found = real.native(toDisk(target));
      return found.startsWith(disk)
        ? `${share}${found.slice(disk.length)}`
        : found;
    }) as typeof fs.realpathSync.native);
    jest
      .mocked(fs.lstatSync)
      .mockImplementation(((target: string) =>
        real.lstat(toDisk(target))) as typeof fs.lstatSync);

    [share, drive].forEach((folder) => {
      expect(insideFolder(folder, 'scene.frag')).toBe(`${share}\\scene.frag`);
      expect(insideFolder(folder, `${folder}\\art\\new.png`)).toBe(
        `${share}\\art\\new.png`,
      );
      // A drive's folder by the share's own name is the same folder.
      expect(insideFolder(folder, `${share}\\scene.frag`)).toBe(
        `${share}\\scene.frag`,
      );
      expect(insideFolder(folder, '\\\\other.invalid\\a\\b')).toBeUndefined();
      expect(insideFolder(folder, '..\\Other\\a')).toBeUndefined();
    });
  });
});
