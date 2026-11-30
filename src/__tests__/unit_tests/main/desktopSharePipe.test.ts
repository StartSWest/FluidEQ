/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { spawn, type ChildProcess } from 'node:child_process';
import { createRequire } from 'node:module';
import { connect, createServer } from 'node:net';
import { join } from 'node:path';
import {
  encodeLine,
  proofTranscript,
  type TAppId,
  type TShareMessage,
} from '../../../common/desktopShare/protocol';
import {
  newNonce,
  proofOf,
  type TRandomBytes,
} from '../../../main/desktopShare/peerCrypto';
import { listenerAccountOfPipe } from '../../../main/desktopShare/listenerAccount';
import { createPeerKeyReader } from '../../../main/desktopShare/peerKey';
import {
  createPeerLink,
  type IPeerGone,
  type IPeerInfo,
  type IPeerLink,
} from '../../../main/desktopShare/peerLink';
import { desktopPipeName } from '../../../main/desktopShare/pipeName';
import tempDir from '../../utils/desktopShareTemp';

// A real Windows named pipe, through Node's own `net`, named from a key in a
// temporary folder (so never the apps' own name): the handshake, messages
// both ways, a bye and a busy that arrive before their socket is destroyed,
// the role switch, and a listener whose process is killed. No Electron, no
// desktop, no clock: every wait is on the link's or the child's own events.
// Every link is closed, and every child ended, after each test.

const quiet = {
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

const links: IPeerLink[] = [];
const children: ChildProcess[] = [];

afterEach(() => {
  links.splice(0).forEach((link) => link.close());
  children.splice(0).forEach((child) => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
    }
  });
});

interface ILinkOptions {
  /** Whether this side owns the key (FluidWallpapers does). */
  owner?: boolean;
  randomBytes?: TRandomBytes;
}

function linkOn(
  folder: string,
  app: TAppId,
  { owner = app === 'fluidwallpapers', randomBytes }: ILinkOptions = {},
) {
  const readKey = owner
    ? createPeerKeyReader({ owner: true, folder, logger: quiet })
    : createPeerKeyReader({ owner: false, folders: [folder], logger: quiet });
  const link = createPeerLink({
    pipeName: () => {
      try {
        return desktopPipeName({ key: readKey(), sessionId: () => 1 });
      } catch {
        return undefined;
      }
    },
    // The real check: every listener in these tests is this account's.
    listenerAccount: listenerAccountOfPipe,
    app,
    appVersion: '1.0.0',
    features: ['show', 'share'],
    readKey,
    ...(randomBytes ? { randomBytes } : {}),
    logger: quiet,
  });
  links.push(link);
  return link;
}

/**
 * A pipe's owner and DACL as SDDL, read through the pipe itself (opening it
 * counts as one connection there). Windows only.
 */
function pipeSecurity(name: string): string {
  const koffi = createRequire(__filename)('koffi') as typeof import('koffi');
  const system32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
  const kernel32 = koffi.load(join(system32, 'kernel32.dll'));
  const advapi32 = koffi.load(join(system32, 'advapi32.dll'));
  const createFile = kernel32.func(
    'void * __stdcall CreateFileW(str16 name, uint32_t access, uint32_t share, void *security, uint32_t disposition, uint32_t flags, void *template)',
  );
  const closeHandle = kernel32.func('int __stdcall CloseHandle(void *handle)');
  const localFree = kernel32.func('void * __stdcall LocalFree(void *memory)');
  const securityInfo = advapi32.func(
    'uint32_t __stdcall GetSecurityInfo(void *handle, int kind, uint32_t parts, _Out_ void **owner, _Out_ void **group, _Out_ void **dacl, _Out_ void **sacl, _Out_ void **descriptor)',
  );
  const toText = advapi32.func(
    'int __stdcall ConvertSecurityDescriptorToStringSecurityDescriptorW(void *descriptor, uint32_t revision, uint32_t parts, _Out_ void **text, _Out_ uint32_t *length)',
  );
  const READ_CONTROL = 0x00020000;
  const OPEN_EXISTING = 3;
  const SE_KERNEL_OBJECT = 6;
  // OWNER_SECURITY_INFORMATION | DACL_SECURITY_INFORMATION, as Windows spells flags.
  // eslint-disable-next-line no-bitwise
  const OWNER_AND_DACL = 0x1 | 0x4;
  const handle = createFile(
    name,
    READ_CONTROL,
    0,
    null,
    OPEN_EXISTING,
    0,
    null,
  );
  if (handle === null || koffi.address(handle) === 0xffffffffffffffffn) {
    throw new Error(`could not open ${name}`);
  }
  try {
    const descriptor: unknown[] = [null];
    const status = securityInfo(
      handle,
      SE_KERNEL_OBJECT,
      OWNER_AND_DACL,
      [null],
      [null],
      [null],
      [null],
      descriptor,
    );
    if (status !== 0) {
      throw new Error(`GetSecurityInfo failed: ${status}`);
    }
    try {
      const text: unknown[] = [null];
      if (!toText(descriptor[0], 1, OWNER_AND_DACL, text, [0])) {
        throw new Error('the security descriptor could not be read as text');
      }
      try {
        return koffi.decode(text[0], 'char16_t', -1) as string;
      } finally {
        localFree(text[0]);
      }
    } finally {
      localFree(descriptor[0]);
    }
  } finally {
    closeHandle(handle);
  }
}

