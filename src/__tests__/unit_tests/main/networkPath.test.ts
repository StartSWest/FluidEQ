/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 *
 * A path on another machine is judged by its text. What must hold is that the
 * disk is never asked, so every case watches the calls and not only the
 * answer.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { leavesForNetwork } from '../../../main/networkPath';
import { isLocalRendererPath } from '../../../main/rendererPaths';
import { findAgentProject } from '../../../main/studioAgent/agentProject';
import { needsNoCard } from '../../../main/studioChat/chatForeign';
import { insideFolder } from '../../../main/studioChat/projectPath';
import { readPictureFile } from '../../../main/studioChat/sheetFiles';

// 192.0.2.0/24 is kept for documentation: nobody answers there.
const SHARES = [
  ['a share', '\\\\192.0.2.1\\art\\walk.png'],
  ['forward slashes', '//192.0.2.1/art/walk.png'],
  ['mixed slashes', '\\/192.0.2.1/art\\walk.png'],
  ['the long spelling', '\\\\?\\UNC\\192.0.2.1\\art\\walk.png'],
  ['the long spelling, slashes turned', '//?/unc/192.0.2.1/art/walk.png'],
  ['the device spelling', '\\\\.\\UNC\\192.0.2.1\\art\\walk.png'],
  ['the global root', '\\\\?\\GLOBALROOT\\Device\\Mup\\192.0.2.1\\art\\a.png'],
  ['a web share', '\\\\192.0.2.1@SSL\\DavWWWRoot\\walk.png'],
] as const;

/** Only Windows has shares spelled this way. */
const describeOnWindows =
  process.platform === 'win32' ? describe : describe.skip;

let folder: string;
let asked: string[];

beforeEach(() => {
  folder = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'network-path-')),
  );
  fs.mkdirSync(path.join(folder, 'art'));
  fs.writeFileSync(path.join(folder, 'art', 'walk.png'), 'not a picture');
  asked = [];
  const { native } = fs.realpathSync;
  jest
    .spyOn(fs.realpathSync, 'native')
    .mockImplementation((target: fs.PathLike) => {
      asked.push(String(target));
      if (/192\.0\.2\.1/.test(String(target))) {
        // Never let the test itself make the call it is about.
        throw new Error('the disk was asked about the share');
      }
      return native(target as string);
    });
});

afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(folder, { recursive: true, force: true });
});

const askedOutside = () => asked.filter((one) => one.includes('192.0.2.1'));

describeOnWindows('a share', () => {
  it.each(SHARES)('is never asked about: %s', (_name, share) => {
    expect(insideFolder(folder, share)).toBeUndefined();
    expect(needsNoCard(folder, 'Read', { file_path: share })).toBe(false);
    expect(needsNoCard(folder, 'Grep', { path: share })).toBe(false);
    expect(readPictureFile(folder, share)).toContain('is not inside');
    const project = { id: 'a', folder, openedAt: 1 };
    expect(
      findAgentProject({ projects: [project], active: 'a' }, share, () => true),
    ).toEqual({ ok: false, reason: 'not-a-project' });
    expect(isLocalRendererPath(share)).toBe(false);
    expect(askedOutside()).toEqual([]);
  });

  it('a project the member keeps on their own share reaches itself', () => {
    const home = '\\\\nas\\studio\\Lake';
    expect(leavesForNetwork(home, 'art/walk.png')).toBe(false);
    expect(leavesForNetwork(home, '\\\\NAS\\Studio\\Lake\\art\\a.png')).toBe(
      false,
    );
    expect(leavesForNetwork(home, '\\\\192.0.2.1\\studio\\a.png')).toBe(true);
    // A drive of this computer, spelled at length, is not a share.
    expect(leavesForNetwork('C:\\Lake', '\\\\?\\C:\\Lake\\a.png')).toBe(false);
  });
});

it('still reaches the project itself, by name or whole path', () => {
  const real = path.join(folder, 'art', 'walk.png');
  expect(insideFolder(folder, 'art/walk.png')).toBe(real);
  expect(insideFolder(folder, real)).toBe(real);
  expect(insideFolder(folder, '../elsewhere.png')).toBeUndefined();
  expect(asked).not.toEqual([]);
  const project = { id: 'a', folder, openedAt: 1 };
  expect(
    findAgentProject({ projects: [project], active: 'b' }, folder, () => true),
  ).toEqual({ ok: true, id: 'a', folder });
});
