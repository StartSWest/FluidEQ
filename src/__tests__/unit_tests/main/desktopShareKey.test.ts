/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import * as fs from 'node:fs';
import { join } from 'node:path';
import { FLUIDWALLPAPERS_PACKAGE_FAMILIES } from '../../../common/desktopShare/protocol';
import vectors from '../../../common/desktopShare/vectors.json';
import {
  newNonce,
  newTakeId,
  pipeTagOf,
  proofMatches,
  proofOf,
} from '../../../main/desktopShare/peerCrypto';
import {
  createPeerKeyReader,
  peerKeyFolder,
  peerKeyReadFolders,
  PEER_KEY_FILE,
  watchPeerKeyFolder,
  type IPeerKeyFs,
  type TWatchFolder,
} from '../../../main/desktopShare/peerKey';
import { desktopPipeName } from '../../../main/desktopShare/pipeName';
import tempDir from '../../utils/desktopShareTemp';

const quiet = () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() });

describe('desktop sharing crypto', () => {
  const { hmac } = vectors;
  const key = Buffer.from(hmac.keyHex, 'hex');

  it('signs the fixed vector exactly (FluidEQ checks the same proofs)', () => {
    expect(proofOf(key, hmac.client.transcript)).toBe(hmac.client.proof);
    expect(proofOf(key, hmac.server.transcript)).toBe(hmac.server.proof);
  });

  it('checks a proof, and refuses another key, transcript or a truncated proof', () => {
    expect(proofMatches(key, hmac.client.transcript, hmac.client.proof)).toBe(
      true,
    );
    expect(proofMatches(key, hmac.server.transcript, hmac.client.proof)).toBe(
      false,
    );
    const other = Buffer.alloc(32, 7);
    expect(proofMatches(other, hmac.client.transcript, hmac.client.proof)).toBe(
      false,
    );
    expect(
      proofMatches(key, hmac.client.transcript, hmac.client.proof.slice(0, -1)),
    ).toBe(false);
  });

  it('makes nonces of 43 and take ids of 22 base64url characters', () => {
    const nonce = newNonce();
    expect(nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newNonce()).not.toBe(nonce);
    expect(newTakeId()).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(
      newNonce(() =>
        Buffer.from(Array.from({ length: 32 }, (_, i) => 0x40 + i)),
      ),
    ).toBe(hmac.serverNonce);
  });

  it('tags the pipe from the key, as the vector says; another key, another tag', () => {
    const { pipeTag } = vectors;
    expect(pipeTagOf(Buffer.from(pipeTag.keyHex, 'hex'))).toBe(pipeTag.tag);
    expect(pipeTagOf(Buffer.alloc(32, 7))).not.toBe(pipeTag.tag);
  });

  it('names the pipe from the key and the session, as the vector says', () => {
    expect(
      desktopPipeName({
        key: Buffer.from(vectors.pipeTag.keyHex, 'hex'),
        sessionId: () => vectors.pipeName.sessionId,
      }),
    ).toBe(vectors.pipeName.name);
  });

  it('has no pipe without a key or a session id', () => {
    expect(desktopPipeName({ key: undefined, sessionId: () => 1 })).toBe(
      undefined,
    );
    expect(
      desktopPipeName({
        key,
        sessionId: () => {
          throw new Error('no session');
        },
      }),
    ).toBeUndefined();
    expect(desktopPipeName({ key, sessionId: () => -1 })).toBeUndefined();
  });
});

