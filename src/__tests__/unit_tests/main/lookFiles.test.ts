/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The looks an account has on this computer (`main/plus/keptLooks.ts`), each
 * in an encrypted file of its own (`lookFiles.ts`), over a real folder. They
 * were all in one record, 28 MB for 68 looks, which was read whole, written
 * whole and sent whole to the window for every one that came.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { ILookListing } from '../../../common/lookStore';
import {
  createKeptLooks,
  type ILookStoreRecord,
} from '../../../main/plus/keptLooks';
import {
  createLookFiles,
  type ILookFileCipher,
} from '../../../main/plus/lookFiles';

const ME = 'me';

/** Not a cipher: only what says that a file was opened as it was closed. */
const turned: ILookFileCipher = {
  available: () => true,
  encrypt: (text) => Buffer.from(Buffer.from(text).map((byte) => 255 - byte)),
  decrypt: (bytes) => Buffer.from(bytes.map((byte) => 255 - byte)).toString(),
};

const packText = (id: string, version = 1) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id,
    kind: 'theme',
    version,
    names: { en: id },
    pictures: {},
    theme: { shade: 20 },
  });

const listed = (id: string, version = 1): ILookListing => ({
  id,
  kind: 'theme',
  version,
  price: 3,
  names: { en: id },
  previews: [],
  parts: [],
  owned: true,
  onSale: true,
});

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-look-files-'));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

const onDisk = () => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

const keptWith = (value: ILookStoreRecord | undefined, cipher = turned) => {
  const box = { value, writes: 0 };
  const files = createLookFiles(dir, cipher);
  const read = jest.spyOn(files, 'read');
  const keepOnly = jest.spyOn(files, 'keepOnly');
  const looks = createKeptLooks({
    accountId: () => ME,
    plusMember: () => false,
    store: {
      available: () => true,
      clear: () => undefined,
      read: () => box.value,
      write: (next) => {
        box.value = next;
        box.writes += 1;
      },
    },
    files,
  });
  return { box, looks, read, keepOnly };
};

const idsOf = (packs: readonly { id: string }[] | undefined) =>
  packs?.map(({ id }) => id);

describe("a look's file", () => {
  it('comes back as it was kept, at its version alone, and not in the clear', async () => {
    const files = createLookFiles(dir, turned);
    await files.write('harbour', 3, 'the signed payload');
    expect(await files.read('harbour', 3)).toBe('the signed payload');
    expect(await files.read('harbour', 2)).toBeUndefined();
    expect(
      fs.readFileSync(path.join(dir, 'harbour.look'), 'latin1'),
    ).not.toContain('signed');
    // By another FluidEQ, opened later: it is on disk, not in memory.
    expect(await createLookFiles(dir, turned).read('harbour', 3)).toBe(
      'the signed payload',
    );
  });

  it('is held in memory where nothing can be written safely', async () => {
    const files = createLookFiles(dir, { ...turned, available: () => false });
    await files.write('harbour', 1, 'payload');
    expect(await files.read('harbour', 1)).toBe('payload');
    expect(onDisk()).toEqual([]);
    await files.keepOnly(new Set());
    expect(await files.read('harbour', 1)).toBeUndefined();
  });

  it('never leaves the folder, whatever the look is called', async () => {
    const files = createLookFiles(path.join(dir, 'looks'), turned);
    await files.write('../escaped', 1, 'payload');
    expect(onDisk()).toEqual([]);
    // The control: a look's own name is a file there.
    await files.write('harbour', 1, 'payload');
    expect(fs.readdirSync(path.join(dir, 'looks'))).toEqual(['harbour.look']);
  });
});

