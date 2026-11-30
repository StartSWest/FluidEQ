/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  MAX_LINE_BYTES,
  type TAppId,
  type TShareMessage,
} from '../../../common/desktopShare/protocol';
import vectors from '../../../common/desktopShare/vectors.json';
import {
  createPeerLink,
  type IPeerGone,
  type IPeerInfo,
  type IPeerLink,
  type TListenerAccount,
} from '../../../main/desktopShare/peerLink';
import {
  FakeNet,
  RawPeer,
  settle,
  type FakeServer,
  type FakeSocket,
} from '../../utils/desktopShareNet';

const PIPE = '\\\\.\\pipe\\ivancosoftware-desktop-0123456789abcdef-1';
const KEY = Buffer.alloc(32, 1);

interface ILinkKit {
  link: IPeerLink;
  connected: IPeerInfo[];
  messages: TShareMessage[];
  gone: IPeerGone[];
  logger: {
    info: jest.Mock;
    warn: jest.Mock;
    error: jest.Mock;
  };
}

const links: IPeerLink[] = [];

/** The three timer functions as the environment had them (vitest's stubGlobal). */
const realTimers = {
  setTimeout: globalThis.setTimeout,
  setInterval: globalThis.setInterval,
  setImmediate: globalThis.setImmediate,
};

/** Replaces each timer function with `replacement` until the test ends. */
const stubTimers = (replacement: () => never): void => {
  Object.assign(globalThis, {
    setTimeout: replacement,
    setInterval: replacement,
    setImmediate: replacement,
  });
};

function makeLink(
  net: FakeNet,
  app: TAppId,
  options: {
    key?: Buffer | (() => Uint8Array);
    protocols?: number[];
    pipeName?: () => string | undefined;
    features?: string[];
    listenerAccount?: (name: string) => TListenerAccount;
  } = {},
): ILinkKit {
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const { key } = options;
  const link = createPeerLink({
    pipeName: options.pipeName ?? (() => PIPE),
    listenerAccount: options.listenerAccount ?? (() => 'ours'),
    app,
    appVersion: app === 'fluideq' ? '2.7.0' : '0.1.0',
    features: options.features ?? ['show', 'share'],
    readKey: typeof key === 'function' ? key : () => key ?? KEY,
    ...(options.protocols ? { protocols: options.protocols } : {}),
    net,
    logger,
  });
  links.push(link);
  const kit: ILinkKit = { link, connected: [], messages: [], gone: [], logger };
  link.onConnected((peer) => kit.connected.push(peer));
  link.onMessage((message) => kit.messages.push(message));
  link.onDisconnected((gone) => kit.gone.push(gone));
  return kit;
}

/** A raw socket accepted by a fake listener we drive by hand. */
function rawListener(net: FakeNet): {
  accepted: RawPeer[];
  server: FakeServer;
} {
  const server = net.createServer();
  const accepted: RawPeer[] = [];
  server.on('connection', (socket: FakeSocket) => {
    accepted.push(new RawPeer(socket));
  });
  server.listen(PIPE, () => undefined);
  return { accepted, server };
}

/** A link listening, a raw client connected and its hello received. */
async function rawClientOf(
  net: FakeNet,
): Promise<{ server: ILinkKit; raw: RawPeer }> {
  const server = makeLink(net, 'fluidwallpapers');
  server.link.start();
  await settle();
  const raw = RawPeer.connect(net, PIPE);
  await settle();
  return { server, raw };
}

/** A link listening and a raw FluidEQ client through the handshake. */
async function openRawClient(net: FakeNet) {
  const kit = await rawClientOf(net);
  kit.raw.answerHello(KEY, 'fluideq');
  await settle();
  expect(kit.server.connected).toHaveLength(1);
  return kit;
}

/** Whether a promise has settled after every queued delivery ran. */
async function isDone(promise: Promise<unknown>): Promise<boolean> {
  let done = false;
  const mark = (): boolean => {
    done = true;
    return done;
  };
  promise.then(mark, mark);
  await settle();
  return done;
}

