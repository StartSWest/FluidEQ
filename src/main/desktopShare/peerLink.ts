import { randomBytes as nodeRandomBytes } from 'node:crypto';
import * as nodeNet from 'node:net';
import {
  agreeProtocol,
  CONNECT_ROUNDS,
  createLineDecoder,
  encodeLine,
  HANDSHAKE_TYPES,
  isAppId,
  MAX_EARLY_CLOSES,
  MAX_INVALID_MESSAGES,
  MAX_PENDING_HANDSHAKES,
  parseLine,
  peerReads,
  proofTranscript,
  PROTOCOL_VERSIONS,
  type IAuthMessage,
  type IHelloMessage,
  type IShareLogger,
  type TAppId,
  type TByeReason,
  type TMessageType,
  type TRole,
  type TShareMessage,
} from '../../common/desktopShare/protocol';
import {
  newNonce,
  proofMatches,
  proofOf,
  type TRandomBytes,
} from './peerCrypto';

/**
 * The channel between the two apps (spec §5.2): one named pipe per user and
 * session, named from the key; whoever binds it first listens, and the two
 * then speak as equals. Nothing here keeps time: every step waits on an
 * event (the pipe opening, a line, the pipe closing, the person acting).
 *
 * - **Listen, else connect.** `listen` wins: wait for a peer. Taken
 *   (`EADDRINUSE`): connect, once `listenerAccount` says the listener runs
 *   as our own Windows account; another account's is never said a word to
 *   (any account can list the name and create it while neither app holds
 *   it). The listener gone in between (`ENOENT`, `EPIPE`, …): listen again
 *   at once, at most `CONNECT_ROUNDS` times. A listener that drops the
 *   connection before the handshake, or before its first `state`: connect
 *   again at once, at most `MAX_EARLY_CLOSES` in a row. Anything else: no
 *   peer, said once, until `retry()` (the next trigger).
 * - **Handshake first, with no deadline.** Nothing but `hello` and `auth`
 *   until both sides proved the key (HMAC over `proofTranscript`). A wrong
 *   proof, a message out of order or of a type we do not know, or a
 *   refusal, closes without a reply and is never retried.
 * - **Silence holds nothing.** A connection that never says hello neither
 *   holds `settled()` nor evicts a handshake: the listener keeps at most
 *   `MAX_PENDING_HANDSHAKES` waiting, and a further one closes the oldest
 *   that never said hello. The pipe's default DACL lets every other account
 *   only read it, so it can never say hello.
 * - **One peer at a time.** Once one authenticates, the others waiting hear
 *   `bye busy`, and so does any later connection; an app naming our own
 *   app id hears `bye same-app`.
 * - **The peer gone** (`close`, with or without `bye`): an authenticated
 *   client listens again, so one app always listens while it runs; the
 *   listener simply goes on.
 * - **Bounded by counts.** Lines over `MAX_LINE_BYTES` close the
 *   connection; `MAX_INVALID_MESSAGES` malformed known messages close it,
 *   a `state` equal to the previous one counting as one. Unknown fields,
 *   and unknown message types from a proven peer, are ignored. Once we
 *   hang up, the rest of a chunk is not read.
 * - **The same rules going out.** `send` sends a peer only what it
 *   declared it reads, a `state` only when it changed, and nothing the
 *   peer's guards would refuse or too long for a line.
 *
 * SHARED WITH FLUIDEQ: copied byte for byte into FluidEQ at the same path.
 * Node only (`net`, `crypto`, injectable); no Electron.
 */

export type { IShareLogger } from '../../common/desktopShare/protocol';

