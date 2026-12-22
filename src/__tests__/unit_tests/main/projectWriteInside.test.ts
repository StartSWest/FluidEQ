/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { writeInside } from '../../../main/memberScenes/projectFiles';

/**
 * @jest-environment node
 *
 * A project's file written over the one there: whole or not at all, and
 * never out of the folder. It was emptied first, so a save that ended half
 * way left the member an empty `pack.json` (2026-12-22).
 */

const OLD = '{ "id": "loft", "names": { "en": "Loft at night" } }\n';
const NEW = '{ "id": "loft" }\n';

let root: string;
let folder: string;
let pack: string;

const save = (data: string | Uint8Array = NEW) =>
  writeInside(folder, 'pack.json', 'pack.json', data);
const read = () => fs.readFileSync(pack, 'utf8');

const refusal = (code: string) =>
  Object.assign(new Error(`${code}: refused`), { code });

/** What every file handle inherits, to fail or watch a step of a write. */
const handles = async (): Promise<fs.promises.FileHandle> => {
  const handle = await fs.promises.open(path.join(root, 'any'), 'w');
  await handle.close();
  return Object.getPrototypeOf(handle) as fs.promises.FileHandle;
};

/** Runs `then` once the new bytes are on the disk, before they are the file. */
const onceWritten = async (then: () => void) => {
  const proto = await handles();
  const { sync } = proto;
  jest.spyOn(proto, 'sync').mockImplementationOnce(async function synced(
    this: fs.promises.FileHandle,
  ) {
    await sync.call(this);
    then();
  });
};

beforeEach(() => {
  root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-inside-')),
  );
  folder = path.join(root, 'project');
  pack = path.join(folder, 'pack.json');
  fs.mkdirSync(folder);
  fs.writeFileSync(pack, OLD);
});

afterEach(() => {
  jest.restoreAllMocks();
  fs.chmodSync(pack, 0o666);
  fs.rmSync(root, { recursive: true, force: true });
});

describe('writeInside', () => {
  it('replaces the file whole, text or bytes, and leaves nothing beside it', async () => {
    await save();
    expect(read()).toBe(NEW);
    await save(Buffer.from([0, 1, 255]));
    expect([...fs.readFileSync(pack)]).toEqual([0, 1, 255]);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('leaves the file as it was when the disk is full', async () => {
    jest
      .spyOn(await handles(), 'writeFile')
      .mockRejectedValue(refusal('ENOSPC'));
    await expect(save()).rejects.toMatchObject({ code: 'ENOSPC' });
    expect(read()).toBe(OLD);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('is the old file until the new one is whole, never an empty one', async () => {
    let until = '';
    await onceWritten(() => {
      until = read();
    });
    await save();
    expect(until).toBe(OLD);
    expect(read()).toBe(NEW);
  });

  it('writes over a file another program holds, where it stands', async () => {
    const { ino } = fs.statSync(pack, { bigint: true });
    jest.spyOn(fs.promises, 'rename').mockRejectedValue(refusal('EPERM'));
    await save();
    expect(read()).toBe(NEW);
    expect(fs.statSync(pack, { bigint: true }).ino).toBe(ino);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('refuses a read-only file, and writes nothing', async () => {
    fs.chmodSync(pack, 0o444);
    await expect(save()).rejects.toBeDefined();
    expect(read()).toBe(OLD);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('makes a file that is not there', async () => {
    await writeInside(folder, 'art.webp', 'artwork', Buffer.from('new'));
    expect(fs.readdirSync(folder).sort()).toEqual(['art.webp', 'pack.json']);
    expect(fs.readFileSync(path.join(folder, 'art.webp'), 'utf8')).toBe('new');
  });

  it('saves asked at once go one after another, and the last is kept', async () => {
    let writing = 0;
    let most = 0;
    const { open, rename } = fs.promises;
    jest.spyOn(fs.promises, 'open').mockImplementation((target, ...rest) => {
      if (String(target).endsWith('.tmp')) {
        writing += 1;
        most = Math.max(most, writing);
      }
      return open(target, ...rest);
    });
    jest.spyOn(fs.promises, 'rename').mockImplementation(async (from, to) => {
      await rename(from, to);
      writing -= 1;
    });
    const texts = ['a', 'b', 'c'].map((each) => each.repeat(50_000));
    await Promise.all(texts.map((text) => save(text)));
    expect(most).toBe(1);
    expect(read()).toBe(texts[2]);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('a save that failed does not hold the next one', async () => {
    jest
      .spyOn(await handles(), 'writeFile')
      .mockRejectedValueOnce(refusal('ENOSPC'));
    const failed = save('never');
    const next = save();
    await expect(failed).rejects.toMatchObject({ code: 'ENOSPC' });
    await next;
    expect(read()).toBe(NEW);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('saves of two files do not wait for each other', async () => {
    let art: Promise<void> | undefined;
    await onceWritten(() => {
      art = writeInside(folder, 'art.webp', 'artwork', Buffer.from('new'));
    });
    const { rename } = fs.promises;
    jest
      .spyOn(fs.promises, 'rename')
      .mockImplementationOnce(async (from, to) => {
        // Held back by this one, it would never end.
        await art;
        await rename(from, to);
      });
    await save();
    expect(fs.readFileSync(path.join(folder, 'art.webp'), 'utf8')).toBe('new');
    expect(read()).toBe(NEW);
  });

  it('never writes through a second name, there before or made meanwhile', async () => {
    const outside = path.join(root, 'outside.json');
    await onceWritten(() => fs.linkSync(pack, outside));
    await expect(save()).rejects.toMatchObject({ code: 'unsafe-path' });
    expect(fs.readFileSync(outside, 'utf8')).toBe(OLD);
    // There before, it is refused with nothing written.
    await expect(save()).rejects.toMatchObject({ code: 'unsafe-path' });
    expect(fs.readFileSync(outside, 'utf8')).toBe(OLD);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
  });

  it('never writes through a link put in its place meanwhile', async () => {
    const outside = path.join(root, 'outside');
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, 'theirs.txt'), 'theirs');
    await onceWritten(() => {
      fs.rmSync(pack);
      // A junction needs no privilege on Windows and is a symlink elsewhere.
      fs.symlinkSync(outside, pack, 'junction');
    });
    await expect(save()).rejects.toMatchObject({ code: 'unsafe-path' });
    expect(fs.readdirSync(outside)).toEqual(['theirs.txt']);
    expect(fs.readdirSync(folder)).toEqual(['pack.json']);
    fs.rmSync(pack);
    fs.writeFileSync(pack, OLD);
  });

  it('never brings back a file deleted meanwhile', async () => {
    await onceWritten(() => fs.rmSync(pack));
    await expect(save()).rejects.toMatchObject({ code: 'missing-file' });
    expect(fs.readdirSync(folder)).toEqual([]);
    fs.writeFileSync(pack, OLD);
  });
});
