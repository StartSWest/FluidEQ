/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * The picture FluidEQ writes beside a project for the member's AI to look at.
 *
 * This channel writes a file on somebody's disk from the window, and in this
 * app the window runs other people's shaders — so what is held here is mostly
 * what it REFUSES. A caller may not choose the folder, may not choose the
 * name, may not write something that is not a picture, and may not keep the
 * disk busy.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { ipcMain } from 'electron';
import { PREVIEW_FILE } from '../../../common/memberScenes';
import {
  MAX_PREVIEW_BYTES,
  registerStudioPreviewIpc,
} from '../../../main/ipc/studioPreview';

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn() },
}));

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR = [0x49, 0x48, 0x44, 0x52];
const IEND = [0x49, 0x45, 0x4e, 0x44];

/**
 * A file shaped like a PNG from both ends: the signature, the header chunk
 * that is always first, and the end chunk that is always last. `extra` pads
 * the middle, which is where a real one carries its pixels.
 */
const png = (extra = 48) =>
  Uint8Array.from([
    ...PNG,
    0,
    0,
    0,
    13,
    ...IHDR,
    ...new Array(extra).fill(1),
    0,
    0,
    0,
    0,
    ...IEND,
    0,
    0,
    0,
    0,
  ]);

let folder: string;
let dispose: () => void;
let write: (id: unknown, bytes: unknown) => boolean;
let read: (id: unknown) => Promise<Uint8Array | undefined>;

const register = (folderFor: (id: string) => string | undefined) => {
  dispose = registerStudioPreviewIpc({ folderFor });
  // The newest registration: a test that registers again would otherwise keep
  // calling the handler it just disposed of.
  const { calls } = jest.mocked(ipcMain.handle).mock;
  const handlerOf = (name: string) => {
    const found = [...calls].reverse().find(([channel]) => channel === name);
    if (!found) {
      throw new Error(`${name} is not registered`);
    }
    return found[1];
  };
  write = (id, bytes) =>
    handlerOf('studio-write-preview')(
      {} as never,
      id,
      bytes,
    ) as unknown as boolean;
  read = (id) =>
    handlerOf('studio-read-preview')({} as never, id) as unknown as Promise<
      Uint8Array | undefined
    >;
};

beforeEach(() => {
  jest.clearAllMocks();
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-preview-'));
  register(() => folder);
});

afterEach(() => {
  dispose?.();
  fs.rmSync(folder, { recursive: true, force: true });
});

const written = () => path.join(folder, PREVIEW_FILE);

// The positive control: every refusal below is meaningless without it.
it('writes the picture into the project folder, under its one name', () => {
  expect(write('project', png())).toBe(true);
  expect(fs.existsSync(written())).toBe(true);
  expect(Array.from(fs.readFileSync(written()).subarray(0, 8))).toEqual(PNG);
  // And nothing of the temporary file it was written through is left.
  expect(fs.readdirSync(folder)).toEqual([PREVIEW_FILE]);
});

it('reads back the one picture, for the project list', async () => {
  expect(await read('project')).toBeUndefined();
  write('project', png());
  expect(Array.from((await read('project')) ?? [])).toEqual(Array.from(png()));
});

it('reads nothing that is not a picture, a file or a listed project', async () => {
  fs.writeFileSync(written(), 'the member’s own text, under that name');
  expect(await read('project')).toBeUndefined();
  fs.rmSync(written());
  fs.mkdirSync(written());
  expect(await read('project')).toBeUndefined();
  expect(await read(42)).toBeUndefined();
  dispose();
  register(() => undefined);
  expect(await read('someone-elses')).toBeUndefined();
});

it('writes nothing for a project the member may not write to', () => {
  dispose();
  register(() => undefined);
  expect(write('someone-elses', png())).toBe(false);
  expect(fs.readdirSync(folder)).toEqual([]);
});

it.each([
  [
    'bytes that are not a picture',
    Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9]),
  ],
  ['a PNG signature with nothing after it', Uint8Array.from(PNG)],
  // The one that matters: the signature is eight bytes anyone can type, so a
  // payload wearing it as a hat must still be refused.
  [
    'a payload behind a PNG signature',
    Uint8Array.from([...PNG, ...new Array(2048).fill(0x41)]),
  ],
  [
    'a PNG with no end chunk',
    Uint8Array.from([...PNG, 0, 0, 0, 13, ...IHDR, ...new Array(64).fill(1)]),
  ],
  ['nothing at all', new Uint8Array(0)],
  ['something that is not bytes', 'preview.png'],
  ['more than the cap', undefined],
])('refuses %s', (_name, bytes) => {
  const sent =
    bytes ?? Uint8Array.from([...PNG, ...new Array(MAX_PREVIEW_BYTES).fill(0)]);
  expect(write('project', sent)).toBe(false);
  expect(fs.readdirSync(folder)).toEqual([]);
});

it('refuses an id that is not one', () => {
  expect(write(42, png())).toBe(false);
  expect(write(undefined, png())).toBe(false);
  expect(fs.readdirSync(folder)).toEqual([]);
});

// The ordinary second build: the picture is replaced, not appended to or
// refused. Also the positive control for the two refusals below, which would
// both pass if nothing were ever written at all.
it('replaces a picture it wrote before', () => {
  expect(write('project', png(64))).toBe(true);
  expect(write('project', png(256))).toBe(true);
  expect(fs.readFileSync(written()).byteLength).toBe(png(256).byteLength);
});

/**
 * Anything at the picture's name that is not a plain file is left alone: a
 * folder stands in for the case that matters and cannot be set up
 * everywhere — a `preview.png` somebody made a link to a file elsewhere.
 * Both are refused by the same `lstat().isFile()`, so this holds the rule
 * that protects both on every platform the suite runs on.
 */
it('writes nothing where something that is not a plain file sits', () => {
  fs.mkdirSync(written());
  expect(write('project', png())).toBe(false);
  expect(fs.lstatSync(written()).isDirectory()).toBe(true);
  expect(fs.readdirSync(written())).toEqual([]);
});

/**
 * The same rule on the real thing, where the platform allows one to be made.
 * Windows refuses without developer mode, so this asserts nothing there —
 * which is why the folder above carries the rule and this only confirms it.
 */
it('leaves a link and what it points at alone', () => {
  const outside = path.join(folder, 'secret.txt');
  fs.writeFileSync(outside, 'not the picture');
  try {
    fs.symlinkSync(outside, written());
  } catch {
    return;
  }
  expect(write('project', png())).toBe(false);
  expect(fs.readFileSync(outside, 'utf8')).toBe('not the picture');
  expect(fs.lstatSync(written()).isSymbolicLink()).toBe(true);
});
