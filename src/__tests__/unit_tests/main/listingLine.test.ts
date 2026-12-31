/** @jest-environment node */

/**
 * The line by which the server says that something is new. The first cases
 * talk to a real WebSocket server on this computer, by the socket FluidEQ
 * uses; the rest play the server by hand, for what only goes wrong.
 */

import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import { once } from 'events';
import { WebSocketServer, type WebSocket as TServerSocket } from 'ws';
import type { IAccountConfig } from '../../../common/accountConfig';
import type { IAccountState } from '../../../main/account/session';
import {
  createListingLine,
  LINE_BELIEVED_MS,
  LINE_OFF,
  MAX_REOPENS,
  openSocket,
  type IListingLine,
  type IListingWord,
} from '../../../main/plus/listingLine';

const CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  apiUrl: 'https://example.supabase.co/functions/v1',
} as unknown as IAccountConfig;

const signedIn = (id: string): IAccountState =>
  ({ status: 'signed-in', identity: { id } }) as unknown as IAccountState;
const signedOut = { status: 'signed-out' } as unknown as IAccountState;

/** A socket the test plays the server for. */
class FakeSocket extends EventTarget {
  isClosed = false;

  constructor(
    readonly url: string,
    readonly headers: Record<string, string>,
  ) {
    super();
  }

  close(code = 1000) {
    if (!this.isClosed) {
      this.isClosed = true;
      this.dispatchEvent(Object.assign(new Event('close'), { code }));
    }
  }

  says(word: unknown) {
    this.dispatchEvent(
      Object.assign(new Event('message'), {
        data: typeof word === 'string' ? word : JSON.stringify(word),
      }),
    );
  }
}

const settled = async () => {
  for (let step = 0; step < 20; step += 1) {
    // eslint-disable-next-line no-await-in-loop -- one microtask per step
    await Promise.resolve();
  }
};

const setUp = (
  createSocket?: (url: string, headers: Record<string, string>) => WebSocket,
) => {
  const at = {
    account: signedIn('me') as IAccountState,
    shown: true,
    now: 1_000_000,
    answer: async (): Promise<Response> =>
      Response.json({
        url: 'wss://line.test/room',
        ticket: 'first',
        expiresIn: 86_400,
      }),
  };
  const sockets: FakeSocket[] = [];
  const words: IListingWord[] = [];
  const asked: { url: string; token: string }[] = [];
  const line = createListingLine({
    session: { state: () => at.account },
    auth: async () => ({
      config: CONFIG,
      accessToken: `token of ${at.account.identity?.id}`,
      fetchImpl: (async (url: string, init: RequestInit) => {
        asked.push({
          url,
          token: new Headers(init.headers).get('authorization') ?? '',
        });
        return at.answer();
      }) as unknown as typeof fetch,
    }),
    isWindowShown: () => at.shown,
    onWord: (word) => words.push(word),
    createSocket:
      createSocket ??
      ((url, headers) => {
        const socket = new FakeSocket(url, headers);
        sockets.push(socket);
        return socket as unknown as WebSocket;
      }),
    now: () => at.now,
  });
  return { at, line, sockets, words, asked };
};

describe('the line, with a real server', () => {
  let server: Server;
  let room: WebSocketServer;
  let line: IListingLine | undefined;

  beforeEach(async () => {
    server = createServer();
    room = new WebSocketServer({ server });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
  });

  afterEach(async () => {
    line?.close();
    room.clients.forEach((client) => client.terminate());
    room.close();
    server.close();
    await once(server, 'close');
  });

  it('brings the ticket in its header, hears each word and says nothing itself', async () => {
    const { port } = server.address() as AddressInfo;
    const heard: string[] = [];
    let wordCame: () => void = () => undefined;
    const nextWord = () =>
      new Promise<void>((resolve) => {
        wordCame = resolve;
      });
    const made = setUp((url, headers) =>
      openSocket(
        url.replace('wss://line.test', `ws://127.0.0.1:${port}`),
        headers,
      ),
    );
    const push = made.words.push.bind(made.words);
    made.words.push = (...word) => {
      const length = push(...word);
      wordCame();
      return length;
    };
    line = made.line;

    const opened = once(room, 'connection');
    line.comeBack();
    const [theirs, request] = (await opened) as [
      TServerSocket,
      { url: string; headers: Record<string, string> },
    ];
    theirs.on('message', (data) => heard.push(String(data)));
    expect(request.headers['x-listing-ticket']).toBe('first');
    expect(request.url).toBe('/room');
    expect(JSON.stringify(request.headers)).not.toContain('token of');
    expect(line.isLive()).toBe(false);

    let came = nextWord();
    theirs.send('{"looks":412,"scenes":77,"gallery":"g","later":1}');
    await came;
    expect(line.isLive()).toBe(true);
    came = nextWord();
    theirs.send('{"looks":413}');
    await came;
    expect([...made.words]).toEqual([
      { looks: 412, gallery: 'g' },
      { looks: 413 },
    ]);

    const closed = once(theirs, 'close');
    line.close();
    await closed;
    expect(heard).toEqual([]);
  });
});

