/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  safeStorage: jest.requireActual('../../utils/sceneStorageCipher')
    .sceneStorageCipher,
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      handlers.set(channel, fn),
    removeHandler: (channel: string) => handlers.delete(channel),
  },
  dialog: { showOpenDialog: jest.fn(), showSaveDialog: jest.fn() },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import type { IAccountConfig } from '../../../common/accountConfig';
import {
  BLOCK_LIST_STALE_AFTER_MS,
  registerMemberSharingIpc,
  type IMemberSharingIpcDeps,
  type TExportOutcome,
  type TImportOutcome,
} from '../../../main/ipc/memberSharing';
import { SCENE_PACKS_STALE_AFTER_MS } from '../../../main/ipc/scenePacks';
import { writeStarterProject } from '../../../main/memberScenes/project';
import {
  createMemberSceneStore,
  memberSceneFingerprint,
  type IMemberSceneStore,
} from '../../../main/memberScenes/store';
import {
  fakeResponse,
  ME,
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
} from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const config: IAccountConfig = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'sb_publishable_test',
  apiUrl: 'https://project.supabase.co/functions/v1',
};

const invoke = <T>(channel: string, ...args: unknown[]) => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return handler({}, ...args) as T;
};

const json = (body: unknown, status = 200) => fakeResponse(status, body);

let root: string;
/** Whether every scene is this account's to play. */
let owned: boolean;
let saveTarget: string | undefined;
let openTarget: string | undefined;
let blockList: string[];
let calls: string[];
let store: IMemberSceneStore;
let announced: number;
let folder: string | undefined;
/** Who is signed in: a computer can be shared. */
let signedInAs: string | undefined;
/** Somebody else signs in while the token is being fetched. */
let switchDuringToken: boolean;
type TRestoreOwnProject = IMemberSharingIpcDeps['restoreOwnProject'];
/** The Studio's answer to an own scene arriving: made a project, or not. */
let restoreOwnProject: jest.MockedFunction<TRestoreOwnProject>;
let warnings: string[];
/** The open project is a FluidEQ scene, opened only to look inside. */
let inspecting: boolean;
/** The server finds most of the scene is one of FluidEQ's own. */
let officialCopy: boolean;

/** The server: signs whatever pack arrives, as the author it is told. */
const fetchImpl = (async (input: string | URL, init?: RequestInit) => {
  const url = String(input);
  calls.push(url.replace(/\?.*$/, ''));
  if (url.endsWith('/sign-member-scene') && officialCopy) {
    return json({ error: 'official_copy' }, 422);
  }
  if (url.endsWith('/sign-member-scene')) {
    const { pack } = JSON.parse(String(init?.body));
    return json({
      envelope: signedEnvelope(
        memberPayload({ author: ME, name: 'Ivan', pack }),
      ),
    });
  }
  if (url.includes('/rest/v1/blocked_scenes')) {
    return json(blockList.map((fingerprint) => ({ fingerprint })));
  }
  if (url.endsWith('/rpc/scene_like_status')) {
    return json([{ likes: '4', liked: true }]);
  }
  return json(null);
}) as unknown as typeof fetch;

const setup = (extra: Partial<IMemberSharingIpcDeps> = {}) => {
  store = createMemberSceneStore({
    userDataDir: path.join(root, 'userData'),
  });
  return registerMemberSharingIpc({
    getMainWindow: () => null,
    userDataDir: path.join(root, 'userData'),
    config,
    session: {
      state: () =>
        signedInAs
          ? { status: 'signed-in', identity: { id: signedInAs } }
          : { status: 'signed-out' },
      accessToken: async () => {
        if (switchDuringToken) {
          signedInAs = SOMEONE;
        }
        return 'token';
      },
    } as never,
    ownership: {
      owns: () => owned,
      subscribe: () => () => undefined,
    },
    store,
    activeFolder: () => folder,
    activeIsInspection: () => inspecting,
    restoreOwnProject,
    announce: () => {
      announced += 1;
    },
    logger: {
      warn: (message) => {
        warnings.push(message);
      },
    },
    dialogImpl: {
      showSaveDialog: (async () => {
        calls.push('save-dialog');
        return saveTarget
          ? { canceled: false, filePath: saveTarget }
          : { canceled: true, filePath: undefined };
      }) as never,
      showOpenDialog: (async () =>
        openTarget
          ? { canceled: false, filePaths: [openTarget] }
          : { canceled: true, filePaths: [] }) as never,
    },
    fetchImpl,
    ...extra,
  });
};

