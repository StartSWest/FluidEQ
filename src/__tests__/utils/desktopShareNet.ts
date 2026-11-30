/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// One in-memory pipe: its socket, server, net and raw peer only work together.
/* eslint-disable max-classes-per-file */
import { EventEmitter } from 'node:events';
import {
  parseLine,
  proofTranscript,
  type TShareMessage,
} from '../../common/desktopShare/protocol';
import { newNonce, proofOf } from '../../main/desktopShare/peerCrypto';
import type {
  INetLike,
  IServerLike,
  ISocketLike,
} from '../../main/desktopShare/peerLink';

/**
 * An in-memory named pipe for the desktop-sharing tests: listen and connect
 * by name, duplex sockets whose writes arrive on the other end in order, a
 * close on one end closing both. Deliveries are microtasks; `settle()` lets
 * them all run.
 */

/** Read before any test can replace the global with one that throws. */
const realSetImmediate = globalThis.setImmediate;

/** Runs every queued delivery: one turn after the microtasks drained. */
export const settle = (): Promise<void> =>
  new Promise((resolve) => {
    realSetImmediate(() => resolve());
  });

export const errno = (code: string): Error =>
  Object.assign(new Error(code), { code });

export class FakeSocket extends EventEmitter implements ISocketLike {
  peer: FakeSocket | undefined;

  closed = false;

  ended = false;

  /** Every line written by this end. */
  readonly written: string[] = [];

  /** What `write` answers: false is a full pipe (wait for 'drain'). */
  writeAnswer = true;

  write(data: string): boolean {
    if (this.closed || this.ended) {
      return false;
    }
    this.written.push(data);
    const { peer } = this;
    queueMicrotask(() => {
      if (peer && !peer.closed) {
        peer.emit('data', Buffer.from(data, 'utf8'));
      }
    });
    return this.writeAnswer;
  }

  /** Bytes as they are, for framing tests. */
  writeRaw(bytes: Uint8Array): void {
    const { peer } = this;
    queueMicrotask(() => {
      if (peer && !peer.closed) {
        peer.emit('data', bytes);
      }
    });
  }

  /** `end()` flushes ('finish') but does not close: only `destroy()` does. */
  ignoreEnd = false;

  end(): void {
    if (this.closed || this.ended) {
      return;
    }
    this.ended = true;
    queueMicrotask(() => this.emit('finish'));
    if (!this.ignoreEnd) {
      this.shut();
    }
  }

  destroy(): void {
    this.shut();
  }

  private shut(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    queueMicrotask(() => this.emit('close'));
    const { peer } = this;
    if (peer) {
      queueMicrotask(() => peer.shut());
    }
  }
}

export class FakeServer extends EventEmitter implements IServerLike {
  path: string | undefined;

  closed = false;

  constructor(private readonly net: FakeNet) {
    super();
  }

  listen(path: string, listening: () => void): void {
    queueMicrotask(() => {
      this.net.listens += 1;
      const failure = this.net.listenError;
      if (failure) {
        this.emit('error', errno(failure));
        return;
      }
      if (this.net.servers.has(path)) {
        this.emit('error', errno('EADDRINUSE'));
        return;
      }
      this.path = path;
      this.net.servers.set(path, this);
      listening();
    });
  }

  close(): void {
    this.closed = true;
    if (this.path !== undefined && this.net.servers.get(this.path) === this) {
      this.net.servers.delete(this.path);
    }
    this.path = undefined;
  }
}

export class FakeNet implements INetLike {
  readonly servers = new Map<string, FakeServer>();

  /** Every listen tried. */
  listens = 0;

  /** Every connect tried. */
  connects = 0;

  /** Makes every listen fail with this code. */
  listenError: string | undefined;

  /** Makes every connect fail with this code. */
  connectError: string | undefined;

  /** Listener-side sockets ignore `end()` (a peer that never closes): only `destroy()` closes them. */
  ignoreServerEnds = false;

  /** Every listener-side socket handed to a server, in order. */
  readonly accepted: FakeSocket[] = [];

  createServer(): FakeServer {
    return new FakeServer(this);
  }