/** Bytes that are always `fill`: a nonce known ahead. */
const fixedBytes =
  (fill: number): TRandomBytes =>
  (size) =>
    new Uint8Array(size).fill(fill);

/**
 * Another process holding the pipe, as a player would: it listens on the
 * name, says its hello, and answers the client's auth with an auth the test
 * computed ahead (the client's nonce is fixed). Prints `listening` once the
 * name is its own. Its arguments are base64, so no quoting can break them.
 */
const HOLDER = `
const net = require('node:net');
const [name, hello, auth] = process.argv
  .slice(1)
  .map((each) => Buffer.from(each, 'base64').toString('utf8'));
net
  .createServer((socket) => {
    socket.on('error', () => undefined);
    socket.write(hello);
    let heard = '';
    let answered = false;
    socket.on('data', (chunk) => {
      heard += chunk;
      if (!answered && heard.includes('"type":"auth"')) {
        answered = true;
        socket.write(auth);
      }
    });
  })
  .listen(name, () => process.stdout.write('listening\\n'));
`;

const base64 = (text: string) => Buffer.from(text, 'utf8').toString('base64');

/** The next value a subscription gives. */
const next = <T>(
  subscribe: (listener: (value: T) => void) => () => void,
): Promise<T> =>
  new Promise((resolve) => {
    const stop = subscribe((value) => {
      stop();
      resolve(value);
    });
  });