describe('desktop sharing key file', () => {
  const keyFile = (folder: string) => join(folder, PEER_KEY_FILE);

  it('lives in IvancoSoftware\\DesktopSharing under %LOCALAPPDATA%', () => {
    expect(peerKeyFolder('C:\\Users\\Ana\\AppData\\Local')).toBe(
      join(
        'C:\\Users\\Ana\\AppData\\Local',
        'IvancoSoftware',
        'DesktopSharing',
      ),
    );
  });

  it('is made once by its owner, as 64 lowercase hex characters, and read back as 32 bytes', () => {
    const folder = join(tempDir('fw-key'), 'IvancoSoftware', 'DesktopSharing');
    const read = createPeerKeyReader({ folder, owner: true, logger: quiet() });
    const first = read();
    expect(first).toHaveLength(32);
    const text = fs.readFileSync(keyFile(folder), 'utf8');
    expect(text).toMatch(/^[0-9a-f]{64}$/);
    expect(first.toString('hex')).toBe(text);
    expect(read().equals(first)).toBe(true);
    // No temporary file is left behind.
    expect(fs.readdirSync(folder)).toEqual([PEER_KEY_FILE]);
  });

  it('is read fresh every time: a key replaced on disk is the one used next', () => {
    const folder = tempDir('fw-key');
    const read = createPeerKeyReader({ folder, owner: true, logger: quiet() });
    read();
    fs.writeFileSync(keyFile(folder), 'ab'.repeat(32));
    expect(read().toString('hex')).toBe('ab'.repeat(32));
  });

  it("keeps the other app's key when both make one at once", () => {
    const folder = tempDir('fw-key');
    const theirs = 'cd'.repeat(32);
    // The other app links its key between our write and our link.
    const racing: IPeerKeyFs = {
      ...fs,
      readFileSync: fs.readFileSync,
      writeFileSync: (path, data, options) => {
        fs.writeFileSync(path, data, options);
        if (!fs.existsSync(keyFile(folder))) {
          fs.writeFileSync(keyFile(folder), theirs);
        }
      },
    } as IPeerKeyFs;
    const read = createPeerKeyReader({
      folder,
      owner: true,
      fs: racing,
      logger: quiet(),
    });
    expect(read().toString('hex')).toBe(theirs);
    expect(fs.readdirSync(folder)).toEqual([PEER_KEY_FILE]);
  });

  it.each([
    ['too short', 'ab'.repeat(31)],
    ['upper case', 'AB'.repeat(32)],
    ['a newline after it', `${'ab'.repeat(32)}\n`],
    ['not hex', 'zz'.repeat(32)],
    ['empty', ''],
  ])('is replaced by its owner when it is %s, said once', (_, corrupt) => {
    const folder = tempDir('fw-key');
    fs.writeFileSync(keyFile(folder), corrupt);
    const logger = quiet();
    const read = createPeerKeyReader({ folder, owner: true, logger });
    const key = read();
    expect(key).toHaveLength(32);
    expect(fs.readFileSync(keyFile(folder), 'utf8')).toBe(key.toString('hex'));
    fs.writeFileSync(keyFile(folder), corrupt);
    read();
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it('falls back to a rename where hard links are not allowed', () => {
    const folder = tempDir('fw-key');
    const noLinks = {
      ...fs,
      linkSync: () => {
        throw Object.assign(new Error('EPERM'), { code: 'EPERM' });
      },
    } as unknown as IPeerKeyFs;
    const logger = quiet();
    const read = createPeerKeyReader({
      folder,
      owner: true,
      fs: noLinks,
      logger,
    });
    expect(read()).toHaveLength(32);
    expect(fs.readdirSync(folder)).toEqual([PEER_KEY_FILE]);
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it('throws when the file cannot be read for another reason than missing', () => {
    const folder = tempDir('fw-key');
    const locked = {
      ...fs,
      readFileSync: () => {
        throw Object.assign(new Error('EACCES'), { code: 'EACCES' });
      },
    } as unknown as IPeerKeyFs;
    const read = createPeerKeyReader({
      folder,
      owner: true,
      fs: locked,
      logger: quiet(),
    });
    expect(() => read()).toThrow('EACCES');
  });
});

describe('desktop sharing key file, read by an app that does not own it (FluidEQ)', () => {
  const keyFile = (folder: string) => join(folder, PEER_KEY_FILE);
  const FAMILY = 'IvancoSoftware.FluidWallpapers_dpk554y3nhdzw';
  /** Where Windows puts a packaged FluidWallpapers' new files under %LOCALAPPDATA%. */
  const packaged = (local: string, family = FAMILY) =>
    join(
      local,
      'Packages',
      family,
      'LocalCache',
      'Local',
      'IvancoSoftware',
      'DesktopSharing',
    );
  const writeKey = (folder: string, text: string) => {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(keyFile(folder), text);
  };
  const readerOf = (local: string, logger = quiet()) =>
    createPeerKeyReader({
      owner: false,
      folders: peerKeyReadFolders(local, [FAMILY]),
      logger,
    });

  it("looks where Windows puts each packaged FluidWallpapers' files first, then in the real folder", () => {
    const local = 'C:/Users/u/AppData/Local';
    expect(peerKeyReadFolders(local, ['A_1', 'B_2'])).toEqual([
      packaged(local, 'A_1'),
      packaged(local, 'B_2'),
      peerKeyFolder(local),
    ]);
    // By default, every family FluidWallpapers ships as.
    expect(peerKeyReadFolders(local)).toEqual([
      ...FLUIDWALLPAPERS_PACKAGE_FAMILIES.map((family) =>
        packaged(local, family),
      ),
      peerKeyFolder(local),
    ]);
  });

  it('reads the key of an unpackaged FluidWallpapers from the real folder', () => {
    const local = tempDir('fw-key');
    writeKey(peerKeyFolder(local), 'ef'.repeat(32));
    expect(readerOf(local)().toString('hex')).toBe('ef'.repeat(32));
  });

  it("finds a key only where Windows put a packaged FluidWallpapers' file", () => {
    const local = tempDir('fw-key');
    writeKey(packaged(local), 'ab'.repeat(32));
    expect(readerOf(local)().toString('hex')).toBe('ab'.repeat(32));
  });

  it('takes the packaged key when both places hold one', () => {
    const local = tempDir('fw-key');
    writeKey(packaged(local), 'ab'.repeat(32));
    writeKey(peerKeyFolder(local), 'ef'.repeat(32));
    expect(readerOf(local)().toString('hex')).toBe('ab'.repeat(32));
  });

  it('tries the folders in order and stops at the first key', () => {
    const read: string[] = [];
    const fakeFs: IPeerKeyFs = {
      mkdirSync: () => undefined,
      readFileSync: (path) => {
        read.push(path);
        if (path === keyFile('C:/second')) {
          return '12'.repeat(32);
        }
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      },
      writeFileSync: () => {
        throw new Error('a reader never writes');
      },
      linkSync: () => undefined,
      renameSync: () => undefined,
      unlinkSync: () => undefined,
    };
    const readKey = createPeerKeyReader({
      owner: false,
      folders: ['C:/first', 'C:/second', 'C:/third'],
      fs: fakeFs,
      logger: quiet(),
    });
    expect(readKey().toString('hex')).toBe('12'.repeat(32));
    expect(read).toEqual([keyFile('C:/first'), keyFile('C:/second')]);
  });

  it('passes over a place whose file is not a key, or cannot be read', () => {
    const local = tempDir('fw-key');
    writeKey(packaged(local), 'zz'.repeat(32));
    writeKey(peerKeyFolder(local), 'ef'.repeat(32));
    expect(readerOf(local)().toString('hex')).toBe('ef'.repeat(32));
    // A folder in the way of the file: it cannot be read as one.
    const blocked = tempDir('fw-key');
    fs.mkdirSync(keyFile(packaged(blocked)), { recursive: true });
    writeKey(peerKeyFolder(blocked), 'cd'.repeat(32));
    expect(readerOf(blocked)().toString('hex')).toBe('cd'.repeat(32));
  });

  it('has no peer, said once, while no place holds a key; says so again after one came and went', () => {
    const local = tempDir('fw-key');
    const logger = quiet();
    const readKey = readerOf(local, logger);
    expect(() => readKey()).toThrow();
    expect(() => readKey()).toThrow();
    const said = () =>
      [...logger.info.mock.calls, ...logger.warn.mock.calls].length;
    expect(said()).toBe(1);
    writeKey(packaged(local), 'ab'.repeat(32));
    expect(readKey().toString('hex')).toBe('ab'.repeat(32));
    fs.rmSync(packaged(local), { recursive: true });
    expect(() => readKey()).toThrow();
    expect(said()).toBe(2);
  });

  it('never makes a key: nothing is written anywhere', () => {
    const local = tempDir('fw-key');
    expect(() => readerOf(local)()).toThrow();
    expect(fs.readdirSync(local)).toEqual([]);
  });

  it('never replaces a key that is not one: the file is left as it was', () => {
    const local = tempDir('fw-key');
    writeKey(peerKeyFolder(local), 'zz'.repeat(32));
    expect(() => readerOf(local)()).toThrow();
    expect(fs.readFileSync(keyFile(peerKeyFolder(local)), 'utf8')).toBe(
      'zz'.repeat(32),
    );
    expect(fs.readdirSync(peerKeyFolder(local))).toEqual([PEER_KEY_FILE]);
  });
});

describe('desktop sharing key folder watch (FluidWallpapers, the owner)', () => {
  it('tells when peer.key changes, and nothing else in the folder', () => {
    let fire: ((event: string, name: string | null) => void) | undefined;
    const close = jest.fn();
    const watch: TWatchFolder = (_folder, listener) => {
      fire = listener;
      return { close };
    };
    const onChange = jest.fn();
    const stop = watchPeerKeyFolder({
      folder: 'C:\\k',
      onChange,
      watch,
      logger: quiet(),
    });
    fire?.('change', `${PEER_KEY_FILE}.123.abcdef.tmp`);
    expect(onChange).not.toHaveBeenCalled();
    fire?.('rename', PEER_KEY_FILE);
    expect(onChange).toHaveBeenCalledTimes(1);
    // Windows sometimes cannot say which file: the key may have changed.
    fire?.('change', null);
    expect(onChange).toHaveBeenCalledTimes(2);
    stop();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('watches nothing, said once, when the folder cannot be watched', () => {
    const logger = quiet();
    const stop = watchPeerKeyFolder({
      folder: 'C:\\missing',
      onChange: jest.fn(),
      watch: () => {
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      },
      logger,
    });
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(() => stop()).not.toThrow();
  });

  it('says once when the watch fails later (its folder deleted, say), and tells nothing after', () => {
    let fire: ((event: string, name: string | null) => void) | undefined;
    let fail: ((error: Error) => void) | undefined;
    const close = jest.fn();
    const watch: TWatchFolder = (_folder, listener, onError) => {
      fire = listener;
      fail = onError;
      return { close };
    };
    const logger = quiet();
    const onChange = jest.fn();
    const stop = watchPeerKeyFolder({
      folder: 'C:\\k',
      onChange,
      watch,
      logger,
    });
    fail?.(Object.assign(new Error('EPERM'), { code: 'EPERM' }));
    fail?.(Object.assign(new Error('EPERM'), { code: 'EPERM' }));
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    fire?.('rename', PEER_KEY_FILE);
    expect(onChange).not.toHaveBeenCalled();
    expect(() => stop()).not.toThrow();
  });

  it('hears a key written on a real disk', async () => {
    const folder = tempDir('fw-key');
    const changed = new Promise<void>((resolve) => {
      const stop = watchPeerKeyFolder({
        folder,
        onChange: () => {
          stop();
          resolve();
        },
        logger: quiet(),
      });
    });
    fs.writeFileSync(join(folder, PEER_KEY_FILE), '01'.repeat(32));
    await expect(changed).resolves.toBeUndefined();
  });
});