  connect(path: string): FakeSocket {
    this.connects += 1;
    const socket = new FakeSocket();
    queueMicrotask(() => {
      const server = this.servers.get(path);
      const failure = this.connectError ?? (server ? undefined : 'ENOENT');
      if (failure || !server) {
        socket.emit('error', errno(failure ?? 'ENOENT'));
        socket.emit('close');
        return;
      }
      const other = new FakeSocket();
      other.ignoreEnd = this.ignoreServerEnds;
      socket.peer = other;
      other.peer = socket;
      this.accepted.push(other);
      socket.emit('connect');
      server.emit('connection', other);
    });
    return socket;
  }

  /** Takes the listener off the name, as a crashed process's pipe goes. */
  vanish(path: string): void {
    this.servers.delete(path);
  }
}

/** What a raw peer says in its `auth`. */
export interface IRawAuth {
  badProof?: boolean;
  protocols?: number[];
  features?: string[];
}

/**
 * A hand-driven end of the pipe: what it receives, parsed, and a way to
 * send anything, valid or not. For handshakes done right or wrong.
 */
export class RawPeer {
  readonly received: TShareMessage[] = [];

  readonly lines: string[] = [];

  closed = false;

  nonce = newNonce();

  constructor(readonly socket: FakeSocket) {
    socket.on('data', (chunk: Uint8Array) => {
      Buffer.from(chunk)
        .toString('utf8')
        .split('\n')
        .forEach((line) => {
          if (line) {
            this.lines.push(line);
            const parsed = parseLine(line);
            if (parsed.kind === 'message') {
              this.received.push(parsed.message);
            }
          }
        });
    });
    socket.on('close', () => {
      this.closed = true;
    });
    // Nobody listening: the connect fails (and closes).
    socket.on('error', () => undefined);
  }

  send(message: unknown): void {
    this.socket.write(`${JSON.stringify(message)}\n`);
  }

  types(): string[] {
    return this.received.map((message) => message.type);
  }

  last<T extends TShareMessage['type']>(
    type: T,
  ): Extract<TShareMessage, { type: T }> | undefined {
    const ofType = this.received.filter((message) => message.type === type);
    return ofType[ofType.length - 1] as
      Extract<TShareMessage, { type: T }> | undefined;
  }

  /** Connected as a client to a link that listens on `path`. */
  static connect(net: FakeNet, path: string): RawPeer {
    return new RawPeer(net.connect(path));
  }

  /**
   * As a client, after the server's hello arrived: our hello and a proof
   * made with `key` as `app` (or `badProof`).
   */
  answerHello(key: Uint8Array, app: string, options: IRawAuth = {}): void {
    this.sayHello(options);
    this.sendAuth(key, app, options);
  }

  /** As a client, after the server's hello arrived: our hello alone. */
  sayHello(options: IRawAuth = {}): void {
    if (!this.last('hello')) {
      throw new Error('No hello from the server yet');
    }
    this.send({
      type: 'hello',
      protocols: options.protocols ?? [2],
      nonce: this.nonce,
    });
  }

  /** As a client that said hello: a proof made with `key` as `app`. */
  sendAuth(key: Uint8Array, app: string, options: IRawAuth = {}): void {
    const hello = this.last('hello');
    if (!hello) {
      throw new Error('No hello from the server yet');
    }
    const proof = proofOf(
      options.badProof ? Buffer.alloc(32, 9) : key,
      proofTranscript({
        role: 'client',
        protocol: 2,
        serverNonce: hello.nonce,
        clientNonce: this.nonce,
        app,
      }),
    );
    this.send({
      type: 'auth',
      app,
      appVersion: '9.9.9',
      protocol: 2,
      proof,
      features: options.features ?? ['show', 'share'],
    });
  }

  /**
   * As a server that accepted `this.socket`: our hello. Then, once the
   * client's hello and auth are in, `answerAuth`.
   */
  sendHello(): void {
    this.send({ type: 'hello', protocols: [2], nonce: this.nonce });
  }

  answerAuth(key: Uint8Array, app: string, options: IRawAuth = {}): void {
    const hello = this.last('hello');
    if (!hello) {
      throw new Error('No hello from the client yet');
    }
    const proof = proofOf(
      options.badProof ? Buffer.alloc(32, 9) : key,
      proofTranscript({
        role: 'server',
        protocol: 2,
        serverNonce: this.nonce,
        clientNonce: hello.nonce,
        app,
      }),
    );
    this.send({
      type: 'auth',
      app,
      appVersion: '9.9.9',
      protocol: 2,
      proof,
      features: options.features ?? ['show', 'share'],
    });
  }
}