const deskState = (claimedAt: number): TShareMessage => ({
  type: 'state',
  engine: 'on',
  monitors: [
    {
      rect: { x: 0, y: 0, width: 1920, height: 1080 },
      status: 'live',
      claimedAt,
      chosenIn: 'fluideq',
      scene: { lookId: 'premium:a', name: 'A', origin: 'server' },
    },
  ],
});

afterEach(() => {
  links.splice(0).forEach((link) => link.close());
  Object.assign(globalThis, realTimers);
});

describe('desktop sharing link', () => {
  describe('listen, else connect', () => {
    it('listens when the name is free, and settles at once with nobody there', async () => {
      const net = new FakeNet();
      const { link } = makeLink(net, 'fluidwallpapers');
      link.start();
      expect(await isDone(link.settled())).toBe(true);
      expect(link.role()).toBe('server');
      expect(net.servers.has(PIPE)).toBe(true);
    });

    it('connects when the name is taken, and both prove the key and say their features', async () => {
      const net = new FakeNet();
      const a = makeLink(net, 'fluidwallpapers', {
        features: ['show', 'share'],
      });
      a.link.start();
      await settle();
      const b = makeLink(net, 'fluideq', { features: ['show'] });
      b.link.start();
      await settle();
      expect(b.link.role()).toBe('client');
      expect(a.connected).toEqual([
        {
          app: 'fluideq',
          appVersion: '2.7.0',
          protocol: 2,
          features: ['show'],
        },
      ]);
      expect(b.connected).toEqual([
        {
          app: 'fluidwallpapers',
          appVersion: '0.1.0',
          protocol: 2,
          features: ['show', 'share'],
        },
      ]);
      expect(await isDone(a.link.settled())).toBe(true);
      expect(await isDone(b.link.settled())).toBe(true);
      expect(a.link.send(deskState(1))).toBe(true);
      await settle();
      expect(b.messages).toEqual([deskState(1)]);
    });

    it('sends nothing before the handshake is done', async () => {
      const net = new FakeNet();
      const { link } = makeLink(net, 'fluidwallpapers');
      link.start();
      await settle();
      expect(link.send(deskState(1))).toBe(false);
    });

    it('listens again at once when the listener left in between, at most 3 rounds', async () => {
      const net = new FakeNet();
      rawListener(net);
      await settle();
      net.connectError = 'ENOENT';
      const { link, logger } = makeLink(net, 'fluideq');
      link.start();
      await settle();
      expect(net.listens).toBe(1 + 3);
      expect(net.connects).toBe(3);
      expect(link.role()).toBe('none');
      expect(logger.info).toHaveBeenCalledWith(
        expect.stringContaining('no peer'),
      );
      expect(await isDone(link.settled())).toBe(true);
    });

    it('becomes the listener when the listener left and the name is free again', async () => {
      const net = new FakeNet();
      const { server } = rawListener(net);
      await settle();
      const { link } = makeLink(net, 'fluideq');
      link.start();
      server.close();
      await settle();
      expect(link.role()).toBe('server');
    });

    it('has no peer, said once, for any other listen error', async () => {
      const net = new FakeNet();
      net.listenError = 'EACCES';
      const { link, logger } = makeLink(net, 'fluidwallpapers');
      link.start();
      await settle();
      expect(link.role()).toBe('none');
      expect(logger.info).toHaveBeenCalledTimes(1);
    });

    it('has no channel this round without a pipe name, and settles', async () => {
      const net = new FakeNet();
      const { link } = makeLink(net, 'fluidwallpapers', {
        pipeName: () => undefined,
      });
      link.start();
      await settle();
      expect(link.role()).toBe('none');
      expect(net.listens).toBe(0);
      expect(await isDone(link.settled())).toBe(true);
    });

    it('the client listens when the listener says bye and goes', async () => {
      const net = new FakeNet();
      const a = makeLink(net, 'fluidwallpapers');
      a.link.start();
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      a.link.close('quit');
      await settle();
      expect(b.gone).toEqual([{ bye: 'quit' }]);
      expect(b.link.role()).toBe('server');
      expect(net.servers.has(PIPE)).toBe(true);
    });

    it('a listener that crashed leaves the client a close without bye, and it listens', async () => {
      const net = new FakeNet();
      const { accepted, server } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      const raw = accepted[0];
      raw.sendHello();
      await settle();
      raw.answerAuth(KEY, 'fluidwallpapers');
      await settle();
      expect(b.connected).toHaveLength(1);
      // The process ends: its pipe goes, with no bye.
      server.close();
      raw.socket.destroy();
      await settle();
      expect(b.gone).toEqual([{}]);
      expect(b.link.role()).toBe('server');
    });

    it('the listener keeps listening when its peer goes', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      raw.socket.destroy();
      await settle();
      expect(server.gone).toEqual([{}]);
      expect(server.link.role()).toBe('server');
      expect(net.servers.has(PIPE)).toBe(true);
    });

    it('tries again on retry() after it had no peer', async () => {
      const net = new FakeNet();
      net.listenError = 'EACCES';
      const { link } = makeLink(net, 'fluidwallpapers');
      link.start();
      await settle();
      expect(link.role()).toBe('none');
      net.listenError = undefined;
      link.retry();
      await settle();
      expect(link.role()).toBe('server');
    });

    it('moves to the new name on retry() when the key moved it, listening alone', async () => {
      const net = new FakeNet();
      let name = PIPE;
      const { link } = makeLink(net, 'fluidwallpapers', {
        pipeName: () => name,
      });
      link.start();
      await settle();
      name = `${PIPE}-moved`;
      link.retry();
      await settle();
      expect(net.servers.has(PIPE)).toBe(false);
      expect(net.servers.has(name)).toBe(true);
      expect(link.role()).toBe('server');
    });

    it('does nothing on retry() while its first listen is still on its way', async () => {
      const net = new FakeNet();
      const { link } = makeLink(net, 'fluidwallpapers');
      link.start();
      link.retry();
      await settle();
      expect(net.listens).toBe(1);
      expect(net.connects).toBe(0);
      expect(link.role()).toBe('server');
    });

    it('keeps its peer on retry()', async () => {
      const net = new FakeNet();
      const { server } = await openRawClient(net);
      server.link.retry();
      await settle();
      expect(server.link.peer()?.app).toBe('fluideq');
      expect(net.listens).toBe(1);
    });

    it('asks whose account listens on the name before it connects', async () => {
      const net = new FakeNet();
      rawListener(net);
      await settle();
      const asked: string[] = [];
      const { link } = makeLink(net, 'fluideq', {
        listenerAccount: (name) => {
          asked.push(name);
          return 'ours';
        },
      });
      link.start();
      await settle();
      expect(asked).toEqual([PIPE]);
      expect(net.connects).toBe(1);
      expect(link.role()).toBe('client');
    });

    it('never says a word to a listener of another Windows account: no peer, said once', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const { link, logger } = makeLink(net, 'fluideq', {
        listenerAccount: () => 'another',
      });
      link.start();
      await settle();
      expect(net.connects).toBe(0);
      expect(accepted).toEqual([]);
      expect(link.role()).toBe('none');
      expect(await isDone(link.settled())).toBe(true);
      link.retry();
      await settle();
      expect(net.connects).toBe(0);
      const said = [
        ...logger.info.mock.calls,
        ...logger.warn.mock.calls,
      ].flat();
      expect(
        said.filter((text) => String(text).includes('another Windows account')),
      ).toHaveLength(1);
    });

    it('takes a failed account check as another account, said once', async () => {
      const net = new FakeNet();
      rawListener(net);
      await settle();
      const { link, logger } = makeLink(net, 'fluideq', {
        listenerAccount: () => {
          throw new Error('koffi is missing');
        },
      });
      link.start();
      await settle();
      link.retry();
      await settle();
      expect(net.connects).toBe(0);
      expect(link.role()).toBe('none');
      expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('listens again when nobody listens on the name by the time it asks, at most 3 rounds', async () => {
      const net = new FakeNet();
      rawListener(net);
      await settle();
      const { link } = makeLink(net, 'fluideq', {
        listenerAccount: () => 'none',
      });
      link.start();
      await settle();
      expect(net.listens).toBe(1 + 3);
      expect(net.connects).toBe(0);
      expect(link.role()).toBe('none');
    });

    it('never holds settled() on a listener that stays silent (the launch goes on)', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const { link } = makeLink(net, 'fluideq');
      link.start();
      expect(await isDone(link.settled())).toBe(true);
      expect(link.role()).toBe('client');
      expect(link.peer()).toBeUndefined();
      expect(accepted).toHaveLength(1);
      expect(accepted[0].closed).toBe(false);
    });

    it('holds settled() while a listener that said hello is in its handshake, and lets go when it ends', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      const raw = accepted[0];
      raw.sendHello();
      await settle();
      // Our hello and auth went; the listener's auth has not come.
      expect(raw.types()).toEqual(['hello', 'auth']);
      const settled = b.link.settled();
      expect(await isDone(settled)).toBe(false);
      raw.answerAuth(KEY, 'fluidwallpapers');
      expect(await isDone(settled)).toBe(true);
      expect(b.connected).toHaveLength(1);
    });

    it('follows a key change it heard while connected once its peer goes', async () => {
      const net = new FakeNet();
      let name = PIPE;
      const server = makeLink(net, 'fluidwallpapers', { pipeName: () => name });
      server.link.start();
      await settle();
      const raw = RawPeer.connect(net, PIPE);
      await settle();
      raw.answerHello(KEY, 'fluideq');
      await settle();
      expect(server.connected).toHaveLength(1);
      // The key moved the name while the peer was there: nothing yet.
      name = `${PIPE}-moved`;
      server.link.retry();
      await settle();
      expect(net.servers.has(PIPE)).toBe(true);
      // The peer goes: the listener moves to the new name.
      raw.socket.destroy();
      await settle();
      expect(net.servers.has(PIPE)).toBe(false);
      expect(net.servers.has(name)).toBe(true);
      expect(server.link.role()).toBe('server');
    });

    it('stops after 3 peers in a row that went before their first state, until the next trigger', async () => {
      const net = new FakeNet();
      const { server } = rawListener(net);
      // A listener that authenticates every client, then drops it at once.
      server.on('connection', (socket: FakeSocket) => {
        const raw = new RawPeer(socket);
        raw.sendHello();
        socket.on('data', () => {
          if (raw.last('auth') && !raw.closed) {
            raw.answerAuth(KEY, 'fluidwallpapers');
            queueMicrotask(() => socket.destroy());
          }
        });
      });
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      for (let round = 0; round < 6; round += 1) {
        await settle();
      }
      expect(b.connected).toHaveLength(3);
      expect(b.link.role()).toBe('none');
    });

    it('counts a peer that sent its state as a good round', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      for (let round = 0; round < 3; round += 1) {
        await settle();
        const raw = accepted[accepted.length - 1];
        raw.sendHello();
        await settle();
        raw.answerAuth(KEY, 'fluidwallpapers');
        raw.send(deskState(round + 1));
        await settle();
        expect(b.messages).toHaveLength(round + 1);
        // It goes after its state: the client connects again, as before.
        raw.socket.destroy();
      }
      await settle();
      expect(b.link.role()).toBe('client');
    });
  });

  describe('handshake, with no deadline', () => {
    it('the listener says hello first, with protocol 2 and a fresh nonce', async () => {
      const net = new FakeNet();
      const { raw } = await rawClientOf(net);
      expect(raw.received).toEqual([
        { type: 'hello', protocols: [2], nonce: expect.any(String) },
      ]);
      const other = await rawClientOf(new FakeNet());
      expect(other.raw.last('hello')?.nonce).not.toBe(raw.last('hello')?.nonce);
    });

    it('answers a right proof with its own and its features', async () => {
      const net = new FakeNet();
      const { raw } = await openRawClient(net);
      expect(raw.last('auth')).toMatchObject({
        app: 'fluidwallpapers',
        protocol: 2,
        features: ['show', 'share'],
      });
    });

    it('closes without a reply on a wrong proof, and keeps listening', async () => {
      const net = new FakeNet();
      const { server, raw } = await rawClientOf(net);
      raw.answerHello(KEY, 'fluideq', { badProof: true });
      await settle();
      expect(raw.closed).toBe(true);
      expect(raw.types()).toEqual(['hello']);
      expect(server.connected).toEqual([]);
      expect(server.link.role()).toBe('server');
    });

    it('a client with another key has no peer and does not try again', async () => {
      const net = new FakeNet();
      const a = makeLink(net, 'fluidwallpapers');
      a.link.start();
      await settle();
      const b = makeLink(net, 'fluideq', { key: Buffer.alloc(32, 2) });
      b.link.start();
      await settle();
      expect(b.link.role()).toBe('none');
      expect(net.connects).toBe(1);
      expect(await isDone(b.link.settled())).toBe(true);
    });

    it('the client checks the listener’s proof too', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      const raw = accepted[0];
      raw.sendHello();
      await settle();
      raw.answerAuth(KEY, 'fluidwallpapers', { badProof: true });
      await settle();
      expect(b.connected).toEqual([]);
      expect(raw.closed).toBe(true);
      expect(b.link.role()).toBe('none');
    });

    it('closes on a message out of order: auth before hello', async () => {
      const net = new FakeNet();
      const { raw } = await rawClientOf(net);
      raw.send({
        type: 'auth',
        app: 'fluideq',
        appVersion: '1',
        protocol: 2,
        proof: 'a'.repeat(43),
        features: [],
      });
      await settle();
      expect(raw.closed).toBe(true);
    });

    it('closes on anything but hello and auth before authentication', async () => {
      const net = new FakeNet();
      const { raw } = await rawClientOf(net);
      raw.send(deskState(1));
      await settle();
      expect(raw.closed).toBe(true);
    });

    it('never holds settled() on a client that stays silent, and keeps it open', async () => {
      const net = new FakeNet();
      const { server, raw } = await rawClientOf(net);
      expect(await isDone(server.link.settled())).toBe(true);
      expect(raw.closed).toBe(false);
      // It may still say hello later.
      raw.answerHello(KEY, 'fluideq');
      await settle();
      expect(server.connected).toHaveLength(1);
    });

    it('holds settled() while a client that said hello is in its handshake, and lets go when it ends', async () => {
      const net = new FakeNet();
      const { server, raw } = await rawClientOf(net);
      raw.sayHello();
      await settle();
      const settled = server.link.settled();
      expect(await isDone(settled)).toBe(false);
      raw.socket.destroy();
      expect(await isDone(settled)).toBe(true);
    });

    it('never lets four silent clients evict a client in its handshake', async () => {
      const net = new FakeNet();
      const server = makeLink(net, 'fluidwallpapers');
      server.link.start();
      await settle();
      const talking = RawPeer.connect(net, PIPE);
      await settle();
      talking.sayHello();
      await settle();
      // Clients that only read (another Windows account can do no more).
      const silent = Array.from({ length: 4 }, () =>
        RawPeer.connect(net, PIPE),
      );
      await settle();
      expect(talking.closed).toBe(false);
      expect(silent.map((raw) => raw.closed)).toEqual([
        true,
        false,
        false,
        false,
      ]);
      expect(await isDone(server.link.settled())).toBe(false);
      talking.sendAuth(KEY, 'fluideq');
      await settle();
      expect(server.connected).toHaveLength(1);
      expect(await isDone(server.link.settled())).toBe(true);
    });

    it('turns a new connection away while four others are in their handshakes', async () => {
      const net = new FakeNet();
      const server = makeLink(net, 'fluidwallpapers');
      server.link.start();
      await settle();
      const waiting = Array.from({ length: 4 }, () =>
        RawPeer.connect(net, PIPE),
      );
      await settle();
      waiting.forEach((raw) => raw.sayHello());
      await settle();
      const late = RawPeer.connect(net, PIPE);
      await settle();
      expect(waiting.map((raw) => raw.closed)).toEqual([
        false,
        false,
        false,
        false,
      ]);
      expect(late.closed).toBe(true);
      expect(late.received).toEqual([]);
      // Any of the four may still finish.
      waiting[2].sendAuth(KEY, 'fluideq');
      await settle();
      expect(server.connected).toHaveLength(1);
    });

    it.each(vectors.ignored)(
      'closes on a type it does not know before authentication: %s',
      async (line) => {
        const net = new FakeNet();
        const { server, raw } = await rawClientOf(net);
        raw.socket.write(`${line}\n`);
        await settle();
        expect(raw.closed).toBe(true);
        expect(raw.types()).toEqual(['hello']);
        expect(server.link.role()).toBe('server');
      },
    );

    it('keeps at most 4 connections waiting for a handshake; a fifth closes the oldest silent one', async () => {
      const net = new FakeNet();
      const server = makeLink(net, 'fluidwallpapers');
      server.link.start();
      await settle();
      const silent = Array.from({ length: 5 }, () =>
        RawPeer.connect(net, PIPE),
      );
      await settle();
      expect(silent.map((raw) => raw.closed)).toEqual([
        true,
        false,
        false,
        false,
        false,
      ]);
      // Any one of them may still finish its handshake.
      silent[4].answerHello(KEY, 'fluideq');
      await settle();
      expect(server.connected).toHaveLength(1);
    });

    it('turns away the others still waiting, busy, once one authenticates', async () => {
      const net = new FakeNet();
      const server = makeLink(net, 'fluidwallpapers');
      server.link.start();
      await settle();
      const first = RawPeer.connect(net, PIPE);
      const second = RawPeer.connect(net, PIPE);
      await settle();
      first.answerHello(KEY, 'fluideq');
      await settle();
      expect(second.last('bye')).toEqual({ type: 'bye', reason: 'busy' });
      expect(second.closed).toBe(true);
      expect(first.closed).toBe(false);
    });

    it('says incompatible with no protocol in common', async () => {
      const net = new FakeNet();
      const { raw } = await rawClientOf(net);
      raw.answerHello(KEY, 'fluideq', { protocols: [1] });
      await settle();
      expect(raw.last('bye')).toEqual({ type: 'bye', reason: 'incompatible' });
    });

    it('answers a connection busy while it has a peer, and keeps its peer', async () => {
      const net = new FakeNet();
      const { server } = await openRawClient(net);
      const third = RawPeer.connect(net, PIPE);
      await settle();
      expect(third.received).toEqual([{ type: 'bye', reason: 'busy' }]);
      expect(third.closed).toBe(true);
      expect(server.link.peer()?.app).toBe('fluideq');
    });

    it('closes a busy connection once its bye is flushed, even if the other end never closes', async () => {
      const net = new FakeNet();
      await openRawClient(net);
      net.ignoreServerEnds = true;
      const third = RawPeer.connect(net, PIPE);
      await settle();
      expect(third.last('bye')).toEqual({ type: 'bye', reason: 'busy' });
      expect(third.closed).toBe(true);
    });

    it('a client told busy has no peer and does not try again', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      accepted[0].send({ type: 'bye', reason: 'busy' });
      accepted[0].socket.destroy();
      await settle();
      expect(b.link.role()).toBe('none');
      expect(net.connects).toBe(1);
    });

    it('says same-app to a peer naming its own app', async () => {
      const net = new FakeNet();
      const { raw, server } = await rawClientOf(net);
      raw.answerHello(KEY, 'fluidwallpapers');
      await settle();
      expect(raw.last('bye')).toEqual({ type: 'bye', reason: 'same-app' });
      expect(server.connected).toEqual([]);
    });

    it('the client says same-app to a listener naming its own app', async () => {
      const net = new FakeNet();
      const { accepted } = rawListener(net);
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      const raw = accepted[0];
      raw.sendHello();
      await settle();
      raw.answerAuth(KEY, 'fluideq');
      await settle();
      expect(raw.last('bye')).toEqual({ type: 'bye', reason: 'same-app' });
      expect(b.connected).toEqual([]);
    });

    it('says protocol-error to an app id that is neither app', async () => {
      const net = new FakeNet();
      const { raw } = await rawClientOf(net);
      raw.answerHello(KEY, 'fluidstudio');
      await settle();
      expect(raw.last('bye')).toEqual({
        type: 'bye',
        reason: 'protocol-error',
      });
    });

    it('has no peer for this connection when the key cannot be read', async () => {
      const net = new FakeNet();
      const server = makeLink(net, 'fluidwallpapers', {
        key: () => {
          throw new Error('EACCES');
        },
      });
      server.link.start();
      await settle();
      const raw = RawPeer.connect(net, PIPE);
      await settle();
      raw.answerHello(KEY, 'fluideq');
      await settle();
      expect(raw.closed).toBe(true);
      expect(server.connected).toEqual([]);
      expect(server.link.role()).toBe('server');
    });

    it('connects again at once when a listener drops it before the handshake, 3 times in a row at most', async () => {
      const net = new FakeNet();
      const { server } = rawListener(net);
      server.on('connection', (socket: FakeSocket) => socket.destroy());
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      expect(net.connects).toBe(3);
      expect(b.link.role()).toBe('none');
      // The next trigger tries again.
      b.link.retry();
      await settle();
      expect(net.connects).toBe(6);
    });
  });

  describe('limits, without a clock', () => {
    it('ignores unknown fields and unknown types, and passes the rest on', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      raw.send({ type: 'claim', claimId: 'abcdefgh' });
      raw.send({ ...deskState(1), sneaky: true });
      await settle();
      expect(server.messages).toEqual([deskState(1)]);
    });

    it('drops malformed messages, logged once per type, and closes at the fifth', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      for (let index = 0; index < 4; index += 1) {
        raw.send({
          type: 'take',
          takeId: 'short',
          kind: 'person',
          claimedAt: 1,
        });
      }
      await settle();
      expect(raw.closed).toBe(false);
      expect(server.logger.warn).toHaveBeenCalledTimes(1);
      raw.send({ type: 'take', takeId: 'short', kind: 'person', claimedAt: 1 });
      await settle();
      expect(raw.last('bye')).toEqual({
        type: 'bye',
        reason: 'protocol-error',
      });
      expect(raw.closed).toBe(true);
    });

    it('counts a state equal to the previous one as malformed, and passes a changed one', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      raw.send(deskState(1));
      raw.send(deskState(2));
      raw.send(deskState(1));
      await settle();
      expect(server.messages).toEqual([
        deskState(1),
        deskState(2),
        deskState(1),
      ]);
      for (let index = 0; index < 5; index += 1) {
        raw.send(deskState(1));
      }
      await settle();
      expect(server.messages).toHaveLength(3);
      expect(raw.closed).toBe(true);
    });

    it('reads nothing more of a chunk once it hung up, and says bye once', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      const bad = JSON.stringify({
        type: 'take',
        takeId: 'short',
        kind: 'person',
        claimedAt: 1,
      });
      // Five malformed lines and a good one, arriving together.
      raw.socket.write(
        `${`${bad}\n`.repeat(5)}${JSON.stringify(deskState(1))}\n`,
      );
      await settle();
      expect(server.messages).toEqual([]);
      expect(raw.received.filter((message) => message.type === 'bye')).toEqual([
        { type: 'bye', reason: 'protocol-error' },
      ]);
      expect(raw.closed).toBe(true);
    });

    it('passes on nothing that follows a bye in the same chunk', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      raw.socket.write(
        `${JSON.stringify({ type: 'bye', reason: 'quit' })}\n${JSON.stringify(deskState(1))}\n`,
      );
      await settle();
      expect(server.messages).toEqual([]);
      expect(server.gone).toEqual([{ bye: 'quit' }]);
    });

    it('sends a peer only what it declared it reads', async () => {
      const net = new FakeNet();
      const kit = await rawClientOf(net);
      kit.raw.answerHello(KEY, 'fluideq', { features: ['show'] });
      await settle();
      const { link, logger } = kit.server;
      expect(link.send({ type: 'command', kind: 'pause' })).toBe(false);
      expect(
        link.send({
          type: 'take',
          takeId: 'abcdefgh',
          kind: 'person',
          claimedAt: 1,
        }),
      ).toBe(false);
      expect(link.send(deskState(1))).toBe(true);
      await settle();
      expect(kit.raw.types()).toEqual(['hello', 'auth', 'state']);
      expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('never sends a state equal to the last one it sent', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      expect(server.link.send(deskState(1))).toBe(true);
      expect(server.link.send(deskState(1))).toBe(false);
      expect(server.link.send(deskState(2))).toBe(true);
      expect(server.link.send(deskState(1))).toBe(true);
      await settle();
      expect(
        raw.received.filter((message) => message.type === 'state'),
      ).toHaveLength(3);
    });

    it("never sends what the peer's guards would refuse, or a line too long, or the handshake's types", async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      const { link } = server;
      expect(
        link.send({ type: 'state', engine: 'maybe', monitors: [] } as never),
      ).toBe(false);
      const longLabel = deskState(1);
      if (longLabel.type === 'state') {
        longLabel.monitors[0].label = 'x'.repeat(65);
      }
      expect(link.send(longLabel)).toBe(false);
      expect(
        link.send({
          type: 'command',
          kind: 'pause',
          rects: Array.from({ length: 1000 }, () => ({
            x: 0,
            y: 0,
            width: 1,
            height: 1,
          })),
        }),
      ).toBe(false);
      expect(
        link.send({ type: 'hello', protocols: [2], nonce: raw.nonce }),
      ).toBe(false);
      expect(link.send({ type: 'bye', reason: 'quit' })).toBe(false);
      await settle();
      expect(raw.types()).toEqual(['hello', 'auth']);
      expect(raw.closed).toBe(false);
    });

    it('takes a burst of changes with no rate window', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      for (let index = 1; index <= 1000; index += 1) {
        raw.send(deskState(index));
      }
      await settle();
      expect(server.messages).toHaveLength(1000);
      expect(raw.closed).toBe(false);
    });

    it('treats a hello or auth after the handshake as malformed', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      raw.send({ type: 'hello', protocols: [2], nonce: raw.nonce });
      await settle();
      expect(server.messages).toEqual([]);
      expect(server.logger.warn).toHaveBeenCalledTimes(1);
    });

    it(`closes on a line longer than ${MAX_LINE_BYTES} bytes`, async () => {
      const net = new FakeNet();
      const { raw } = await openRawClient(net);
      raw.socket.writeRaw(Buffer.alloc(MAX_LINE_BYTES + 1, 0x61));
      await settle();
      expect(raw.closed).toBe(true);
    });

    it('says when the pipe is full, and when it drained', async () => {
      const net = new FakeNet();
      const { server } = await openRawClient(net);
      const drained = jest.fn();
      server.link.onDrain(drained);
      const ours = net.accepted[0];
      ours.writeAnswer = false;
      expect(server.link.send(deskState(1))).toBe(true);
      expect(server.link.congested()).toBe(true);
      ours.writeAnswer = true;
      ours.emit('drain');
      expect(server.link.congested()).toBe(false);
      expect(drained).toHaveBeenCalledTimes(1);
    });

    it('drop() hangs up with no bye', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      server.link.drop('test');
      await settle();
      expect(raw.closed).toBe(true);
      expect(raw.last('bye')).toBeUndefined();
      expect(server.gone).toEqual([{}]);
    });

    it('close() says bye quit at once and stops listening for good', async () => {
      const net = new FakeNet();
      const { server, raw } = await openRawClient(net);
      server.link.close('quit');
      expect(server.link.role()).toBe('closed');
      await settle();
      expect(raw.last('bye')).toEqual({ type: 'bye', reason: 'quit' });
      expect(raw.closed).toBe(true);
      expect(net.servers.has(PIPE)).toBe(false);
      server.link.retry();
      await settle();
      expect(net.listens).toBe(1);
    });

    it('close() ends a peer that never closes its end once the bye is flushed', async () => {
      const net = new FakeNet();
      net.ignoreServerEnds = true;
      const { server, raw } = await openRawClient(net);
      server.link.close('quit');
      await settle();
      expect(raw.last('bye')).toEqual({ type: 'bye', reason: 'quit' });
      expect(raw.closed).toBe(true);
    });

    it('runs a whole session with every timer function throwing', async () => {
      const boom = () => {
        throw new Error('A timer in desktop sharing');
      };
      stubTimers(boom);
      const net = new FakeNet();
      const a = makeLink(net, 'fluidwallpapers');
      a.link.start();
      await settle();
      const b = makeLink(net, 'fluideq');
      b.link.start();
      await settle();
      expect(a.connected).toHaveLength(1);
      expect(await isDone(b.link.settled())).toBe(true);
      a.link.send(deskState(1));
      b.link.send({ type: 'command', kind: 'pause' });
      await settle();
      expect(b.messages).toEqual([deskState(1)]);
      expect(a.messages).toEqual([{ type: 'command', kind: 'pause' }]);
      a.link.close('quit');
      await settle();
      expect(b.gone).toEqual([{ bye: 'quit' }]);
      expect(b.link.role()).toBe('server');
    });
  });
});
