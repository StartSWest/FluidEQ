/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IAccountConfig } from '../../../common/accountConfig';
import { registerSceneAnnouncementsIpc } from '../../../main/ipc/sceneAnnouncements';
import { fakeResponse } from '../../utils/memberSceneFixtures';

// The news feed is asked for on main's account events — launch, every
// account change, the come-back signal — and on nothing the window does by
// itself: the window's own read is answered from main's copy.

const handlers = new Map<string, (...args: unknown[]) => unknown>();
let launch = () => {};
jest.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(name, handler),
    removeHandler: (name: string) => handlers.delete(name),
  },
  app: {
    whenReady: () =>
      new Promise<void>((resolve) => {
        launch = resolve;
      }),
  },
}));

const mockConfig: IAccountConfig = {
  supabaseUrl: 'https://news.example.invalid',
  supabaseAnonKey: 'sb_publishable_fixture',
  apiUrl: 'https://news.example.invalid/functions/v1',
};
const config = mockConfig;
// A signed-out read goes to the built-in address, which a checkout without
// its `.env` leaves empty: the request would fail before reaching `fetch`.
jest.mock('../../../common/accountConfig', () => ({
  ...jest.requireActual('../../../common/accountConfig'),
  get ACCOUNT_CONFIG() {
    return mockConfig;
  },
}));
const network = jest.fn(
  async (_input: Parameters<typeof fetch>[0], _init?: RequestInit) =>
    fakeResponse(200, []),
);
const newsCalls = () =>
  network.mock.calls.filter(([input]) =>
    String(input).endsWith('/rpc/current_app_news'),
  ).length;
let account: string | undefined;
let directory: string;
let dispose = () => {};
let accountChanged = () => {};
const access = {
  accountId: () => account,
  entitled: () => false,
  owns: () => false,
  auth: async () =>
    account
      ? { config, accessToken: `fixture-${account}`, fetchImpl: network }
      : undefined,
};
const windowRead = async (renew?: boolean) => {
  const handler = handlers.get('app-news');
  if (!handler) {
    throw new Error('Missing handler app-news');
  }
  return handler({}, renew);
};
let asked = () => {};
/** Resolves when the feed is next asked for: the event, never a wait. */
const newsAsked = () =>
  new Promise<void>((resolve) => {
    asked = resolve;
  });
const originalFetch = globalThis.fetch;

beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-news-events-'));
  network.mockReset();
  network.mockImplementation(async (input) => {
    if (String(input).endsWith('/rpc/current_app_news')) {
      asked();
    }
    return fakeResponse(200, []);
  });
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    writable: true,
    value: network,
  });
  account = undefined;
  const service = registerSceneAnnouncementsIpc({
    getMainWindow: () => null,
    userDataDir: directory,
    access,
    onAccountChange: (listener) => {
      accountChanged = listener;
      return () => {
        accountChanged = () => {};
      };
    },
  });
  dispose = service.dispose;
});
afterEach(() => {
  dispose();
  handlers.clear();
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    writable: true,
    value: originalFetch,
  });
  if (
    !path
      .resolve(directory)
      .startsWith(path.join(os.tmpdir(), 'fluideq-news-events-'))
  ) {
    throw new Error('Unexpected fixture directory');
  }
  fs.rmSync(directory, { recursive: true, force: true });
});

it('asks once at launch and once per account change, never for a window read', async () => {
  // Nothing before the app is ready: the stored session cannot be read yet.
  expect(newsCalls()).toBe(0);
  let next = newsAsked();
  launch();
  await next;
  expect(newsCalls()).toBe(1);

  // What the window does on every focus now: read main's copy.
  for (let turn = 0; turn < 25; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- reads in the order a window makes them
    await windowRead(false);
    // eslint-disable-next-line no-await-in-loop -- as above
    await windowRead();
  }
  expect(newsCalls()).toBe(1);

  account = 'A';
  next = newsAsked();
  accountChanged();
  await next;
  expect(newsCalls()).toBe(2);

  account = undefined;
  next = newsAsked();
  accountChanged();
  await next;
  expect(newsCalls()).toBe(3);

  // Positive control: a renewing read — what every focus used to send — is
  // counted here, so the zero above is the window asking nothing.
  await windowRead(true);
  expect(newsCalls()).toBe(4);
});
