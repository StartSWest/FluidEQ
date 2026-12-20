/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      handlers.set(channel, fn),
    removeHandler: (channel: string) => handlers.delete(channel),
  },
  app: {
    whenReady: () =>
      new Promise<never>(() => {
        // Never ready: launch's own ask is left out, and each test asks
        // when it means to.
      }),
  },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import { createHash } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IAccountConfig } from '../../../common/accountConfig';
import {
  registerPlusReviewIpc,
  type IPlusReviewRegistration,
  type ISceneReviewState,
} from '../../../main/ipc/plusReview';
import { COME_BACK_READ_AFTER_MS } from '../../../main/comeBackReads';
import type { IGalleryAccess } from '../../../main/plus/galleryAccess';
import {
  fakeResponse,
  ME,
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
  webpBytes,
} from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const config = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
} as IAccountConfig;

const invoke = <T>(channel: string, ...args: unknown[]) => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return handler({}, ...args) as Promise<T>;
};

const envelope = signedEnvelope(
  memberPayload({ author: SOMEONE, pack: memberPack({ version: 3 }) }),
);
const SHA = createHash('sha256')
  .update(Buffer.from(envelope.payload, 'base64'))
  .digest('hex');

let signedInAs: string | undefined;
let mine: unknown[];
/** The server failing every read of the submissions. */
let readsFail: boolean;
let calls: Array<{ url: string; body: unknown }>;
let sent: ISceneReviewState[];
let userDataDir: string;
let registration: IPlusReviewRegistration;
/** What storage holds, by path: where the server keeps each file. */
let files: Map<string, () => Response>;
/** A submission's file, in the folder its hash names (server migration 0038). */
const waitingFile = (file: string) =>
  `/storage/v1/object/authenticated/member-scenes/${SOMEONE}/neon-city/review/${SHA}/${file}`;

const fetchImpl = (async (input: string | URL, init?: RequestInit) => {
  const url = String(input);
  calls.push({
    url,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  });
  if (url.endsWith('/rpc/my_scene_submissions')) {
    return readsFail ? fakeResponse(500, null) : fakeResponse(200, mine);
  }
  const stored = files.get(new URL(url).pathname);
  if (stored) {
    return stored();
  }
  return fakeResponse(404, null);
}) as unknown as typeof fetch;

const access: IGalleryAccess = {
  accountId: () => signedInAs,
  entitled: () => signedInAs !== undefined,
  // Plus owns every scene while it lasts (`sceneOwnership.ts`).
  owns: () => signedInAs !== undefined,
  auth: async () =>
    signedInAs ? { config, accessToken: 'token', fetchImpl } : undefined,
};

const register = () =>
  registerPlusReviewIpc({
    getMainWindow: () =>
      ({
        webContents: {
          send: (_channel: string, state: ISceneReviewState) =>
            sent.push(state),
        },
      }) as unknown as Electron.BrowserWindow,
    userDataDir,
    access,
    onAccountChange: () => () => undefined,
  });

const notice = () => invoke<ISceneReviewState>('scene-review-notice');

beforeEach(() => {
  handlers.clear();
  access.authorize = undefined;
  signedInAs = ME;
  mine = [];
  readsFail = false;
  calls = [];
  sent = [];
  files = new Map([
    [
      waitingFile('scene.json'),
      () => fakeResponse(200, JSON.stringify(envelope)),
    ],
    [
      waitingFile('picture.webp'),
      () => fakeResponse(200, webpBytes(64, 1280, 720)),
    ],
  ]);
  userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-review-'));
  registration = register();
});

afterEach(() => {
  registration.dispose();
  fs.rmSync(userDataDir, { recursive: true, force: true });
});
describe('reading submissions', () => {
  it.each(['offline', 'signed-out', 'forbidden', 'server'] as const)(
    'preserves a %s authorization failure for the creator page',
    async (reason) => {
      access.authorize = async () => ({ ok: false, reason });
      expect(await invoke('plus-my-submissions')).toEqual({
        ok: false,
        reason,
      });
    },
  );
});

describe('a maker told what became of their scene', () => {
  it('says it is in the gallery', async () => {
    mine = [
      {
        scene_id: 'lake',
        version: 2,
        category: 'water',
        names: { en: 'Lake' },
        swatch: ['#0a1020', '#ffb347'],
        state: 'approved',
        submitted_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        decided_at: new Date().toISOString(),
        first_version: 2,
      },
    ];
    await registration.refreshIfDue('launch');
    const state = await notice();
    expect(state.notice).toMatchObject({ kind: 'approved', sceneId: 'lake' });
  });
});

describe('the picture that waits', () => {
  it('shows the picture from the folder the hash names, and asks nothing without one', async () => {
    const url = await invoke<string | undefined>(
      'plus-review-picture',
      SOMEONE,
      'neon-city',
      SHA,
    );
    expect(url).toMatch(/^data:image\/webp;base64,/);
    calls = [];
    await expect(
      invoke('plus-review-picture', SOMEONE, 'neon-city', 'not-a-hash'),
    ).resolves.toBeUndefined();
    expect(calls).toHaveLength(0);
  });
});

