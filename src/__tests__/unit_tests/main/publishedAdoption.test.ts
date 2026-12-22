/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A scene published before this computer kept records is marked all the
 * same (Ivan, 2026-11-08: "it needs to show always if the current version on
 * the studio matches the lib one"): a project whose version and scene are a
 * held copy's is recorded as published; one edited since, or at another
 * version, is not - each beside the same folder that does match.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  LEGACY_FALLBACK_STYLE,
  type IScenePack,
} from '../../../common/scenePacks';
import { isHeldPublication } from '../../../main/memberScenes/heldPublications';
import {
  createPublishedAdoption,
  sceneSha256,
} from '../../../main/memberScenes/publishedAdoption';
import { previewPackSha256 } from '../../../main/plus/scenePreviewApi';
import { createPublishedRecords } from '../../../main/memberScenes/publishedRecords';

const pack = (
  version: number,
  source = 'vec4 sceneColour(vec2 uv) { return vec4(1.0); }',
): IScenePack => ({
  schema: 1,
  id: 'lake',
  version,
  contract: 1,
  names: { en: 'Lake' },
  fallbackStyle: 'skyline',
  swatch: ['#050a1a', '#00e5cf'],
  source,
  params: [],
});

let root: string;
let folder: string;
let userData: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'published-adoption-'));
  folder = path.join(root, 'Lake');
  userData = path.join(root, 'user');
  fs.mkdirSync(folder);
  fs.mkdirSync(userData);
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/** The folder's `pack.json`, naming `version`. */
const project = (version: number) => {
  fs.writeFileSync(
    path.join(folder, 'pack.json'),
    JSON.stringify({ id: 'lake', version }),
  );
};

const setUp = (held: IScenePack | undefined, onDisk: IScenePack) => {
  const records = createPublishedRecords(userData);
  const readPack = jest.fn(async () => onDisk);
  const adoption = createPublishedAdoption({
    records,
    heldOf: (_id, version) =>
      held && held.version === version ? [{ pack: held, signed: false }] : [],
    differsFile: path.join(userData, 'checked.json'),
    readPack,
  });
  return { records, readPack, adoption };
};

it('reads an edited scene once across launches, and again once it changes', async () => {
  project(5);
  const edited = pack(5, 'vec4 sceneColour(vec2 uv) { return vec4(0.5); }');
  const first = setUp(pack(5), edited);
  expect(await first.adoption.adopt([folder])).toBe(false);
  expect(first.readPack).toHaveBeenCalledTimes(1);
  // The next FluidEQ remembers it was compared.
  const next = setUp(pack(5), pack(5));
  expect(await next.adoption.adopt([folder])).toBe(false);
  expect(next.readPack).not.toHaveBeenCalled();
  // Put back as published (here: saved again), it is compared and recorded.
  const later = new Date(Date.now() + 2000);
  fs.utimesSync(path.join(folder, 'pack.json'), later, later);
  expect(await next.adoption.adopt([folder])).toBe(true);
});

it('records a project holding the published version, as published', async () => {
  project(5);
  const { records, adoption } = setUp(pack(5), pack(5));
  expect(await records.stateOf(folder)).toBeUndefined();
  expect(await adoption.adopt([folder])).toBe(true);
  expect(await records.stateOf(folder)).toEqual({
    sceneId: 'lake',
    version: 5,
    unchanged: true,
  });
});

it('compares scenes as signing does: a comment is not a change', async () => {
  project(5);
  const { records, adoption } = setUp(
    pack(5),
    pack(5, '// tuned\nvec4 sceneColour(vec2 uv) { return vec4(1.0); }'),
  );
  expect(await adoption.adopt([folder])).toBe(true);
  expect((await records.stateOf(folder))?.unchanged).toBe(true);
});

it('leaves a project edited since its version went out, and reads it once', async () => {
  project(5);
  const { records, readPack, adoption } = setUp(
    pack(5),
    pack(5, 'vec4 sceneColour(vec2 uv) { return vec4(0.5); }'),
  );
  expect(await adoption.adopt([folder])).toBe(false);
  expect(await records.stateOf(folder)).toBeUndefined();
  // Unchanged since it was compared: not read again.
  expect(await adoption.adopt([folder])).toBe(false);
  expect(readPack).toHaveBeenCalledTimes(1);
});