beforeEach(async () => {
  handlers.clear();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-sharing-ipc-'));
  owned = true;
  saveTarget = undefined;
  openTarget = undefined;
  blockList = [];
  calls = [];
  announced = 0;
  signedInAs = ME;
  switchDuringToken = false;
  restoreOwnProject = jest
    .fn<ReturnType<TRestoreOwnProject>, Parameters<TRestoreOwnProject>>()
    .mockResolvedValue('present');
  warnings = [];
  inspecting = false;
  officialCopy = false;
  folder = path.join(root, 'my-scene');
  fs.mkdirSync(folder);
  await writeStarterProject(folder, {
    name: 'My First Scene',
    id: 'my-first-scene',
  });
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('exporting a scene', () => {
  // The control: agreed, signed, written where the member chose.
  it('asks where, then signs, then writes the file', async () => {
    const registration = setup();
    saveTarget = path.join(root, 'northern-lake.json');
    const outcome = await invoke<Promise<TExportOutcome>>('studio-export', 3);
    expect(outcome).toEqual({
      ok: true,
      fileName: 'northern-lake.fluideq-scene.json',
    });
    // Where it goes is asked before anything is signed.
    expect(calls.filter((call) => !call.includes('blocked_scenes'))).toEqual([
      'save-dialog',
      `${config.apiUrl}/sign-member-scene`,
    ]);
    const written = JSON.parse(
      fs.readFileSync(
        path.join(root, 'northern-lake.fluideq-scene.json'),
        'utf8',
      ),
    );
    expect(written).toMatchObject({ schema: 1, algorithm: 'ed25519' });
    // The agreement is remembered, so the next export does not ask again.
    expect(await invoke('studio-terms-agreed')).toBe(3);
    registration.dispose();
  });

  // A shared computer: one account's agreement must not let the next one
  // share without being shown the terms — the app would then tell the server
  // that account agreed.
  it('asks a second account on the same computer, and not the first again', async () => {
    const registration = setup();
    saveTarget = path.join(root, 'northern-lake.json');
    await invoke<Promise<TExportOutcome>>('studio-export', 3);
    expect(await invoke('studio-terms-agreed')).toBe(3);

    signedInAs = SOMEONE;
    expect(await invoke('studio-terms-agreed')).toBe(0);

    signedInAs = ME;
    expect(await invoke('studio-terms-agreed')).toBe(3);
    registration.dispose();
  });

  // The server records the agreement for the token's account; with somebody
  // else signed in by then, which account agreed cannot be told apart.
  it('signs nothing when another account signs in while it starts', async () => {
    const registration = setup();
    saveTarget = path.join(root, 'northern-lake.json');
    switchDuringToken = true;
    expect(await invoke('studio-export', 3)).toEqual({
      ok: false,
      reason: 'signed-out',
    });
    expect(calls).not.toContain(`${config.apiUrl}/sign-member-scene`);
    expect(await invoke('studio-terms-agreed')).toBe(0);
    signedInAs = ME;
    expect(await invoke('studio-terms-agreed')).toBe(0);
    registration.dispose();
  });

  it('signs nothing when the member closes the save dialog', async () => {
    const registration = setup();
    const outcome = await invoke<Promise<TExportOutcome>>('studio-export', 3);
    expect(outcome).toEqual({ ok: false, reason: 'cancelled' });
    expect(calls).not.toContain(`${config.apiUrl}/sign-member-scene`);
    expect(await invoke('studio-terms-agreed')).toBe(0);
    registration.dispose();
  });

  it('refuses while signed out, and without a scene that builds', async () => {
    const registration = setup();
    saveTarget = path.join(root, 'x.json');
    signedInAs = undefined;
    expect(await invoke('studio-export', 3)).toEqual({
      ok: false,
      reason: 'signed-out',
    });
    signedInAs = ME;
    folder = undefined;
    expect(await invoke('studio-export', 3)).toEqual({
      ok: false,
      reason: 'no-build',
    });
    expect(calls).not.toContain('save-dialog');
    registration.dispose();
  });

  it('never exports a FluidEQ scene opened to look inside, and asks nothing first', async () => {
    const registration = setup();
    saveTarget = path.join(root, 'x.json');
    inspecting = true;
    expect(await invoke('studio-export', 3)).toEqual({
      ok: false,
      reason: 'inspect-only',
    });
    expect(calls).toEqual([]);
    // The control: the same folder, not marked, is exported.
    inspecting = false;
    expect(await invoke('studio-export', 3)).toMatchObject({ ok: true });
    registration.dispose();
  });

  it("says so when the server finds the scene is mostly one of FluidEQ's", async () => {
    const registration = setup();
    saveTarget = path.join(root, 'x.json');
    officialCopy = true;
    expect(await invoke('studio-export', 3)).toEqual({
      ok: false,
      reason: 'official-copy',
    });
    expect(fs.existsSync(path.join(root, 'x.fluideq-scene.json'))).toBe(false);
    registration.dispose();
  });
});

describe('opening a scene file', () => {
  const sent = (author: string, name: string | null = 'Mei Tanaka') => {
    const file = path.join(root, `${author}.fluideq-scene.json`);
    fs.writeFileSync(
      file,
      JSON.stringify(signedEnvelope(memberPayload({ author, name }))),
    );
    return file;
  };

  // The control.
  it("keeps another member's scene as theirs, with their name", async () => {
    const registration = setup();
    openTarget = sent(SOMEONE);
    const outcome = await invoke<Promise<TImportOutcome>>(
      'member-scenes-import',
    );
    expect(outcome).toEqual({
      ok: true,
      names: memberPack().names,
      authorName: 'Mei Tanaka',
      own: false,
      // Only a member's own scene is rebuilt into a Studio project.
      restored: false,
    });
    expect(store.list()).toMatchObject([
      { authorId: SOMEONE, own: false, authorName: 'Mei Tanaka' },
    ]);
    expect(announced).toBeGreaterThan(0);
    registration.dispose();
  });

  it('gives a member their own scene back as their own', async () => {
    const registration = setup();
    openTarget = sent(ME, 'Ivan');
    const outcome = await invoke<Promise<TImportOutcome>>(
      'member-scenes-import',
    );
    expect(outcome).toMatchObject({ ok: true, own: true });
    // Kept as the bench's: an export says nothing of what was published.
    expect(store.list()).toMatchObject([
      { authorId: ME, own: true, fromBench: true },
    ]);
    registration.dispose();
  });

  // The Studio edits, publishes and exports only a project folder: an own
  // scene that came back as a look alone could never be changed again.
  it('makes a member’s own scene a Studio project again, and says so', async () => {
    const registration = setup();
    restoreOwnProject.mockResolvedValue('restored');
    openTarget = sent(ME, 'Ivan');
    const outcome = await invoke<Promise<TImportOutcome>>(
      'member-scenes-import',
    );
    expect(outcome).toEqual({
      ok: true,
      names: memberPack().names,
      authorName: 'Ivan',
      own: true,
      restored: true,
    });
    // The pack from the file, not one the page holds.
    expect(restoreOwnProject).toHaveBeenCalledTimes(1);
    expect(restoreOwnProject).toHaveBeenCalledWith(memberPack());
    expect(store.list()).toMatchObject([{ authorId: ME, own: true }]);
    registration.dispose();
  });

  // A project already holding the scene is the member's working copy, and a
  // name no folder can take leaves nothing to open: the look alone arrives.
  it.each(['present', 'invalid', 'taken'] as const)(
    'reports no project made when the Studio answers %s',
    async (answer) => {
      const registration = setup();
      restoreOwnProject.mockResolvedValue(answer);
      openTarget = sent(ME, 'Ivan');
      const outcome = await invoke<Promise<TImportOutcome>>(
        'member-scenes-import',
      );
      expect(outcome).toMatchObject({ ok: true, own: true, restored: false });
      expect(restoreOwnProject).toHaveBeenCalledTimes(1);
      expect(store.list()).toMatchObject([{ authorId: ME, own: true }]);
      registration.dispose();
    },
  );

  it('still brings the look in when the project cannot be written', async () => {
    const registration = setup();
    restoreOwnProject.mockRejectedValue(new Error('disk full'));
    openTarget = sent(ME, 'Ivan');
    const outcome = await invoke<Promise<TImportOutcome>>(
      'member-scenes-import',
    );
    expect(outcome).toEqual({
      ok: true,
      names: memberPack().names,
      authorName: 'Ivan',
      own: true,
      restored: false,
    });
    expect(store.list()).toMatchObject([{ authorId: ME, own: true }]);
    expect(announced).toBeGreaterThan(0);
    expect(warnings).toEqual([expect.stringContaining('disk full')]);
    registration.dispose();
  });

  it("never makes a project of another member's scene", async () => {
    const registration = setup();
    restoreOwnProject.mockResolvedValue('restored');
    openTarget = sent(SOMEONE);
    const outcome = await invoke<Promise<TImportOutcome>>(
      'member-scenes-import',
    );
    expect(outcome).toMatchObject({ ok: true, own: false, restored: false });
    expect(restoreOwnProject).not.toHaveBeenCalled();
    registration.dispose();
  });

  it('asks the block list afresh and keeps a blocked scene out', async () => {
    const registration = setup();
    blockList = [memberSceneFingerprint(SOMEONE, 'neon-city')];
    openTarget = sent(SOMEONE);
    expect(await invoke('member-scenes-import')).toEqual({
      ok: false,
      reason: 'blocked',
    });
    expect(store.list()).toEqual([]);
    registration.dispose();
  });

  /**
   * How long a taken-down scene may go on playing on a machine that already
   * has it.
   *
   * The block list is the answer to a scene that flashes at people, and it
   * used to be asked for on the same four-hour clock as the catalogue of Plus
   * looks — an analogy that reads fine and costs somebody four hours of a
   * scene that was taken down for hurting them. Nothing pinned the number, so
   * nothing objected. Its own clock now, and it must stay well under the
   * catalogue's.
   */
  it('asks for the block list on its own clock, not the catalogue’s', () => {
    expect(BLOCK_LIST_STALE_AFTER_MS).toBeLessThanOrEqual(15 * 60 * 1000);
    expect(BLOCK_LIST_STALE_AFTER_MS * 4).toBeLessThan(
      SCENE_PACKS_STALE_AFTER_MS,
    );
  });

  it('asks again once that long has passed, and not before', async () => {
    let clock = 1_000_000;
    const registration = setup({ now: () => clock });
    const asked = () =>
      calls.filter((url) => url.includes('/rest/v1/blocked_scenes')).length;
    // Registering asks once by itself, and lets go of the promise. Asking
    // outright settles that and marks the list fetched at this instant, so
    // what follows is measured from a known moment rather than racing it.
    await registration.refreshBlocked();
    const first = asked();
    expect(first).toBeGreaterThan(0);

    clock += BLOCK_LIST_STALE_AFTER_MS - 1;
    await registration.refreshIfDue('focus');
    expect(asked()).toBe(first);

    clock += 1;
    await registration.refreshIfDue('focus');
    expect(asked()).toBe(first + 1);
    registration.dispose();
  });

  it('refuses while signed out, before the dialog opens', async () => {
    const registration = setup();
    signedInAs = undefined;
    openTarget = sent(SOMEONE);
    expect(await invoke('member-scenes-import')).toEqual({
      ok: false,
      reason: 'signed-out',
    });
    expect(store.list()).toEqual([]);
    registration.dispose();
  });
});

describe('likes over IPC', () => {
  it("likes another member's scene and answers the server's count", async () => {
    const registration = setup();
    const status = await invoke<Promise<unknown>>(
      'member-scenes-like',
      `member:${SOMEONE}:neon-city`,
      true,
    );
    expect(status).toEqual({ likes: 4, liked: true });
    expect(calls).toContain(
      'https://project.supabase.co/rest/v1/rpc/like_scene',
    );
    registration.dispose();
  });

  it('never sends a like for the member’s own scene, or for nonsense', async () => {
    const registration = setup();
    expect(
      await invoke('member-scenes-like', `member:${ME}:neon-city`, true),
    ).toBeUndefined();
    expect(
      await invoke('member-scenes-like', '../../etc', true),
    ).toBeUndefined();
    expect(
      await invoke('member-scenes-like', `member:${SOMEONE}:neon-city`, 'yes'),
    ).toBeUndefined();
    expect(calls.filter((call) => call.endsWith('/rpc/like_scene'))).toEqual(
      [],
    );
    registration.dispose();
  });
});