(process.platform === 'win32' ? describe : describe.skip)(
  'desktop sharing over a real pipe',
  () => {
    it('handshakes, carries messages both ways, and the client takes over listening after a bye', async () => {
      const folder = tempDir('fw-pipe-key');
      const fw = linkOn(folder, 'fluidwallpapers');
      fw.start();
      await fw.settled();
      expect(fw.role()).toBe('server');

      const feq = linkOn(folder, 'fluideq');
      const fwHears = next<IPeerInfo>(fw.onConnected);
      const feqHears = next<IPeerInfo>(feq.onConnected);
      feq.start();
      // Settled once connected: the launch never waits on the handshake.
      await feq.settled();
      expect(feq.role()).toBe('client');
      expect((await fwHears).app).toBe('fluideq');
      expect((await feqHears).features).toEqual(['show', 'share']);

      const toFeq = next<TShareMessage>(feq.onMessage);
      const toFw = next<TShareMessage>(fw.onMessage);
      expect(fw.send({ type: 'state', engine: 'on', monitors: [] })).toBe(true);
      expect(feq.send({ type: 'command', kind: 'pause' })).toBe(true);
      expect(await toFeq).toEqual({
        type: 'state',
        engine: 'on',
        monitors: [],
      });
      expect(await toFw).toEqual({ type: 'command', kind: 'pause' });

      // The listener quits: its bye arrives, and the client listens on the name.
      const feqHearsBye = next<IPeerGone>(feq.onDisconnected);
      fw.close('quit');
      expect(await feqHearsBye).toEqual({ bye: 'quit' });
      await feq.settled();
      expect(feq.role()).toBe('server');

      // A FluidWallpapers started later finds it.
      const later = linkOn(folder, 'fluidwallpapers');
      const feqHearsLater = next<IPeerInfo>(feq.onConnected);
      later.start();
      await later.settled();
      expect(later.role()).toBe('client');
      expect((await feqHearsLater).app).toBe('fluidwallpapers');
    }, 15_000);

    it("the listener's process is killed: the client sees the pipe break, with no bye, and listens on the name", async () => {
      const folder = tempDir('fw-pipe-key');
      const key = createPeerKeyReader({ folder, owner: true, logger: quiet })();
      const name = desktopPipeName({ key, sessionId: () => 1 });
      expect(name).toBeDefined();
      const serverNonce = newNonce(fixedBytes(9));
      const clientNonce = newNonce(fixedBytes(7));
      const hello = encodeLine({
        type: 'hello',
        protocols: [2],
        nonce: serverNonce,
      });
      const auth = encodeLine({
        type: 'auth',
        app: 'fluidwallpapers',
        appVersion: '1.0.0',
        protocol: 2,
        proof: proofOf(
          key,
          proofTranscript({
            role: 'server',
            protocol: 2,
            serverNonce,
            clientNonce,
            app: 'fluidwallpapers',
          }),
        ),
        features: ['show', 'share'],
      });
      const holder = spawn(
        process.execPath,
        ['-e', HOLDER, ...[name as string, hello, auth].map(base64)],
        { stdio: ['ignore', 'pipe', 'inherit'] },
      );
      children.push(holder);
      await new Promise<void>((resolve, reject) => {
        // Gathered first: the word may come in more than one chunk.
        let heard = '';
        holder.stdout?.on('data', (chunk: Buffer) => {
          heard += chunk.toString('utf8');
          if (heard.includes('listening')) {
            resolve();
          }
        });
        holder.once('exit', (code) =>
          reject(
            new Error(`the holder ended before listening (${String(code)})`),
          ),
        );
      });

      const feq = linkOn(folder, 'fluideq', {
        owner: false,
        randomBytes: fixedBytes(7),
      });
      const connected = next<IPeerInfo>(feq.onConnected);
      feq.start();
      expect((await connected).app).toBe('fluidwallpapers');
      expect(feq.role()).toBe('client');

      // The player crashes: its process ends with no bye.
      const gone = next<IPeerGone>(feq.onDisconnected);
      const ended = new Promise((resolve) => {
        holder.once('exit', resolve);
      });
      holder.kill();
      await ended;
      expect(await gone).toEqual({});
      await feq.settled();
      expect(feq.role()).toBe('server');
      expect(feq.peer()).toBeUndefined();
    }, 15_000);

    // U3 (spec §11): Node gives the pipe Windows' default DACL. Every other
    // account may only read it, so it can never say hello: silence holds
    // nothing, and the listener needs no check of its clients' accounts.
    it('lets every other account only read the pipe: only SYSTEM, Administrators and its owner may write', async () => {
      const name = `\\\\.\\pipe\\fw-pipe-dacl-${process.pid}`;
      const server = createServer((socket) =>
        socket.on('error', () => undefined),
      );
      await new Promise<void>((resolve) => {
        server.listen(name, resolve);
      });
      try {
        const sddl = pipeSecurity(name);
        const owner = /^O:([^D]+)D:/.exec(sddl)?.[1] ?? '';
        // Windows makes a new object's owner the account itself, or
        // BUILTIN\Administrators when the process runs elevated, as GitHub's
        // runners do (CI read "BA" here on 2026-11-30). Either is a writer
        // the rule below already allows.
        expect(owner === 'BA' || /^S-1-5-21-/.test(owner)).toBe(true);
        const aces = [
          ...sddl.matchAll(
            /\(([^;]*);([^;]*);([^;]*);([^;]*);([^;]*);([^)]*)\)/g,
          ),
        ].map(([, kind, , rights, , , trustee]) => ({ kind, rights, trustee }));
        expect(aces.length).toBeGreaterThan(0);
        // Allow entries only, and none past reading for anyone else.
        expect(aces.every((ace) => ace.kind === 'A')).toBe(true);
        const writers = aces
          .filter((ace) => ace.rights !== 'FR')
          .map((ace) => ace.trustee);
        expect(new Set(writers)).toEqual(new Set(['SY', 'BA', owner]));
      } finally {
        await new Promise<void>((resolve) => {
          server.close(() => resolve());
        });
      }
    });

    it('a third connection reads its bye busy before the pipe closes, and the pair keeps talking', async () => {
      const folder = tempDir('fw-pipe-key');
      const fw = linkOn(folder, 'fluidwallpapers');
      fw.start();
      await fw.settled();
      const feq = linkOn(folder, 'fluideq');
      const paired = next<IPeerInfo>(feq.onConnected);
      feq.start();
      await paired;
      // A third connection, raw: everything the real pipe hands it, then its close.
      const name = desktopPipeName({
        key: createPeerKeyReader({
          owner: false,
          folders: [folder],
          logger: quiet,
        })(),
        sessionId: () => 1,
      });
      const heard = await new Promise<string>((resolve) => {
        let text = '';
        const third = connect(name as string);
        third.on('data', (chunk: Buffer) => {
          text += chunk.toString('utf8');
        });
        third.on('error', () => undefined);
        third.on('close', () => resolve(text));
      });
      expect(heard).toBe(
        `${JSON.stringify({ type: 'bye', reason: 'busy' })}\n`,
      );
      expect(fw.peer()?.app).toBe('fluideq');
      const toFeq = next<TShareMessage>(feq.onMessage);
      expect(fw.send({ type: 'command', kind: 'stop' })).toBe(true);
      expect(await toFeq).toEqual({ type: 'command', kind: 'stop' });
    }, 15_000);

    it('a FluidEQ that finds no key listens to nothing', async () => {
      const feq = linkOn(tempDir('fw-pipe-key'), 'fluideq');
      feq.start();
      await feq.settled();
      expect(feq.role()).toBe('none');
    }, 15_000);

    it('an app with another key cannot even find the pipe', async () => {
      const fw = linkOn(tempDir('fw-pipe-key'), 'fluidwallpapers');
      fw.start();
      await fw.settled();
      // Another user's FluidWallpapers: its own key, so its own pipe name.
      const stranger = linkOn(tempDir('fw-pipe-key'), 'fluidwallpapers');
      stranger.start();
      await stranger.settled();
      expect(stranger.role()).toBe('server');
      expect(fw.peer()).toBeUndefined();
      expect(stranger.peer()).toBeUndefined();
    }, 15_000);
  },
);