it('reads nothing for a project at a version no held copy has', async () => {
  project(6);
  const { records, readPack, adoption } = setUp(pack(5), pack(6));
  expect(await adoption.adopt([folder])).toBe(false);
  expect(readPack).not.toHaveBeenCalled();
  expect(await records.stateOf(folder)).toBeUndefined();
});

it('leaves alone a project already recorded as it stands', async () => {
  project(5);
  const { records, readPack, adoption } = setUp(pack(5), pack(5));
  records.record(folder, 'lake', 5);
  expect(await adoption.adopt([folder])).toBe(false);
  expect(readPack).not.toHaveBeenCalled();
});

/** A scene's one set of window colours, and another to tell it from. */
const DAY = { surface: '#101820', accent: '#ff8040', glow: '#ffd0a0' };
const NIGHT = { surface: '#05070a', accent: '#4060ff', glow: '#a0b0ff' };

it('reads a folder that still holds its colour stops as the copy published from them', async () => {
  // The gallery stores the day's set as the scene's one set and no stops
  // (`storedScenePack`); the Studio's folder keeps the stops it was edited
  // with. Read as changed, every scene published from the Studio was marked
  // "changed" the moment it went out (2026-11-19, Alpine v78).
  project(5);
  const onDisk: IScenePack = {
    ...pack(5),
    windowColourStops: { '100': DAY, '0': NIGHT },
  };
  const stored: IScenePack = { ...pack(5), windowColours: DAY };
  const { records, adoption } = setUp(stored, onDisk);
  expect(await adoption.adopt([folder])).toBe(true);
  expect((await records.stateOf(folder))?.unchanged).toBe(true);
});

it('control: a copy published with other colours is still a change', async () => {
  project(5);
  const onDisk: IScenePack = {
    ...pack(5),
    windowColourStops: { '100': DAY, '0': NIGHT },
  };
  const stored: IScenePack = { ...pack(5), windowColours: NIGHT };
  const { records, adoption } = setUp(stored, onDisk);
  expect(await adoption.adopt([folder])).toBe(false);
  expect(await records.stateOf(folder)).toBeUndefined();
});

it('hashes a scene as its preview clip is stamped, for FluidWallpapers to read', () => {
  // Controls and window colours are laid out one way as sent and another once
  // read: over the read form, FluidWallpapers took every project it adopted
  // for a changed one (found 2026-12-21, before any record carried it).
  const scene: IScenePack = {
    ...pack(5),
    // What every scene reads as, whatever its file names.
    fallbackStyle: LEGACY_FALLBACK_STYLE,
    palettes: [
      {
        id: 'sky',
        names: { en: 'Sky' },
        stops: ['#101820', '#ff8040'],
      },
    ],
    windowColourStops: { '100': DAY, '0': NIGHT },
  };
  expect(sceneSha256(scene)).toBe(previewPackSha256(scene));
  expect(sceneSha256(scene)).not.toBe(sceneSha256(pack(5)));
});

describe('which copies in the looks are publications', () => {
  const me = 'maker-1';
  const copy = {
    own: true,
    authorId: me,
    packId: 'lake',
    version: 1,
  };

  it('a copy kept as published is one', () => {
    expect(isHeldPublication(copy, me, 'lake', 1)).toBe(true);
  });

  it('a copy kept from the bench is not, though it matches in every other way', () => {
    // A tester's 3.0 (2026-12-20): "Add to my looks" on a scene that never
    // reached the server, and the log said "version 1 as published".
    expect(isHeldPublication({ ...copy, fromBench: true }, me, 'lake', 1)).toBe(
      false,
    );
  });

  it('another account, scene or version is not', () => {
    expect(isHeldPublication(copy, 'someone-else', 'lake', 1)).toBe(false);
    expect(isHeldPublication(copy, me, 'river', 1)).toBe(false);
    expect(isHeldPublication(copy, me, 'lake', 2)).toBe(false);
    expect(isHeldPublication({ ...copy, own: false }, me, 'lake', 1)).toBe(
      false,
    );
  });
});
