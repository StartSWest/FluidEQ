/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The looks that come with the app (Ivan, 2026-12-17: a default theme worn
 * on a new install and after an update, signed in or not), and only those
 * (the same day: nobody gets a paid theme free). The folder is on the
 * member's disk, so a Store pack copied into it must never be worn: only a
 * file pinned by name, pack id and the hash of its exact bytes is read.
 * Each refusal sits beside the pinned file that is worn.
 */

import { createHash } from 'crypto';
import path from 'path';
import {
  BUNDLED_LOOKS,
  bundledLookFolders,
  readBundledLooks,
  type IBundledLookPin,
  type TReadBytes,
} from 'main/plus/bundledLooks';
import { themeFile } from '../../utils/lookPackKit';

const theme = (id: string) =>
  themeFile({ tint: '#8ab8f0' }).replace('"test-skin"', JSON.stringify(id));

const sha = (text: string) =>
  createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');

const INSTALLED = path.join('res', 'assets', 'looks');
const CHECKOUT = path.join('repo', 'assets', 'looks');

const FREE = theme('blued-steel');
const PINS: IBundledLookPin[] = [
  { file: 'blued-steel.look-pack.json', id: 'blued-steel', sha256: sha(FREE) },
];

/** Folders of files, as the disk would hold them. */
const disk =
  (folders: Record<string, Record<string, string>>): TReadBytes =>
  async (file) => {
    const text = folders[path.dirname(file)]?.[path.basename(file)];
    if (text === undefined) {
      throw new Error(`ENOENT ${file}`);
    }
    return Buffer.from(text, 'utf8');
  };

const ids = async (
  folders: Record<string, Record<string, string>>,
  warn = jest.fn(),
) =>
  (
    await readBundledLooks([INSTALLED, CHECKOUT], { warn }, disk(folders), PINS)
  ).map(({ id }) => id);

describe('the looks that come with the app', () => {
  it('wears the pinned look, read as the Store reads one (the control)', async () => {
    const warn = jest.fn();
    const packs = await readBundledLooks(
      [INSTALLED, CHECKOUT],
      { warn },
      disk({ [INSTALLED]: { 'blued-steel.look-pack.json': FREE } }),
      PINS,
    );
    expect(packs.map(({ id, kind }) => [id, kind])).toEqual([
      ['blued-steel', 'theme'],
    ]);
    expect(packs[0].theme?.tint).toBe('#8ab8f0');
    expect(warn).not.toHaveBeenCalled();
  });

  it('never wears a paid pack copied in under a name of its own', async () => {
    await expect(
      ids({
        [INSTALLED]: {
          'blued-steel.look-pack.json': FREE,
          'chronograph.look-pack.json': theme('chronograph'),
        },
      }),
    ).resolves.toEqual(['blued-steel']);
  });

  it('never wears a paid pack copied in under the pinned name', async () => {
    const warn = jest.fn();
    await expect(
      ids(
        { [INSTALLED]: { 'blued-steel.look-pack.json': theme('chronograph') } },
        warn,
      ),
    ).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('never wears the pinned name with other bytes, even its own id', async () => {
    const edited = theme('blued-steel').replace('#8ab8f0', '#ff0000');
    await expect(
      ids({ [INSTALLED]: { 'blued-steel.look-pack.json': edited } }),
    ).resolves.toEqual([]);
  });

  it('refuses the pinned bytes when the pin names another pack', async () => {
    const warn = jest.fn();
    const packs = await readBundledLooks(
      [INSTALLED],
      { warn },
      disk({ [INSTALLED]: { 'blued-steel.look-pack.json': FREE } }),
      [{ ...PINS[0], id: 'other' }],
    );
    expect(packs).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('falls back to the checkout’s folder in development', async () => {
    await expect(
      ids({ [CHECKOUT]: { 'blued-steel.look-pack.json': FREE } }),
    ).resolves.toEqual(['blued-steel']);
  });

  it('has none in a build without the file', async () => {
    await expect(ids({})).resolves.toEqual([]);
  });

  it('pins every look it brings by a full hash and an id', () => {
    expect(BUNDLED_LOOKS.length).toBeGreaterThan(0);
    BUNDLED_LOOKS.forEach((pin) => {
      expect(pin.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(pin.file).toBe(`${pin.id}.look-pack.json`);
    });
  });

  it('looks in the installed app before the checkout', () => {
    const [first, second] = bundledLookFolders('C:/FluidEQ/resources');
    expect(first).toBe(path.join('C:/FluidEQ/resources', 'assets', 'looks'));
    expect(second.endsWith(path.join('assets', 'looks'))).toBe(true);
    expect(bundledLookFolders(undefined)).toHaveLength(1);
  });
});
