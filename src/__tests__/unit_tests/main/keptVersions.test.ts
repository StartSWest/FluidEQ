/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A scene plays its latest version only (Ivan, 2026-11-28), so the older
 * copies FluidEQ 2.4 and 2.5 kept beside each scene file are taken away
 * (`keptVersions.ts`) — and only those: the scene file itself, anything that
 * is not one of those folders, and whatever a link inside one points at all
 * stay where they are.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  forgetKeptVersions,
  forgetKeptVersionsIn,
} from '../../../main/keptVersions';

let root: string;

/** A scene file and the older copies an earlier FluidEQ kept beside it. */
const sceneWithKept = (name: string, versions: number[]) => {
  const scene = path.join(root, name);
  fs.writeFileSync(scene, 'current');
  fs.mkdirSync(`${scene}.versions`);
  versions.forEach((version) =>
    fs.writeFileSync(path.join(`${scene}.versions`, String(version)), 'old'),
  );
  // 2.5 marked a version the member saved from the server.
  fs.writeFileSync(path.join(`${scene}.versions`, '1.saved'), '');
  return scene;
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-versions-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('forgetKeptVersions', () => {
  it("takes the older copies beside one scene and leaves the scene and its neighbours'", () => {
    const alpine = sceneWithKept('alpine.pack.enc', [1, 2, 3]);
    const neon = sceneWithKept('neon.pack.enc', [4]);
    forgetKeptVersions(alpine);
    expect(fs.existsSync(`${alpine}.versions`)).toBe(false);
    expect(fs.readFileSync(alpine, 'utf8')).toBe('current');
    // The control: the scene beside it keeps its folder until asked.
    expect(fs.readdirSync(`${neon}.versions`).sort()).toEqual(['1.saved', '4']);
  });

  it('does nothing for a scene that kept none', () => {
    const scene = path.join(root, 'plain.pack.enc');
    fs.writeFileSync(scene, 'current');
    expect(() => forgetKeptVersions(scene)).not.toThrow();
    expect(fs.readdirSync(root)).toEqual(['plain.pack.enc']);
  });
});

describe('forgetKeptVersionsIn', () => {
  it('takes every older-copy folder in a directory, and nothing else there', () => {
    sceneWithKept('alpine.pack.enc', [1, 2]);
    sceneWithKept('neon.pack.enc', [3]);
    fs.mkdirSync(path.join(root, 'notes'));
    fs.writeFileSync(path.join(root, 'notes', 'keep.txt'), 'mine');
    // A file that only ends like one is not a folder of copies.
    fs.writeFileSync(path.join(root, 'odd.versions'), 'a file');
    forgetKeptVersionsIn(root);
    expect(fs.readdirSync(root).sort()).toEqual([
      'alpine.pack.enc',
      'neon.pack.enc',
      'notes',
      'odd.versions',
    ]);
    expect(fs.readFileSync(path.join(root, 'notes', 'keep.txt'), 'utf8')).toBe(
      'mine',
    );
  });

  it('never reaches through a link: what it points at stays whole', () => {
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-outside-'));
    try {
      fs.writeFileSync(path.join(outside, 'precious.txt'), 'theirs');
      const scene = sceneWithKept('alpine.pack.enc', [1]);
      // A junction needs no privilege on Windows; elsewhere it is a symlink.
      fs.symlinkSync(
        outside,
        path.join(`${scene}.versions`, 'link'),
        'junction',
      );
      fs.symlinkSync(outside, path.join(root, 'linked.versions'), 'junction');
      forgetKeptVersionsIn(root);
      expect(fs.readFileSync(path.join(outside, 'precious.txt'), 'utf8')).toBe(
        'theirs',
      );
      // The copies themselves went; the folder holding the link stays.
      expect(fs.readdirSync(`${scene}.versions`)).toEqual(['link']);
      // The control: a folder of copies alone is taken whole.
      const neon = sceneWithKept('neon.pack.enc', [2]);
      forgetKeptVersionsIn(root);
      expect(fs.existsSync(`${neon}.versions`)).toBe(false);
    } finally {
      // The links first, by unlinking them, so the cleanup never follows one.
      [
        path.join(root, 'linked.versions'),
        path.join(root, 'alpine.pack.enc.versions', 'link'),
      ]
        .filter((link) => fs.existsSync(link))
        .forEach((link) => fs.unlinkSync(link));
      fs.rmSync(outside, { recursive: true, force: true });
    }
  });

  it('does nothing for a directory that is not there', () => {
    expect(() =>
      forgetKeptVersionsIn(path.join(root, 'missing')),
    ).not.toThrow();
  });
});