describe('the looks kept', () => {
  const OLD: ILookStoreRecord = {
    userId: ME,
    listing: [listed('harbour'), listed('meadow'), listed('no-file')],
    files: {
      harbour: { version: 1, text: packText('harbour') },
      meadow: { version: 1, text: packText('meadow') },
    },
  };

  it('come out of a record that held them all, once, and stay readable', async () => {
    const { box, looks } = keptWith(OLD);
    expect(looks.known()?.here).toEqual(['harbour@1', 'meadow@1']);
    // Asked for at once, as the window's first drawing does.
    expect((await looks.pack('meadow'))?.id).toBe('meadow');
    expect(idsOf((await looks.storeFor([]))?.packs)).toEqual([
      'harbour',
      'meadow',
    ]);
    expect(onDisk()).toEqual(['harbour.look', 'meadow.look']);
    expect(box.value?.files).toEqual({
      harbour: { version: 1 },
      meadow: { version: 1 },
    });
    // The next start reads the files, and writes nothing again.
    const next = keptWith(box.value);
    expect(idsOf((await next.looks.storeFor([]))?.packs)).toEqual([
      'harbour',
      'meadow',
    ]);
    expect(next.box.writes).toBe(0);
  });

  /** Windows refuses these looks' files: something else stands in their place. */
  const refuse = (...ids: string[]) =>
    ids.forEach((id) =>
      fs.mkdirSync(path.join(dir, `${id}.look`, 'in the way'), {
        recursive: true,
      }),
    );

  it('stay in the record while their file is refused, and are tried again', async () => {
    refuse('harbour');
    const { box, looks } = keptWith(OLD);
    // Readable all the same, for as long as this FluidEQ is open.
    expect(idsOf((await looks.storeFor([]))?.packs)).toEqual([
      'harbour',
      'meadow',
    ]);
    expect(box.value?.files).toEqual({
      harbour: OLD.files.harbour,
      meadow: { version: 1 },
    });
    // The next start, with nothing in the way.
    fs.rmSync(path.join(dir, 'harbour.look'), { recursive: true });
    const next = keptWith(box.value);
    expect((await next.looks.pack('harbour'))?.id).toBe('harbour');
    expect(next.box.value?.files).toEqual({
      harbour: { version: 1 },
      meadow: { version: 1 },
    });
  });

  it('are all in the record until the first of them is on disk', async () => {
    const { box, looks } = keptWith(OLD);
    looks.known();
    // The server answers while they are being written.
    looks.adopt({ ...OLD, listing: [...OLD.listing, listed('late')] });
    expect(box.value?.files).toEqual(OLD.files);
    // The control: once they are, it carries none.
    await looks.storeFor([]);
    await looks.pack('harbour');
    expect(box.value?.files).toEqual({
      harbour: { version: 1 },
      meadow: { version: 1 },
    });
  });

  it('keep in the record one that came and was refused', async () => {
    refuse('meadow');
    const { box, looks } = keptWith({
      ...OLD,
      files: { harbour: { version: 1 } },
    });
    const text = packText('meadow');
    expect(
      await looks.keep(ME, 'meadow', 1, { text, pack: JSON.parse(text) }),
    ).toBe(true);
    expect(box.value?.files.meadow).toEqual({ version: 1, text });
    expect((await looks.pack('meadow'))?.id).toBe('meadow');
  });

  it('are read only where the window does not have them', async () => {
    const { box } = keptWith(OLD);
    const first = keptWith(box.value);
    await first.looks.storeFor([]);
    const { looks, read } = keptWith(first.box.value);
    expect((await looks.storeFor(['harbour@1', 'meadow@1']))?.packs).toEqual(
      [],
    );
    expect(read).not.toHaveBeenCalled();
    expect(idsOf((await looks.storeFor(['harbour@1']))?.packs)).toEqual([
      'meadow',
    ]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('are told of one by one as they come, and only that one', async () => {
    const { looks, read } = keptWith({
      ...OLD,
      files: { harbour: { version: 1 } },
    });
    const told: (string | undefined)[] = [];
    looks.subscribe((came) => told.push(came?.id));
    const text = packText('meadow');
    expect(
      await looks.keep(ME, 'meadow', 1, { text, pack: JSON.parse(text) }),
    ).toBe(true);
    expect(told).toEqual(['meadow']);
    expect(looks.known()?.here).toEqual(['harbour@1', 'meadow@1']);
    expect(read).not.toHaveBeenCalled();
  });

  it('forget one whose file is gone, so that it is fetched when wanted', async () => {
    const { looks } = keptWith({ ...OLD, files: { harbour: { version: 1 } } });
    expect(looks.known()?.here).toEqual(['harbour@1']);
    expect(await looks.pack('harbour')).toBeUndefined();
    expect(looks.known()?.here).toEqual([]);
    // The control: brought again, it is read again.
    const text = packText('harbour');
    await looks.keep(ME, 'harbour', 1, { text, pack: JSON.parse(text) });
    expect((await looks.pack('harbour'))?.id).toBe('harbour');
  });

  it('delete the file of a look that is no longer theirs', async () => {
    const { looks, keepOnly } = keptWith(OLD);
    await looks.storeFor([]);
    looks.adopt({ ...OLD, files: { meadow: { version: 1 } } });
    await Promise.all(keepOnly.mock.results.map(({ value }) => value));
    expect(await looks.pack('harbour')).toBeUndefined();
    expect((await looks.pack('meadow'))?.id).toBe('meadow');
    expect(onDisk()).toEqual(['meadow.look']);
  });
});