describe('the line', () => {
  it('asks for a ticket once, with the account’s token, and reopens by the server’s next one', async () => {
    const { line, sockets, asked } = setUp();
    line.comeBack();
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(1);
    expect(asked).toEqual([
      {
        url: 'https://example.supabase.co/rest/v1/rpc/listing_line',
        token: 'Bearer token of me',
      },
    ]);
    sockets[0].says({ looks: 1, again: 'second', againFor: 86_400 });
    sockets[0].close(1006);
    await settled();
    expect(sockets).toHaveLength(2);
    expect(sockets[1].headers).toEqual({ 'x-listing-ticket': 'second' });
    expect(line.isLive()).toBe(false);
    expect(asked).toHaveLength(1);
  });

  it('does not reopen without end, and is allowed again when somebody comes back', async () => {
    const { line, sockets } = setUp();
    line.comeBack();
    for (let drop = 0; drop <= MAX_REOPENS; drop += 1) {
      // eslint-disable-next-line no-await-in-loop -- one drop after another
      await settled();
      sockets[drop].says({ looks: 1, again: `t${drop}`, againFor: 86_400 });
      sockets[drop].close(1006);
    }
    await settled();
    expect(sockets).toHaveLength(MAX_REOPENS + 1);
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(MAX_REOPENS + 2);
  });

  it('leaves one that never opened for the next time somebody comes back', async () => {
    const { at, line, sockets, asked } = setUp();
    line.comeBack();
    await settled();
    sockets[0].close(1006);
    await settled();
    expect(sockets).toHaveLength(1);
    // Its ticket is spent, and the server is not asked at every focus.
    line.comeBack();
    await settled();
    expect(asked).toHaveLength(1);
    at.now += LINE_BELIEVED_MS;
    line.comeBack();
    await settled();
    expect(asked).toHaveLength(2);
    expect(sockets).toHaveLength(2);
  });

  it('stays closed when told there are none, until somebody comes back later', async () => {
    const { at, line, sockets } = setUp();
    line.comeBack();
    await settled();
    sockets[0].says({ looks: 1, again: 'second', againFor: 86_400 });
    sockets[0].close(LINE_OFF);
    await settled();
    expect(line.isLive()).toBe(false);
    expect(sockets).toHaveLength(1);
    at.now += LINE_BELIEVED_MS;
    line.comeBack();
    await settled();
    // A new ticket, not the one the closed line gave.
    expect(sockets[1].headers).toEqual({ 'x-listing-ticket': 'first' });
  });

  it.each([
    ['a server without it', async () => new Response('{}', { status: 404 })],
    ['none for now', async () => Response.json(null)],
    ['a server over its limit', async () => new Response('', { status: 402 })],
    [
      'an address that is not safe',
      async () =>
        Response.json({ url: 'ws://line.test', ticket: 't', expiresIn: 9 }),
    ],
  ])('opens nothing for %s', async (_name, answer) => {
    const { at, line, sockets, asked } = setUp();
    at.answer = answer;
    line.comeBack();
    await settled();
    line.comeBack();
    await settled();
    expect(sockets).toEqual([]);
    expect(asked).toHaveLength(1);
    expect(line.isLive()).toBe(false);
  });

  it('asks again at once after having been offline', async () => {
    const { at, line, sockets } = setUp();
    const { answer } = at;
    at.answer = () => Promise.reject(new TypeError('fetch failed'));
    line.comeBack();
    await settled();
    expect(sockets).toEqual([]);
    at.answer = answer;
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(1);
  });

  it('is not held in the tray nor for nobody', async () => {
    const { at, line, sockets } = setUp();
    at.shown = false;
    line.comeBack();
    await settled();
    expect(sockets).toEqual([]);
    at.shown = true;
    line.comeBack();
    await settled();
    sockets[0].says({ looks: 1, again: 'second', againFor: 86_400 });
    line.close();
    await settled();
    expect(sockets[0].isClosed).toBe(true);
    expect(sockets).toHaveLength(1);
    at.account = signedOut;
    line.identityChanged();
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(1);
  });

  it('gives another account a line of its own, never by the first one’s ticket', async () => {
    const { at, line, sockets, asked } = setUp();
    line.comeBack();
    await settled();
    sockets[0].says({ looks: 1, again: 'mine', againFor: 86_400 });
    at.account = signedIn('another');
    line.identityChanged();
    await settled();
    expect(sockets[0].isClosed).toBe(true);
    expect(sockets[1].headers).toEqual({ 'x-listing-ticket': 'first' });
    expect(asked[1].token).toBe('Bearer token of another');
  });

  it('does not believe a long silent line, and keeps it until the new one speaks', async () => {
    const { at, line, sockets, words } = setUp();
    line.comeBack();
    await settled();
    sockets[0].says({ looks: 1, again: 'second', againFor: 86_400 });
    at.now += LINE_BELIEVED_MS - 1;
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(1);

    at.now += 1;
    line.comeBack();
    await settled();
    expect(sockets).toHaveLength(2);
    expect(line.isLive()).toBe(true);
    expect(sockets[0].isClosed).toBe(false);
    sockets[1].says({ looks: 2, again: 'third', againFor: 86_400 });
    expect(sockets[0].isClosed).toBe(true);
    expect(line.isLive()).toBe(true);
    expect(words).toEqual([{ looks: 1 }, { looks: 2 }]);
    await settled();
    expect(sockets).toHaveLength(2);
  });

  it('says it is not live once the new one cannot be had either', async () => {
    const { at, line, sockets } = setUp();
    line.comeBack();
    await settled();
    sockets[0].says({ looks: 1, again: 'second', againFor: 86_400 });
    at.now += LINE_BELIEVED_MS;
    line.comeBack();
    await settled();
    sockets[1].close(1006);
    await settled();
    expect(line.isLive()).toBe(false);
    expect(sockets).toHaveLength(2);
  });

  it('takes no word that is not one', async () => {
    const { line, sockets, words } = setUp();
    line.comeBack();
    await settled();
    sockets[0].says('not json');
    sockets[0].says('[1]');
    sockets[0].says('x'.repeat(5_000));
    expect(line.isLive()).toBe(false);
    sockets[0].says({ looks: 'many', gallery: 'g' });
    expect(words).toEqual([{ gallery: 'g' }]);
  });
});
