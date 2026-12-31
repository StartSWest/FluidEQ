/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IAccountConfig } from '../../../common/accountConfig';
import type { IAccountState } from '../../../main/account/session';
import {
  CATALOG_ON_EVENT_MS,
  createSceneCatalog,
} from '../../../main/plus/sceneCatalog';
import {
  createServerListings,
  type IServerListings,
} from '../../../main/plus/serverListings';

const CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
} as unknown as IAccountConfig;

class FakeSocket extends EventTarget {
  close(code = 1000) {
    this.dispatchEvent(Object.assign(new Event('close'), { code }));
  }

  says(word: unknown) {
    this.dispatchEvent(
      Object.assign(new Event('message'), { data: JSON.stringify(word) }),
    );
  }
}

const settled = async () => {
  for (let step = 0; step < 30; step += 1) {
    // eslint-disable-next-line no-await-in-loop -- one microtask per step
    await Promise.resolve();
  }
};

const setUp = (isConfigured = true) => {
  const at = {
    account: { identity: { id: 'me' } } as unknown as IAccountState,
    looks: 1 as number | undefined,
    looksOnServer: 1,
    isServerUp: true,
    isGalleryUp: true,
  };
  const sockets: FakeSocket[] = [];
  const asked: string[] = [];
  let identityChanged: () => void = () => undefined;
  const listings: IServerListings = createServerListings({
    isConfigured,
    session: { state: () => at.account },
    auth: async () => ({
      config: CONFIG,
      accessToken: 'token',
      fetchImpl: (async () =>
        Response.json({
          url: 'wss://line.test',
          ticket: 't',
          expiresIn: 86_400,
        })) as unknown as typeof fetch,
    }),
    isWindowShown: () => true,
    onIdentityChange: (listener) => {
      identityChanged = listener;
      return () => undefined;
    },
    looks: {
      held: () => at.looks,
      ask: async () => {
        asked.push('looks');
        if (at.isServerUp) {
          at.looks = at.looksOnServer;
        }
        return at.isServerUp;
      },
      refreshIfDue: async () => {
        asked.push('looks by age');
      },
    },
    gallery: {
      renew: async () => {
        asked.push('gallery');
        return at.isGalleryUp;
      },
    },
    createSocket: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
  });
  return {
    at,
    listings,
    sockets,
    asked,
    identityChanged: () => identityChanged(),
  };
};

describe('the server’s lists', () => {
  it('are told by the line, each once the word about it has been answered', async () => {
    const { at, listings, sockets, asked } = setUp();
    await listings.refreshIfDue('window shown');
    await settled();
    expect(listings.isTold('looks')).toBe(false);

    sockets[0].says({ looks: 1 });
    await settled();
    // Not named yet, so nothing is known of it.
    expect(listings.isTold('gallery')).toBe(false);
    sockets[0].says({ looks: 1, gallery: 'g1' });
    await settled();
    expect(asked).toEqual(['looks by age', 'gallery']);
    expect(listings.isTold('looks')).toBe(true);
    expect(listings.isTold('gallery')).toBe(true);

    asked.length = 0;
    at.looksOnServer = 2;
    sockets[0].says({ looks: 2, gallery: 'g1', scenes: 9 });
    await settled();
    expect(asked).toEqual(['looks']);
    expect(at.looks).toBe(2);
  });

  it('go by their age again while a change could not be had, and with no line', async () => {
    const { at, listings, sockets } = setUp();
    await listings.refreshIfDue('window shown');
    await settled();
    at.isServerUp = false;
    at.isGalleryUp = false;
    sockets[0].says({ looks: 2, gallery: 'g1' });
    await settled();
    expect(listings.isTold('looks')).toBe(false);
    expect(listings.isTold('gallery')).toBe(false);

    at.isServerUp = true;
    at.isGalleryUp = true;
    at.looksOnServer = 2;
    sockets[0].says({ looks: 2, gallery: 'g1' });
    await settled();
    expect(listings.isTold('looks')).toBe(true);
    listings.windowHidden();
    expect(listings.isTold('looks')).toBe(false);
  });

  it('are asked about again for another account', async () => {
    const { at, listings, sockets, asked, identityChanged } = setUp();
    await listings.refreshIfDue('window shown');
    await settled();
    sockets[0].says({ looks: 1 });
    await settled();
    at.account = { identity: { id: 'another' } } as unknown as IAccountState;
    at.looks = undefined;
    identityChanged();
    await settled();
    expect(listings.isTold('looks')).toBe(false);
    asked.length = 0;
    sockets[1].says({ looks: 1 });
    await settled();
    expect(asked).toEqual(['looks']);
  });

  it('ask nothing in a build with no server', async () => {
    const { listings, sockets, asked, identityChanged } = setUp(false);
    await listings.refreshIfDue('window shown');
    identityChanged();
    await settled();
    expect(sockets).toEqual([]);
    expect(asked).toEqual([]);
  });
});

describe('the gallery’s file with the line open', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-catalog-'));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('is asked for by the word alone, and by its age without it', async () => {
    const at = { isTold: false, now: 0, answer: 200, asked: 0 };
    const catalog = createSceneCatalog({
      dir,
      now: () => at.now,
      isTold: () => at.isTold,
      fetchImpl: (async () => {
        at.asked += 1;
        if (at.answer !== 200) {
          return new Response(null, { status: at.answer });
        }
        return Response.json(
          { format: 1, version: 1, scenes: [] },
          { headers: { etag: `"${'a'.repeat(64)}"` } },
        );
      }) as unknown as typeof fetch,
    });
    expect(await catalog.renew()).toBe(true);
    at.isTold = true;
    at.now += CATALOG_ON_EVENT_MS;
    await catalog.revalidate(CATALOG_ON_EVENT_MS);
    expect(at.asked).toBe(1);
    at.answer = 304;
    expect(await catalog.renew()).toBe(true);
    at.answer = 503;
    expect(await catalog.renew()).toBe(false);
    expect(at.asked).toBe(3);

    // The control: the same event with nobody telling.
    at.isTold = false;
    at.now += CATALOG_ON_EVENT_MS;
    await catalog.revalidate(CATALOG_ON_EVENT_MS);
    expect(at.asked).toBe(4);
  });

  it('is asked for again when the word comes with a question under way', async () => {
    const releases: ((response: Response) => void)[] = [];
    const catalog = createSceneCatalog({
      dir,
      fetchImpl: (() =>
        new Promise<Response>((resolve) => {
          releases.push(resolve);
        })) as unknown as typeof fetch,
    });
    const before = catalog.revalidate(0);
    const after = catalog.renew();
    await settled();
    expect(releases).toHaveLength(1);
    releases[0](new Response(null, { status: 304 }));
    await before;
    await settled();
    expect(releases).toHaveLength(2);
    releases[1](new Response(null, { status: 304 }));
    expect(await after).toBe(true);
  });
});