describe('a decision heard the moment it is made', () => {
  const row = (state: 'pending' | 'rejected' | 'approved', version = 3) => ({
    scene_id: 'lake',
    version,
    category: 'water',
    names: { en: 'Lake' },
    swatch: ['#0a1020', '#ffb347'],
    state,
    submitted_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    ...(state === 'pending' ? {} : { decided_at: new Date().toISOString() }),
    ...(state === 'rejected'
      ? { reason: 'flashing', reason_note: 'Slow the white flash down.' }
      : {}),
  });

  const withPush = () => {
    registration.dispose();
    let decided: (() => void) | undefined;
    const push = { watch: jest.fn(), stop: jest.fn() };
    registration = registerPlusReviewIpc({
      getMainWindow: () =>
        ({
          webContents: {
            send: (_channel: string, state: ISceneReviewState) =>
              sent.push(state),
          },
        }) as unknown as Electron.BrowserWindow,
      userDataDir,
      access,
      onAccountChange: () => () => undefined,
      createReviewPush: (onDecided) => {
        decided = onDecided;
        return push;
      },
    });
    return { push, decide: () => decided?.() };
  };

  // Ivan, 2026-11-11: "I just rejected a scene and I don't see the user got
  // the rejected notification". The app asked only when somebody came back
  // to its window; the server now says so on the maker's own topic (0102).
  it('listens while a scene waits, reads at once when told, and stops once answered', async () => {
    const { push, decide } = withPush();
    mine = [row('pending')];
    await registration.refreshIfDue('launch');
    expect(push.watch).toHaveBeenCalled();
    expect((await notice()).notice).toBeNull();

    mine = [row('rejected')];
    decide();
    // The read the decision asked for, then the notice from it.
    await registration.refreshIfDue('settle');
    const state = await notice();
    expect(state.notice).toMatchObject({
      kind: 'rejected',
      sceneId: 'lake',
      reason: 'flashing',
      reasonNotes: { en: 'Slow the white flash down.' },
    });
    expect(push.stop).toHaveBeenCalled();
  });

  it('opens no socket for an account with nothing waiting', async () => {
    const { push } = withPush();
    mine = [row('approved')];
    await registration.refreshIfDue('launch');
    expect(push.watch).not.toHaveBeenCalled();
  });

  // The server's approval with a suggestion (`approval_notes`), from the
  // list the server sends to the standing and the corner notice the window
  // draws; one the app cannot read is no suggestion, never a failed read.
  const tellApproval = async (approvalNotes: unknown) => {
    mine = [
      {
        ...row('approved'),
        ...(approvalNotes === undefined
          ? {}
          : { approval_notes: approvalNotes }),
      },
    ];
    await registration.refreshIfDue('launch');
    return notice();
  };

  it('tells an approval with its suggestion, and keeps it beside the scene', async () => {
    const suggestion = { en: 'A brighter flash at the drop.' };
    const state = await tellApproval(suggestion);
    expect(state.notice).toMatchObject({
      kind: 'approved',
      sceneId: 'lake',
      suggestion,
    });
    expect(state.standings).toEqual({
      lake: expect.objectContaining({
        kind: 'approved',
        version: 3,
        suggestion,
      }),
    });
  });

  it.each([
    ['no suggestion', null],
    ['a server before it', undefined],
    ['a suggestion it cannot read', { en: 'x'.repeat(1001) }],
    ['a suggestion that is not notes', 'A brighter flash.'],
  ])('tells an approval with %s, and no suggestion', async (_label, notes) => {
    const state = await tellApproval(notes);
    expect(state.notice).toMatchObject({ kind: 'approved', sceneId: 'lake' });
    expect(state.notice).not.toHaveProperty('suggestion');
    expect(state.standings).toEqual({});
  });

  it('says where each scene stands, the newest sent deciding', async () => {
    mine = [row('rejected', 3)];
    await registration.refreshIfDue('launch');
    expect((await notice()).standings).toEqual({
      lake: expect.objectContaining({ kind: 'rejected', version: 3 }),
    });
    // Sent again: waiting, the refusal no longer stands.
    mine = [row('pending', 4), row('rejected', 3)];
    await registration.refreshNow();
    expect((await notice()).standings).toEqual({
      lake: expect.objectContaining({ kind: 'pending', version: 4 }),
    });
  });
});

// Every focus of the window is a come-back. With nothing of this account's
// waiting there is no decision to hear, and these reads were most of a
// server over its download allowance (2026-12-16).
describe('how soon a come-back asks again', () => {
  const START = Date.parse('2026-12-17T12:00:00Z');
  const reads = () =>
    calls.filter(({ url }) => url.endsWith('/rpc/my_scene_submissions')).length;
  const at = (ms: number) => jest.spyOn(Date, 'now').mockReturnValue(ms);
  const pending = {
    scene_id: 'lake',
    version: 1,
    category: 'water',
    names: { en: 'Lake' },
    swatch: ['#0a1020', '#ffb347'],
    state: 'pending',
    submitted_at: new Date(START - 60 * 60 * 1000).toISOString(),
  };
  afterEach(() => jest.restoreAllMocks());

  it('with nothing waiting: not for four hours', async () => {
    at(START);
    await registration.refreshIfDue('launch');
    expect(reads()).toBe(1);
    at(START + 2 * 60 * 1000);
    await registration.refreshIfDue('window focused');
    at(START + COME_BACK_READ_AFTER_MS - 1);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(1);
    at(START + COME_BACK_READ_AFTER_MS);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(2);
    // Something done on purpose still asks at once.
    await registration.refreshNow();
    expect(reads()).toBe(3);
  });

  it('with a scene waiting: a minute later, as before', async () => {
    mine = [pending];
    at(START);
    await registration.refreshIfDue('launch');
    at(START + 30 * 1000);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(1);
    at(START + 2 * 60 * 1000);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(2);
  });

  it('after a read that failed: a minute later, until one is answered', async () => {
    readsFail = true;
    at(START);
    await registration.refreshIfDue('launch');
    readsFail = false;
    at(START + 2 * 60 * 1000);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(2);
    // The control: that one was answered, with nothing waiting.
    at(START + 4 * 60 * 1000);
    await registration.refreshIfDue('window focused');
    expect(reads()).toBe(2);
  });
});