/** The parts of a `net.Socket` used here, so tests can fake the pipe. */
export interface ISocketLike {
  /** False: the pipe is full; 'drain' says when it emptied. */
  write(data: string): boolean;
  end(): unknown;
  destroy(): unknown;
  on(event: 'connect', listener: () => void): unknown;
  on(event: 'data', listener: (chunk: Uint8Array) => void): unknown;
  on(event: 'drain', listener: () => void): unknown;
  /** Everything written before `end()` was handed on. */
  on(event: 'finish', listener: () => void): unknown;
  on(event: 'close', listener: () => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
}

/** The parts of a `net.Server` used here. */
export interface IServerLike {
  listen(path: string, listening: () => void): unknown;
  close(): unknown;
  on(event: 'connection', listener: (socket: ISocketLike) => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
}

export interface INetLike {
  createServer(): IServerLike;
  connect(path: string): ISocketLike;
}

const NODE_NET: INetLike = {
  // Never `readableAll` / `writableAll`: they widen the pipe's access.
  createServer: () => nodeNet.createServer() as unknown as IServerLike,
  connect: (path) => nodeNet.connect(path) as unknown as ISocketLike,
};

/** Who the peer said it is, once its proof checked out. */
export interface IPeerInfo {
  app: TAppId;
  appVersion: string;
  protocol: number;
  /** As the peer said them (`hasFeature` reads them). */
  features: string[];
}

export interface IPeerGone {
  /** The peer said `bye` with this reason; undefined for a close without. */
  bye?: TByeReason;
}

/** Where the link stands now. */
export type TLinkRole = 'starting' | 'server' | 'client' | 'none' | 'closed';

export interface IPeerLink {
  /** Listen, else connect. Once. */
  start(): void;
  /**
   * Resolves once the channel has settled (spec §5.2.3): our listen or
   * connect has an outcome (listening, connected, or no peer), and no
   * connection that said hello is in its handshake. Silence never holds
   * it: a client settles once connected, before the listener says a word,
   * so the launch never waits on a handshake that may not come. Never on a
   * clock.
   */
  settled(): Promise<void>;
  /** The authenticated peer, if any. */
  peer(): IPeerInfo | undefined;
  role(): TLinkRole;
  /**
   * Sends to the authenticated peer; false when nothing was sent: no peer,
   * or a message the peer does not read, a `state` equal to the last one,
   * or one its guards would refuse (said once per reason).
   */
  send(message: TShareMessage): boolean;
  /** The pipe to the peer is full: wait for `onDrain`. */
  congested(): boolean;
  onDrain(listener: () => void): () => void;
  onConnected(listener: (peer: IPeerInfo) => void): () => void;
  /** Every message after authentication but `bye` (said by `onDisconnected`). */
  onMessage(listener: (message: TShareMessage) => void): () => void;
  onDisconnected(listener: (gone: IPeerGone) => void): () => void;
  /**
   * A trigger (the person set a scene, the key changed, FluidEQ found
   * FluidWallpapers installed): with no peer, listen, else connect, again;
   * listening alone on a name the key no longer gives, move to the new one.
   * Nothing while a peer is connected, a handshake runs (a connection that
   * said hello), or a listen or connect is still on its way. The peer gone
   * is a trigger too: a listener whose peer went moves then.
   */
  retry(): void;
  /** Hangs up on the peer, with no bye. */
  drop(why: string): void;
  /** Says `bye` to the peer, closes, and stops listening for good. Never waits. */
  close(reason?: TByeReason): void;
}

/**
 * Whose Windows account the process listening on a pipe runs as, against
 * ours: `'ours'`, `'another'`, or `'none'` when nobody listens on it now.
 */
export type TListenerAccount = 'ours' | 'another' | 'none';

export interface IPeerLinkDeps {
  /** The pipe for this round, from the key read fresh; undefined: no channel this round. */
  pipeName: () => string | undefined;
  /**
   * Asked before connecting to a listener (spec §5.2.1): another account
   * can create the name while neither app holds it, and is never said a
   * word to. Native in each app (`GetNamedPipeServerProcessId`, then that
   * process's token user against ours), injected like the session id.
   * Throwing counts as `'another'`.
   */
  listenerAccount: (name: string) => TListenerAccount;
  app: TAppId;
  /** For the peer's logs only. Characters past `[0-9A-Za-z.+-]` are dropped. */
  appVersion: string;
  /** What this copy reads and answers (`FEATURES`). */
  features: readonly string[];
  /** The key's 32 raw bytes, read fresh (`peerKey.ts`); throws if unreadable. */
  readKey: () => Uint8Array;
  protocols?: readonly number[];
  net?: INetLike;
  randomBytes?: TRandomBytes;
  logger?: IShareLogger;
}

const RETRY_CODES = new Set(['ENOENT', 'EPIPE', 'ECONNREFUSED', 'EBUSY']);

const errorCode = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined;

interface IConnection {
  socket: ISocketLike;
  role: TRole;
  ourNonce: string;
  theirNonce?: string;
  protocol?: number;
  /** Set once both proofs checked out. */
  peer?: IPeerInfo;
  /** We sent our `auth`: a close before theirs is a refusal. */
  sentAuth: boolean;
  /** We or the peer refused the handshake: never retried. */
  refused: boolean;
  decoder: ReturnType<typeof createLineDecoder>;
  strikes: number;
  warned: Set<string>;
  /** The peer's previous `state` line, to tell a repeat. */
  lastState?: string;
  /** Our previous `state` line on this connection: never sent twice in a row. */
  lastSentState?: string;
  /** The peer's first `state` arrived: the connection did its job. */
  gotState: boolean;
  bye?: TByeReason;
  /** We hung up: nothing more is read or written, before the close comes. */
  hungUp: boolean;
  closed: boolean;
}

export function createPeerLink(deps: IPeerLinkDeps): IPeerLink {
  const {
    pipeName,
    listenerAccount,
    app,
    readKey,
    protocols = PROTOCOL_VERSIONS,
    net = NODE_NET,
    randomBytes = nodeRandomBytes,
    logger = console,
  } = deps;
  const appVersion =
    deps.appVersion.replace(/[^0-9A-Za-z.+-]/g, '').slice(0, 32) || '0';
  const features = [...deps.features];

  let role: TLinkRole = 'starting';
  let started = false;
  let server: IServerLike | undefined;
  /** The name the listener holds, or the client reached. */
  let currentName: string | undefined;
  /** The authenticated connection, or a client's connection in its handshake. */
  let connection: IConnection | undefined;
  /** The listener's connections still in their handshake, oldest first. */
  let pending: IConnection[] = [];
  let rounds = 0;
  let earlyCloses = 0;
  let warnedNoPeer = false;
  let congested = false;
  const connectedListeners = new Set<(peer: IPeerInfo) => void>();
  const messageListeners = new Set<(message: TShareMessage) => void>();
  const goneListeners = new Set<(gone: IPeerGone) => void>();
  const drainListeners = new Set<() => void>();
  const settledWaiters = new Set<() => void>();

  const tell = <T>(listeners: Set<(value: T) => void>, value: T) => {
    for (const listener of [...listeners]) {
      try {
        listener(value);
      } catch (error) {
        logger.error(`Desktop sharing: a listener failed: ${String(error)}`);
      }
    }
  };

  /**
   * In its handshake: the other side said hello and neither proof is done.
   * A connection that never said hello is not: silence holds nothing.
   */
  const midHandshake = (conn: IConnection) =>
    conn.theirNonce !== undefined && conn.peer === undefined && !conn.hungUp;

  /**
   * Nothing in flight that `settled` should wait for: our own listen or
   * connect has an outcome, and no connection that said hello is in its
   * handshake. A silent listener or client never holds it (spec §5.2.3).
   */
  const isSettled = () =>
    role === 'none' ||
    role === 'closed' ||
    (role === 'server' && !pending.some(midHandshake)) ||
    (role === 'client' && (connection === undefined || !midHandshake(connection)));

  const warnedOnce = new Set<string>();
  const warnOnce = (key: string, text: string) => {
    if (!warnedOnce.has(key)) {
      warnedOnce.add(key);
      logger.warn(text);
    }
  };

  const checkSettled = () => {
    if (isSettled()) {
      for (const resolve of [...settledWaiters]) {
        resolve();
      }
      settledWaiters.clear();
    }
  };

  /** Writes one line; false when the pipe is full. */
  /** Writes one encoded line; false when the pipe is full. */
  const writeLine = (socket: ISocketLike, line: string): boolean => {
    try {
      return socket.write(line);
    } catch (error) {
      logger.warn(`Desktop sharing: could not write (${String(error)})`);
      return true;
    }
  };

  /** Writes one of our own handshake or bye lines; false when the pipe is full. */
  const write = (socket: ISocketLike, message: TShareMessage): boolean =>
    writeLine(socket, encodeLine(message));

  /**
   * The line a message to the peer would be, or why it may not go: the
   * peer reads only what it declared (spec §5.10), a `state` goes only when
   * it changed, and nothing goes that the peer's guards would refuse or that
   * is longer than a line may be. The same rules the peer enforces, kept
   * here so neither app's coordinator has to.
   */
  const lineFor = (
    conn: IConnection,
    message: TShareMessage,
  ): { line: string } | { why: string } => {
    if (!peerReads(conn.peer, message.type)) {
      return { why: 'the peer does not read it' };
    }
    let line: string;
    try {
      line = encodeLine(message);
    } catch {
      return { why: 'longer than a line may be' };
    }
    if (parseLine(line.slice(0, -1)).kind !== 'message') {
      return { why: "the peer's guards would refuse it" };
    }
    if (message.type === 'state' && line === conn.lastSentState) {
      return { why: 'the same state again' };
    }
    return { line };
  };

  const noPeer = (why: string) => {
    role = 'none';
    if (!warnedNoPeer) {
      warnedNoPeer = true;
      logger.info(`Desktop sharing: no peer (${why})`);
    }
    checkSettled();
  };

  // ─── The connection ───────────────────────────────────────────────────

  const destroy = (socket: ISocketLike) => {
    try {
      socket.destroy();
    } catch {
      // Gone already.
    }
  };

  /**
   * Says `bye` and ends a socket, then destroys it on `'finish'`. No clock.
   * On Windows `'finish'` comes once the peer has read what we wrote
   * (libuv flushes a pipe before it shuts it), so a peer that never reads
   * keeps the half-closed socket until it closes its own end: only the same
   * account can, and it frees it by going. Nothing else waits on it.
   */
  const sayByeAndEnd = (socket: ISocketLike, reason: TByeReason) => {
    socket.on('finish', () => destroy(socket));
    write(socket, { type: 'bye', reason });
    try {
      socket.end();
    } catch {
      destroy(socket);
    }
  };

  /**
   * Closes the connection; with `bye`, says it first. From here on nothing
   * of it is read or written, though its close comes later (the rest of a
   * chunk included).
   */
  const hangUp = (conn: IConnection, bye?: TByeReason) => {
    if (conn.closed || conn.hungUp) {
      return;
    }
    conn.hungUp = true;
    if (bye) {
      sayByeAndEnd(conn.socket, bye);
    } else {
      destroy(conn.socket);
    }
    checkSettled();
  };

  /** A handshake that cannot go on: closed without a reply, said once. */
  const refuse = (conn: IConnection, why: string, bye?: TByeReason) => {
    conn.refused = true;
    logger.warn(`Desktop sharing: handshake refused (${why})`);
    hangUp(conn, bye);
  };

  const opened = (conn: IConnection, peer: IPeerInfo) => {
    conn.peer = peer;
    // Early closes are counted until the peer's first state (onLine).
    rounds = 0;
    warnedNoPeer = false;
    if (conn.role === 'server') {
      pending = pending.filter((each) => each !== conn);
      connection = conn;
      // One peer at a time: the others still waiting are turned away.
      for (const other of pending.splice(0)) {
        hangUp(other, 'busy');
      }
    }
    logger.info(
      `Desktop sharing: connected to ${peer.app} ${peer.appVersion} (protocol ${peer.protocol}, ${conn.role})`,
    );
    checkSettled();
    tell(connectedListeners, peer);
  };

  /** The key, or undefined (said): no handshake can go on without it. */
  const key = (): Uint8Array | undefined => {
    try {
      return readKey();
    } catch (error) {
      logger.warn(
        `Desktop sharing: the key could not be read (${String(error)})`,
      );
      return undefined;
    }
  };

  const ourHello = (conn: IConnection): IHelloMessage => ({
    type: 'hello',
    protocols: [...protocols],
    nonce: conn.ourNonce,
  });

  const transcriptOf = (conn: IConnection, signer: TRole, signerApp: string) =>
    proofTranscript({
      role: signer,
      protocol: conn.protocol as number,
      serverNonce:
        conn.role === 'server' ? conn.ourNonce : (conn.theirNonce as string),
      clientNonce:
        conn.role === 'server' ? (conn.theirNonce as string) : conn.ourNonce,
      app: signerApp,
    });

  /** Checks a peer's `auth`; the peer it proves, or why not. */
  const checkAuth = (
    conn: IConnection,
    auth: IAuthMessage,
    secret: Uint8Array,
  ): IPeerInfo | { refused: string; bye?: TByeReason } => {
    if (auth.protocol !== conn.protocol) {
      return { refused: 'another protocol than agreed' };
    }
    if (!isAppId(auth.app)) {
      return { refused: `unknown app ${auth.app}`, bye: 'protocol-error' };
    }
    const theirRole: TRole = conn.role === 'server' ? 'client' : 'server';
    if (
      !proofMatches(secret, transcriptOf(conn, theirRole, auth.app), auth.proof)
    ) {
      return { refused: 'wrong proof' };
    }
    if (auth.app === app) {
      return { refused: 'the same app', bye: 'same-app' };
    }
    return {
      app: auth.app,
      appVersion: auth.appVersion,
      protocol: conn.protocol as number,
      features: [...auth.features],
    };
  };

  const ourAuth = (conn: IConnection, secret: Uint8Array): IAuthMessage => ({
    type: 'auth',
    app,
    appVersion,
    protocol: conn.protocol as number,
    proof: proofOf(secret, transcriptOf(conn, conn.role, app)),
    features: [...features],
  });

  /** One message before authentication. */
  const handshake = (conn: IConnection, message: TShareMessage) => {
    if (message.type === 'hello' && conn.theirNonce === undefined) {
      const agreed = agreeProtocol(protocols, message.protocols);
      if (agreed === undefined) {
        refuse(conn, 'no protocol in common', 'incompatible');
        return;
      }
      conn.theirNonce = message.nonce;
      conn.protocol = agreed;
      if (conn.role === 'client') {
        const secret = key();
        if (!secret) {
          conn.refused = true;
          hangUp(conn);
          return;
        }
        write(conn.socket, ourHello(conn));
        write(conn.socket, ourAuth(conn, secret));
        conn.sentAuth = true;
      }
      return;
    }
    const expectsAuth =
      conn.theirNonce !== undefined &&
      (conn.role === 'server' || conn.sentAuth);
    if (message.type === 'auth' && expectsAuth) {
      const secret = key();
      if (!secret) {
        conn.refused = true;
        hangUp(conn);
        return;
      }
      const checked = checkAuth(conn, message, secret);
      if ('refused' in checked) {
        refuse(conn, checked.refused, checked.bye);
        return;
      }
      if (conn.role === 'server') {
        write(conn.socket, ourAuth(conn, secret));
      }
      opened(conn, checked);
      return;
    }
    refuse(conn, `${message.type} out of order`);
  };

  /** A known message with a bad field: dropped, said once per type. */
  const strike = (
    conn: IConnection,
    type: TMessageType | undefined,
    why: string,
  ) => {
    conn.strikes += 1;
    const label = type ?? 'unreadable';
    if (!conn.warned.has(label)) {
      conn.warned.add(label);
      logger.warn(
        `Desktop sharing: dropped a malformed ${label} message (${why})`,
      );
    }
    if (conn.strikes >= MAX_INVALID_MESSAGES) {
      logger.warn('Desktop sharing: too many malformed messages; closing');
      hangUp(conn, 'protocol-error');
    }
  };

  const onLine = (conn: IConnection, line: string) => {
    const parsed = parseLine(line);
    if (parsed.kind === 'ignored') {
      // Nothing but hello and auth before authentication (spec §5.2.2):
      // a type we do not know is ignored only from a proven peer.
      if (!conn.peer) {
        refuse(conn, 'a message of a type it does not know, before authentication');
      }
      return;
    }
    if (parsed.kind === 'invalid') {
      if (!conn.peer) {
        refuse(conn, `unreadable ${parsed.type ?? 'line'} (${parsed.why})`);
      } else {
        strike(conn, parsed.type, parsed.why);
      }
      return;
    }
    const { message } = parsed;
    if (message.type === 'bye') {
      conn.bye = message.reason;
      hangUp(conn);
      return;
    }
    if (!conn.peer) {
      handshake(conn, message);
      return;
    }
    if (HANDSHAKE_TYPES.includes(message.type)) {
      strike(conn, message.type, 'after the handshake');
      return;
    }
    if (message.type === 'state') {
      // A peer sends `state` only when it changed: a repeat is a fault.
      if (line === conn.lastState) {
        strike(conn, 'state', 'the same state again');
        return;
      }
      conn.lastState = line;
      if (!conn.gotState) {
        // The connection did its job: early closes start counting again.
        conn.gotState = true;
        earlyCloses = 0;
      }
    }
    tell(messageListeners, message);
  };

  const onClosed = (conn: IConnection) => {
    if (conn.closed) {
      return;
    }
    conn.closed = true;
    pending = pending.filter((each) => each !== conn);
    if (connection === conn) {
      connection = undefined;
      congested = false;
    }
    const wasOpen = conn.peer !== undefined;
    if (wasOpen) {
      logger.info(
        `Desktop sharing: the peer went${conn.bye ? ` (bye ${conn.bye})` : ' without bye'}`,
      );
      tell(goneListeners, conn.bye ? { bye: conn.bye } : {});
    }
    if (role === 'closed') {
      return;
    }
    if (conn.role === 'client') {
      if (wasOpen) {
        // A peer that went before its first state counts as an early
        // close: one that keeps being dropped is not reconnected for ever.
        if (!conn.gotState) {
          earlyCloses += 1;
          if (earlyCloses >= MAX_EARLY_CLOSES) {
            noPeer('the listener kept going before its first state');
            return;
          }
        }
        // The listener left: this app listens now.
        rounds = 0;
        role = 'starting';
        tryListen();
      } else if (conn.refused || conn.bye || conn.sentAuth) {
        // Refused by either side, or told to go: never retried.
        noPeer(conn.bye ? `bye ${conn.bye}` : 'the handshake failed');
      } else {
        // Dropped before the listener said hello: it may be going away.
        earlyCloses += 1;
        if (earlyCloses >= MAX_EARLY_CLOSES) {
          noPeer('the listener kept closing before the handshake');
        } else {
          rounds = 0;
          role = 'starting';
          tryListen();
        }
      }
      return;
    }
    // The listener's peer went: a key change heard while it was here moves
    // the name now (the peer gone is a trigger, spec §5.2.3).
    if (wasOpen && role === 'server' && followRename()) {
      return;
    }
    checkSettled();
  };

  const adopt = (socket: ISocketLike, connRole: TRole): IConnection => {
    const conn: IConnection = {
      socket,
      role: connRole,
      ourNonce: newNonce(randomBytes),
      sentAuth: false,
      refused: false,
      decoder: createLineDecoder(),
      strikes: 0,
      warned: new Set(),
      gotState: false,
      hungUp: false,
      closed: false,
    };
    socket.on('data', (chunk) => {
      if (conn.closed || conn.hungUp) {
        return;
      }
      let lines: string[];
      try {
        lines = conn.decoder.push(chunk);
      } catch (error) {
        logger.warn(`Desktop sharing: ${String(error)}; closing`);
        hangUp(conn);
        return;
      }
      for (const line of lines) {
        // A bye, a refusal or the last strike ends the chunk too.
        if (conn.closed || conn.hungUp) {
          return;
        }
        onLine(conn, line);
      }
    });
    socket.on('drain', () => {
      if (connection === conn && congested) {
        congested = false;
        tell(drainListeners, undefined);
      }
    });
    socket.on('error', (error) => {
      logger.info(`Desktop sharing: the pipe said ${String(error)}`);
    });
    socket.on('close', () => onClosed(conn));
    return conn;
  };

  // ─── Listen, else connect ─────────────────────────────────────────────

  const onIncoming = (socket: ISocketLike) => {
    if (role === 'closed') {
      destroy(socket);
      return;
    }
    if (connection?.peer) {
      // One peer at a time.
      socket.on('error', () => undefined);
      sayByeAndEnd(socket, 'busy');
      return;
    }
    const conn = adopt(socket, 'server');
    pending.push(conn);
    if (pending.length > MAX_PENDING_HANDSHAKES) {
      // The oldest that never said hello goes, the new one at the latest: a
      // connection that only reads (all another account may open) never
      // evicts a handshake under way.
      const victim =
        pending.find((each) => each.theirNonce === undefined) ?? conn;
      pending = pending.filter((each) => each !== victim);
      warnOnce(
        'pending',
        'Desktop sharing: too many connections waiting for a handshake; closing the oldest silent one',
      );
      hangUp(victim);
      if (victim === conn) {
        return;
      }
    }
    write(socket, ourHello(conn));
  };

  const retrySoon = (why: string) => {
    rounds += 1;
    if (rounds >= CONNECT_ROUNDS) {
      noPeer(why);
      return;
    }
    tryListen();
  };

  const tryConnect = (name: string) => {
    if (role === 'closed') {
      return;
    }
    const socket = net.connect(name);
    let connected = false;
    socket.on('connect', () => {
      if (role === 'closed') {
        destroy(socket);
        return;
      }
      connected = true;
      role = 'client';
      currentName = name;
      connection = adopt(socket, 'client');
      // Connected, the listener not heard yet: nothing to wait for, since a
      // silent listener never holds the launch.
      checkSettled();
    });
    socket.on('error', (error) => {
      if (connected || role === 'closed') {
        return;
      }
      const code = errorCode(error);
      if (code && RETRY_CODES.has(code)) {
        retrySoon(`the listener left (${code})`);
      } else {
        noPeer(`connect failed: ${String(error)}`);
      }
    });
  };

  /**
   * The name is taken: connect only to a listener of our own account. Any
   * account can list the name and create it while neither app holds it; we
   * never say a word to theirs, our proof included.
   */
  const connectIfOurs = (name: string) => {
    let account: TListenerAccount;
    try {
      account = listenerAccount(name);
    } catch (error) {
      warnOnce(
        'account',
        `Desktop sharing: could not tell whose the pipe is (${String(error)}); not connecting`,
      );
      account = 'another';
    }
    if (account === 'ours') {
      tryConnect(name);
    } else if (account === 'none') {
      retrySoon('the listener left before it could be asked');
    } else {
      noPeer('the pipe is held by another Windows account');
    }
  };

  function tryListen(): void {
    if (role === 'closed') {
      return;
    }
    let name: string | undefined;
    try {
      name = pipeName();
    } catch (error) {
      noPeer(`no pipe name: ${String(error)}`);
      return;
    }
    if (!name) {
      noPeer('no pipe name');
      return;
    }
    const target = name;
    const candidate = net.createServer();
    let listening = false;
    candidate.on('error', (error) => {
      if (listening) {
        logger.warn(`Desktop sharing: the listener said ${String(error)}`);
        return;
      }
      if (role === 'closed') {
        return;
      }
      if (errorCode(error) === 'EADDRINUSE') {
        connectIfOurs(target);
      } else {
        noPeer(`listen failed: ${String(error)}`);
      }
    });
    candidate.on('connection', onIncoming);
    try {
      candidate.listen(target, () => {
        listening = true;
        if (role === 'closed') {
          candidate.close();
          return;
        }
        server = candidate;
        currentName = target;
        role = 'server';
        logger.info('Desktop sharing: listening for a peer');
        checkSettled();
      });
    } catch (error) {
      noPeer(`listen failed: ${String(error)}`);
    }
  }

  const closeServer = () => {
    try {
      server?.close();
    } catch {
      // Closed already.
    }
    server = undefined;
  };

  /**
   * Listening on a name the key no longer gives (the key changed): move to
   * the new name, closing the connections still waiting on the old one.
   * False when the name is still ours.
   */
  const followRename = (): boolean => {
    let name: string | undefined;
    try {
      name = pipeName();
    } catch {
      name = undefined;
    }
    if (name === currentName) {
      return false;
    }
    closeServer();
    for (const waiting of pending.splice(0)) {
      hangUp(waiting);
    }
    rounds = 0;
    earlyCloses = 0;
    role = 'starting';
    tryListen();
    return true;
  };

  return {
    start: () => {
      if (started) {
        return;
      }
      started = true;
      tryListen();
    },

    settled: () =>
      new Promise<void>((resolve) => {
        if (isSettled()) {
          resolve();
          return;
        }
        settledWaiters.add(resolve);
      }),

    peer: () => connection?.peer,

    role: () => role,

    send: (message) => {
      const conn = connection;
      if (!conn?.peer || conn.closed || conn.hungUp) {
        return false;
      }
      const checked = lineFor(conn, message);
      if ('why' in checked) {
        warnOnce(
          `send: ${checked.why}`,
          `Desktop sharing: a ${message.type} message not sent (${checked.why})`,
        );
        return false;
      }
      if (!writeLine(conn.socket, checked.line)) {
        congested = true;
      }
      if (message.type === 'state') {
        conn.lastSentState = checked.line;
      }
      return true;
    },

    congested: () => congested,

    onDrain: (listener) => {
      drainListeners.add(listener);
      return () => {
        drainListeners.delete(listener);
      };
    },

    onConnected: (listener) => {
      connectedListeners.add(listener);
      return () => {
        connectedListeners.delete(listener);
      };
    },

    onMessage: (listener) => {
      messageListeners.add(listener);
      return () => {
        messageListeners.delete(listener);
      };
    },

    onDisconnected: (listener) => {
      goneListeners.add(listener);
      return () => {
        goneListeners.delete(listener);
      };
    },

    retry: () => {
      if (
        !started ||
        role === 'closed' ||
        // A listen or connect already on its way: its outcome is the answer.
        role === 'starting' ||
        connection ||
        // A handshake under way; silent connections hold nothing.
        pending.some(midHandshake)
      ) {
        return;
      }
      if (role === 'server') {
        followRename();
        return;
      }
      rounds = 0;
      earlyCloses = 0;
      role = 'starting';
      tryListen();
    },

    drop: (why) => {
      const conn = connection;
      if (conn) {
        logger.warn(`Desktop sharing: hanging up on the peer (${why})`);
        hangUp(conn);
      }
    },

    close: (reason = 'quit') => {
      if (role === 'closed') {
        return;
      }
      role = 'closed';
      closeServer();
      for (const waiting of pending.splice(0)) {
        hangUp(waiting);
      }
      const conn = connection;
      if (conn && !conn.closed) {
        hangUp(conn, conn.peer ? reason : undefined);
      }
      checkSettled();
    },
  };
}
