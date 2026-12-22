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
import type { BrowserWindow } from 'electron';

const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  safeStorage: jest.requireActual('../../utils/sceneStorageCipher')
    .sceneStorageCipher,
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      handlers.set(channel, fn),
    removeHandler: (channel: string) => handlers.delete(channel),
  },
  dialog: { showOpenDialog: jest.fn() },
  shell: { openPath: jest.fn() },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import { memberLookId } from '../../../common/memberScenes';
import {
  registerMemberScenesIpc,
  type ILinkFolderResult,
  type IMemberScenesListing,
  type IStudioState,
  type TAddOutcome,
  type TNewProjectResult,
} from '../../../main/ipc/memberScenes';
import {
  readProject,
  writeStarterProject,
} from '../../../main/memberScenes/project';
import type { IScenePack } from '../../../common/scenePacks';
import { assembleFragmentSource } from '../../../common/sceneUniformContract';
import { memberPack } from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const ME = '4f1c2b9e-8d3a-4e7b-9c11-2a6f0d5e7b30';
const SOMEONE = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';

const invoke = <T>(channel: string, ...args: unknown[]) => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return handler({}, ...args) as T;
};

let root: string;
/** Who is signed in, and whether every scene is theirs to play. */
let me: string | undefined;
let owned: boolean;
let listeners: Array<() => void>;
let chosen: string | undefined;
/** Where the last folder dialog opened. */
let dialogOpenedAt: string | undefined;
let sent: Array<[string, unknown]>;
/** Tests waiting on the next message sent to the window on a channel. */
let awaitingSend: Array<{
  channel: string;
  resolve: (value: unknown) => void;
}>;

/** The first message sent on `channel`, already sent or when it is. */
const sentOn = (channel: string) => {
  const found = sent.find(([name]) => name === channel);
  return found
    ? Promise.resolve(found[1])
    : new Promise<unknown>((resolve) => {
        awaitingSend.push({ channel, resolve });
      });
};

const setup = (
  over: Partial<Parameters<typeof registerMemberScenesIpc>[0]> = {},
) => {
  const window = {
    webContents: {
      send: (channel: string, value: unknown) => {
        sent.push([channel, value]);
        awaitingSend = awaitingSend.filter((waiting) => {
          if (waiting.channel !== channel) {
            return true;
          }
          waiting.resolve(value);
          return false;
        });
      },
    },
  } as unknown as BrowserWindow;
  return registerMemberScenesIpc({
    getMainWindow: () => window,
    userDataDir: path.join(root, 'userData'),
    documentsDir: path.join(root, 'Documents'),
    session: {
      state: () =>
        me
          ? { status: 'signed-in', identity: { id: me } }
          : { status: 'signed-out' },
    } as never,
    ownership: {
      owns: () => owned,
      subscribe: (listener: () => void) => {
        listeners.push(listener);
        return () => undefined;
      },
    },
    dialogImpl: {
      showOpenDialog: (async (_window: unknown, options: unknown) => {
        dialogOpenedAt = (options as { defaultPath?: string }).defaultPath;
        return chosen
          ? { canceled: false, filePaths: [chosen] }
          : { canceled: true, filePaths: [] };
      }) as never,
    },
    openPath: async () => '',
    ...over,
  });
};

/** A buy, a publication, Plus or the account changed what plays. */
const ownershipChanged = () => listeners.forEach((listener) => listener());

beforeEach(() => {
  handlers.clear();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-studio-ipc-'));
  me = ME;
  owned = true;
  listeners = [];
  chosen = undefined;
  dialogOpenedAt = undefined;
  sent = [];
  awaitingSend = [];
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/** "Open a folder…", answered with the list as it is after. */
const link = async () =>
  (await invoke<Promise<ILinkFolderResult>>('studio-link-folder')).state;

const project = async () => {
  const folder = path.join(root, 'my-scene');
  fs.mkdirSync(folder);
  await writeStarterProject(folder, {
    name: 'My First Scene',
    id: 'my-first-scene',
  });
  return folder;
};

describe('member scenes over IPC', () => {
  // The control: a member links a folder, adds it, and can draw it.
  it('links a folder, adds the scene, and loads it back', async () => {
    const registration = setup();
    chosen = await project();
    await invoke<Promise<IStudioState>>('studio-open');
    const state = await link();
    expect(state.projects.map((entry) => entry.folderName)).toEqual([
      'my-scene',
    ]);
    expect(state.activeId).toBe(state.projects[0]?.id);
    const added = await invoke<Promise<TAddOutcome>>('studio-add-to-looks');
    expect(added).toMatchObject({
      ok: true,
      updated: false,
      scene: { packId: 'my-first-scene' },
    });
    // Pressed again, the same look is brought up to date and said to be.
    expect(
      await invoke<Promise<TAddOutcome>>('studio-add-to-looks'),
    ).toMatchObject({ ok: true, updated: true });
    const listing = invoke<IMemberScenesListing>('member-scenes-list');
    expect(listing.scenes.map((scene) => scene.packId)).toEqual([
      'my-first-scene',
    ]);
    const { lookId } = listing.scenes[0];
    expect(invoke('member-scenes-load', lookId)).toMatchObject({
      id: 'my-first-scene',
    });
    registration.dispose();
  });

  // Ivan, 2026-10-21: "no need to publish to run on grahp" - a maker tries a
  // scene on the graph until it is done, and publishes to earn from it.
  it("adds the member's own scene to the looks before it is published", async () => {
    const registration = setup();
    chosen = await project();
    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    // The store says nothing of this scene being out.
    owned = false;
    ownershipChanged();
    expect(
      await invoke<Promise<TAddOutcome>>('studio-add-to-looks'),
    ).toMatchObject({ ok: true, scene: { packId: 'my-first-scene' } });
    registration.dispose();
  });

  // Ivan, 2026-11-28: "add to my looks of non published scene is not
  // working". What the Studio keeps is the bench, which the looks list in
  // place of FluidEQ's own row for its publisher; what a publication keeps
  // is the published scene, which they do not.
  it('keeps the Studio’s copy as the bench’s, and a publication’s as published', async () => {
    const registration = setup();
    chosen = await project();
    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    expect(
      await invoke<Promise<TAddOutcome>>('studio-add-to-looks'),
    ).toMatchObject({ ok: true, scene: { fromBench: true } });
    expect(
      invoke<IMemberScenesListing>('member-scenes-list').scenes.map((scene) => [
        scene.packId,
        scene.fromBench,
      ]),
    ).toEqual([['my-first-scene', true]]);

    registration.keepPublished(ME, memberPack({ version: 4 }));
    const kept = invoke<IMemberScenesListing>('member-scenes-list').scenes.find(
      (scene) => scene.packId === 'neon-city',
    );
    expect(kept).toBeDefined();
    expect(kept?.fromBench).toBeUndefined();
    registration.dispose();
  });

  // Ivan, 2026-10-21: "after publishing an scene it needs to show in grahp".
  it('keeps what a publication sent out in the looks, and tells the window and the Studio', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    sent = [];
    registration.keepPublished(ME, memberPack({ version: 4 }));
    const listing = invoke<IMemberScenesListing>('member-scenes-list');
    expect(
      listing.scenes.map((scene) => [scene.packId, scene.version]),
    ).toEqual([['neon-city', 4]]);
    expect(sent.map(([channel]) => channel)).toEqual(
      expect.arrayContaining(['member-scenes-changed', 'studio-changed']),
    );
    registration.dispose();
  });

  // The lamps ask on every frame, so the ids are kept; every change to the
  // looks is announced, and has to be heard by the next ask.
  it("holds the account's own scene for the lamps from the moment it is kept, and only that account's", async () => {
    const registration = setup();
    expect(registration.heldLookIds()).toEqual([]);
    registration.keepPublished(ME, memberPack({ version: 4 }));
    expect(registration.heldLookIds()).toEqual([memberLookId(ME, 'neon-city')]);
    // Another account signed in on this computer holds none of it.
    me = SOMEONE;
    ownershipChanged();
    expect(registration.heldLookIds()).toEqual([]);
    registration.dispose();
  });

  it('plays only what the account owns, and locks the rest without losing it', async () => {
    const registration = setup();
    chosen = await project();
    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    await invoke<Promise<TAddOutcome>>('studio-add-to-looks');
    const { lookId } =
      invoke<IMemberScenesListing>('member-scenes-list').scenes[0];

    // Not owned now: a draft of their own taken out of the gallery, say.
    owned = false;
    ownershipChanged();
    expect(invoke('member-scenes-load', lookId)).toBeUndefined();
    // The Studio stays theirs: another project is made as before.
    expect(await invoke('studio-create-project', 'Neon City')).toBe('written');
    // Kept and shown locked, never deleted.
    const listing = invoke<IMemberScenesListing>('member-scenes-list');
    expect(listing.scenes).toEqual([]);
    expect(listing.locked.map((scene) => scene.lookId)).toEqual([lookId]);
    // And the member can still take their own work out.
    expect(invoke('member-scenes-remove', lookId)).toBe(true);
    registration.dispose();
  });

  // A desktop background's page has no channel of its own to report on, so
  // main hands its scene's failure to the same handler the graph's goes into.
  // Nothing about the failure is written to disk: it is logged for an
  // operator to see, and a later attempt at the same scene still succeeds.
  it("will not load or remove another account's scene", async () => {
    const registration = setup();
    const lookId = `member:${SOMEONE}:my-first-scene`;
    expect(invoke('member-scenes-load', lookId)).toBeUndefined();
    expect(invoke('member-scenes-remove', lookId)).toBe(false);
    expect(invoke('member-scenes-load', '../../etc/passwd')).toBeUndefined();
    registration.dispose();
  });

  it('makes a named project in the projects folder, and opens it', async () => {
    const registration = setup();
    const opened = await invoke<Promise<IStudioState>>('studio-open');
    const documents = path.join(root, 'Documents');
    expect(opened.projectsRoot).toBe(path.join(documents, 'FluidEQ Studio'));

    expect(await invoke('studio-create-project', 'Northern Lights')).toBe(
      'written',
    );
    const folder = path.join(documents, 'FluidEQ Studio', 'Northern Lights');
    expect(
      JSON.parse(fs.readFileSync(path.join(folder, 'pack.json'), 'utf8')),
    ).toMatchObject({
      id: 'northern-lights',
      names: { en: 'Northern Lights' },
    });
    const state = await invoke<Promise<IStudioState>>('studio-open');
    const active = state.projects.find((entry) => entry.id === state.activeId);
    expect(active?.path).toBe(folder);
    registration.dispose();
  });

  it('never writes a project over a folder that is there, or from a path', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    expect(await invoke('studio-create-project', 'Deep Sea')).toBe('written');
    expect(await invoke('studio-create-project', 'Deep Sea')).toBe('exists');
    expect(await invoke('studio-create-project', '..')).toBe('invalid');
    expect(await invoke('studio-create-project', { path: 'C:\\' })).toBe(
      'invalid',
    );
    registration.dispose();
  });

  it('opens "Open a folder" on the projects folder, made if it is not there', async () => {
    const registration = setup();
    const studioFolder = path.join(root, 'Documents', 'FluidEQ Studio');
    await link();
    expect(dialogOpenedAt).toBe(studioFolder);
    expect(fs.existsSync(studioFolder)).toBe(true);
    // Once the member has chosen another, that is where it opens.
    chosen = path.join(root, 'My scenes');
    fs.mkdirSync(chosen);
    await invoke<Promise<IStudioState>>('studio-choose-root');
    chosen = undefined;
    await link();
    expect(dialogOpenedAt).toBe(path.join(root, 'My scenes'));
    registration.dispose();
  });

  it('remembers where new projects go once the member chooses', async () => {
    const registration = setup();
    chosen = path.join(root, 'My scenes');
    fs.mkdirSync(chosen);
    const state = await invoke<Promise<IStudioState>>('studio-choose-root');
    expect(state.projectsRoot).toBe(chosen);
    expect(await invoke('studio-create-project', 'Vinyl')).toBe('written');
    expect(fs.existsSync(path.join(chosen, 'Vinyl', 'pack.json'))).toBe(true);
    registration.dispose();
    // And after a restart.
    const again = setup();
    expect(
      (await invoke<Promise<IStudioState>>('studio-open')).projectsRoot,
    ).toBe(chosen);
    again.dispose();
  });

  it('keeps many projects, and works on the one that is open', async () => {
    const registration = setup();
    const city = await project();
    const sea = path.join(root, 'sea');
    fs.mkdirSync(sea);
    await writeStarterProject(sea, {
      name: 'My First Scene',
      id: 'my-first-scene',
    });
    fs.writeFileSync(
      path.join(sea, 'pack.json'),
      fs
        .readFileSync(path.join(sea, 'pack.json'), 'utf8')
        .replace('"my-first-scene"', '"deep-sea"')
        .replace('"My First Scene"', '"Deep Sea"'),
    );
    await invoke<Promise<IStudioState>>('studio-open');
    chosen = city;
    await link();
    chosen = sea;
    const both = await link();

    // Most recent first, named by what the scene is called, the new one open.
    expect(both.projects.map((entry) => entry.names?.en)).toEqual([
      'Deep Sea',
      'My First Scene',
    ]);
    expect(both.activeId).toBe(both.projects[0]?.id);
    expect(await invoke('studio-add-to-looks')).toMatchObject({
      ok: true,
      scene: { packId: 'deep-sea' },
    });

    // Opening the other one moves the work to it.
    const cityId = both.projects[1]?.id;
    const switched = await invoke<Promise<IStudioState>>(
      'studio-select-project',
      cityId,
    );
    expect(switched.activeId).toBe(cityId);
    expect(await invoke('studio-add-to-looks')).toMatchObject({
      ok: true,
      scene: { packId: 'my-first-scene' },
    });

    // An id the list does not hold changes nothing.
    expect(
      (await invoke<Promise<IStudioState>>('studio-select-project', 'nope'))
        .activeId,
    ).toBe(cityId);

    // Removing the open one opens the other, and leaves the folder as it was.
    const after = await invoke<Promise<IStudioState>>(
      'studio-forget-project',
      cityId,
    );
    expect(after.projects.map((entry) => entry.folderName)).toEqual(['sea']);
    expect(after.activeId).toBe(after.projects[0]?.id);
    expect(fs.existsSync(path.join(city, 'pack.json'))).toBe(true);
    registration.dispose();
  });

  it('adds what is on disk, not what the page says', async () => {
    const registration = setup();
    chosen = await project();
    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    // Break the folder after linking: the add reads it afresh and refuses.
    fs.writeFileSync(path.join(chosen, 'scene.frag'), '#define BROKEN 1\n');
    expect(await invoke('studio-add-to-looks')).toEqual({
      ok: false,
      reason: 'no-build',
    });
    registration.dispose();
  });

  it("shows the open project's code, and saves the code pane's text into it", async () => {
    const registration = setup();
    chosen = await project();
    const file = path.join(chosen, 'scene.frag');
    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    await expect(sentOn('studio-source-changed')).resolves.toEqual({
      file: 'scene.frag',
      text: fs.readFileSync(file, 'utf8'),
    });

    // Saved through the Code tab's checked save (`projectCodeDraft.ts`):
    // the scene builds with the text before it is written.
    const original = fs.readFileSync(file, 'utf8');
    const fromPane = `${original}\n// from the pane\n`;
    expect(await invoke('studio-write-code', 'scene.frag', fromPane)).toBe(
      'written',
    );
    expect(fs.readFileSync(file, 'utf8')).toBe(fromPane);

    // A name the tab does not list, or anything but text, is refused.
    expect(await invoke('studio-write-code', { file: '../x' }, fromPane)).toBe(
      'not-editable',
    );
    expect(await invoke('studio-write-code', '../x.frag', fromPane)).toBe(
      'not-editable',
    );

    // Their own project is theirs to work on whatever they own.
    owned = false;
    ownershipChanged();
    const owningNothing = `${original}\n// owning nothing\n`;
    expect(await invoke('studio-write-code', 'scene.frag', owningNothing)).toBe(
      'written',
    );
    expect(fs.readFileSync(file, 'utf8')).toBe(owningNothing);
    registration.dispose();
  });

  // Ivan, 2026-11-18: "when loading a project in the Studio, refresh
  // everything so it always loads any new change - when selecting or
  // changing project" (3b1d7742c). Choosing the project already open used to
  // change nothing, so an edit its watcher had not been told of stayed
  // unread until FluidEQ restarted.
  it('reads the open project afresh when it is chosen again', async () => {
    const registration = setup();
    chosen = await project();
    const file = path.join(chosen, 'scene.frag');
    await invoke<Promise<IStudioState>>('studio-open');
    const linked = await link();
    await sentOn('studio-source-changed');
    sent = [];

    const again = await invoke<Promise<IStudioState>>(
      'studio-select-project',
      linked.activeId,
    );
    expect(again.activeId).toBe(linked.activeId);
    // The bench starts over: its first read hands the code pane the folder's
    // text again, which only a watcher started afresh sends unasked.
    await expect(sentOn('studio-source-changed')).resolves.toEqual({
      file: 'scene.frag',
      text: fs.readFileSync(file, 'utf8'),
    });
    registration.dispose();
  });

  it('gives a signed-in account as many projects as it likes, owning nothing', async () => {
    owned = false;
    const registration = setup();
    const opened = await invoke<Promise<IStudioState>>('studio-open');
    expect(opened).toMatchObject({ mayAddProject: true });

    expect(await invoke('studio-create-project', 'Neon City')).toBe('written');
    const [scene] = await invoke<Promise<{ file: string; text: string }[]>>(
      'studio-project-code',
    );
    expect(
      await invoke('studio-write-code', scene.file, `${scene.text}// mine\n`),
    ).toBe('written');
    expect(await invoke('studio-create-project', 'Deep Sea')).toBe('written');
    chosen = await project();
    const linked = await link();
    expect(linked.projects.map((entry) => entry.folderName).sort()).toEqual([
      'Deep Sea',
      'Neon City',
      'my-scene',
    ]);
    expect(linked.mayAddProject).toBe(true);
    // Publishing asks this (`plusPublishing.ts`): the open project goes out.
    expect(registration.mayUseActive()).toBe(true);
    registration.dispose();
  });

  it('gives nobody signed out a project, and opens one again on signing in', async () => {
    me = undefined;
    const registration = setup();
    const opened = await invoke<Promise<IStudioState>>('studio-open');
    expect(opened).toMatchObject({ mayAddProject: false });
    expect(await invoke('studio-create-project', 'Neon City')).toBe(
      'signed-out',
    );
    chosen = await project();
    expect(
      (await invoke<Promise<ILinkFolderResult>>('studio-link-folder')).outcome,
    ).toBe('signed-out');
    expect(registration.mayUseActive()).toBe(false);

    // The control: the same account signed in makes one at once.
    me = ME;
    ownershipChanged();
    expect(
      (await invoke<Promise<IStudioState>>('studio-open')).mayAddProject,
    ).toBe(true);
    expect(await invoke('studio-create-project', 'Neon City')).toBe('written');
    registration.dispose();
  });

  it('opens every project of a folder of several, none of them locked', async () => {
    const registration = setup();
    const many = path.join(root, 'many');
    fs.mkdirSync(many);
    await Promise.all(
      ['one', 'two', 'three'].map(async (name) => {
        const folder = path.join(many, name);
        fs.mkdirSync(folder);
        await writeStarterProject(folder, { name, id: name });
      }),
    );
    await invoke<Promise<IStudioState>>('studio-open');
    chosen = many;
    const linked =
      await invoke<Promise<ILinkFolderResult>>('studio-link-folder');
    expect(linked.outcome).toBe('linked');
    expect(
      linked.state.projects.map((entry) => entry.folderName).sort(),
    ).toEqual(['one', 'three', 'two']);
    const two = linked.state.projects.find(
      (entry) => entry.folderName === 'two',
    );
    const picked = await invoke<Promise<IStudioState>>(
      'studio-select-project',
      two?.id,
    );
    expect(picked.activeId).toBe(two?.id);
    const notes = { description: 'two', prompt: 'the second scene' };
    expect(invoke('studio-notes-save', two?.id, notes)).toBe(true);
    // A cancelled dialog says so.
    chosen = undefined;
    expect(
      (await invoke<Promise<ILinkFolderResult>>('studio-link-folder')).outcome,
    ).toBe('cancelled');
    registration.dispose();
  });

  it('makes two projects asked for together, each in a folder of its own', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    const results = await Promise.all([
      invoke<Promise<TNewProjectResult>>('studio-create-project', 'One'),
      invoke<Promise<TNewProjectResult>>('studio-create-project', 'Two'),
    ]);
    expect(results).toEqual(['written', 'written']);
    const state = await invoke<Promise<IStudioState>>('studio-open');
    expect(state.projects).toHaveLength(2);
    expect(
      fs.existsSync(path.join(root, 'Documents', 'FluidEQ Studio', 'Two')),
    ).toBe(true);
    registration.dispose();
  });

  it('puts the scenes that appeared in the projects folder on the list, and nothing else', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    expect(await invoke('studio-create-project', 'One')).toBe('written');
    const projectsRoot = path.join(root, 'Documents', 'FluidEQ Studio');
    // Copied in, or synced from another computer: a scene FluidEQ never made.
    const copied = path.join(projectsRoot, 'Copied');
    fs.mkdirSync(copied);
    await writeStarterProject(copied, { name: 'Copied', id: 'copied' });
    // A folder with no scene in it is not a project.
    fs.mkdirSync(path.join(projectsRoot, 'notes'));
    // A folder the member opened while it was empty, filled since.
    const shelf = path.join(root, 'shelf');
    fs.mkdirSync(shelf);
    chosen = shelf;
    const before = (
      await invoke<Promise<ILinkFolderResult>>('studio-link-folder')
    ).state;
    const later = path.join(shelf, 'later');
    fs.mkdirSync(later);
    await writeStarterProject(later, { name: 'Later', id: 'later' });
    const found = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    expect(found.added).toBe(2);
    // The folder opened while empty is a folder of projects now: its
    // project is listed, and it is no longer one itself.
    expect(
      found.state.projects.map((entry) => entry.folderName).sort(),
    ).toEqual(['Copied', 'One', 'later']);
    // The open "project" was the folder of projects: its own project opens.
    expect(before.activeId).not.toBe(found.state.activeId);
    expect(
      found.state.projects.find((entry) => entry.id === found.state.activeId)
        ?.folderName,
    ).toBe('later');
    // Found, not made here: its chat asks first until the member trusts it.
    const copiedId = found.state.projects.find(
      (entry) => entry.folderName === 'Copied',
    )?.id;
    expect(registration.chatMustAsk(copiedId ?? '')).toBe(true);

    // Looked again with nothing new: nothing added, nothing listed twice.
    const again = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    expect(again.added).toBe(0);
    expect(again.state.projects).toHaveLength(3);
    registration.dispose();
  });

  it('finds nothing for an account that may not add projects', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    const projectsRoot = path.join(root, 'Documents', 'FluidEQ Studio');
    const copied = path.join(projectsRoot, 'Copied');
    fs.mkdirSync(copied, { recursive: true });
    await writeStarterProject(copied, { name: 'Copied', id: 'copied' });
    me = undefined;
    const refused = await invoke<
      Promise<{ state: IStudioState; added: number }>
    >('studio-rescan-projects');
    expect(refused.added).toBe(0);
    expect(refused.state.projects).toHaveLength(0);
    // The control: signed in, the same folder is found.
    me = ME;
    const found = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    expect(found.added).toBe(1);
    registration.dispose();
  });

  it('never puts a project the member took off back on the list', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    expect(await invoke('studio-create-project', 'One')).toBe('written');
    const copied = path.join(root, 'Documents', 'FluidEQ Studio', 'Copied');
    fs.mkdirSync(copied);
    await writeStarterProject(copied, { name: 'Copied', id: 'copied' });
    const found = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    const copiedId = found.state.projects.find(
      (entry) => entry.folderName === 'Copied',
    )?.id;
    await invoke('studio-forget-project', copiedId);
    const after = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    expect(after.added).toBe(0);
    expect(
      after.state.projects.some((entry) => entry.folderName === 'Copied'),
    ).toBe(false);
    // Its folder is where it was.
    expect(fs.existsSync(path.join(copied, 'pack.json'))).toBe(true);
    registration.dispose();
  });

  // Ivan, 2026-12-21: "lets NOT show the wallpers app scenes inside fluid eq
  // studio". Listed from 2026-11-29 until then.
  it('leaves FluidWallpapers’ projects to its own Studio, asked for by hand too', async () => {
    // FluidWallpapers keeps its projects a level down in its own folder,
    // and its list beside ours in its data folder (appData = root here).
    const studio = path.join(root, 'Documents', 'FluidWallpapers Studio');
    const skyline = path.join(studio, 'LilinWallpapers', 'Skyline');
    fs.mkdirSync(skyline, { recursive: true });
    await writeStarterProject(skyline, { name: 'Skyline', id: 'skyline' });
    const theirs = path.join(root, 'FluidWallpapers', 'member-scenes');
    fs.mkdirSync(theirs, { recursive: true });
    fs.writeFileSync(
      path.join(theirs, 'studio.json'),
      JSON.stringify({
        root: path.join(studio, 'LilinWallpapers'),
        projects: [
          {
            id: '5d1c2b9e-8d3a-4e7b-9c11-2a6f0d5e7b31',
            folder: skyline,
            openedAt: 1,
          },
        ],
      }),
    );
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    // The control: FluidEQ's own project publishes as FluidEQ's.
    expect(await invoke('studio-create-project', 'One')).toBe('written');
    expect(await registration.activeKind()).toBe('fluideq');

    const named = (state: IStudioState) =>
      state.projects.map((entry) => entry.folderName);
    const state = await invoke<Promise<IStudioState>>('studio-open');
    expect(named(state)).toEqual(['One']);

    chosen = studio;
    const linked =
      await invoke<Promise<ILinkFolderResult>>('studio-link-folder');
    expect(linked.outcome).toBe('wallpapers');
    expect(named(linked.state)).toEqual(['One']);
    expect(linked.state.activeId).toBe(state.activeId);
    // Nothing of theirs is touched.
    expect(fs.existsSync(path.join(skyline, 'pack.json'))).toBe(true);
    registration.dispose();
  });

  it('opens a folder of projects as its projects, never as a broken one', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    // Ivan's "FluidWallpapers Studio": projects two levels down.
    const studio = path.join(root, 'elsewhere', 'FluidWallpapers Studio');
    const skyline = path.join(studio, 'LilinWallpapers', 'Skyline');
    fs.mkdirSync(skyline, { recursive: true });
    await writeStarterProject(skyline, { name: 'Skyline', id: 'skyline' });
    chosen = studio;
    const linked =
      await invoke<Promise<ILinkFolderResult>>('studio-link-folder');
    expect(linked.state.projects.map((entry) => entry.folderName)).toEqual([
      'Skyline',
    ]);
    // A project made in it later is found by the next scan.
    const later = path.join(studio, 'LilinWallpapers', 'Later');
    fs.mkdirSync(later);
    await writeStarterProject(later, { name: 'Later', id: 'later' });
    const found = await invoke<Promise<{ state: IStudioState; added: number }>>(
      'studio-rescan-projects',
    );
    expect(found.added).toBe(1);
    registration.dispose();
  });

  it('takes a folder of projects listed as one back off when the Studio opens', async () => {
    const studio = path.join(root, 'elsewhere', 'FluidWallpapers Studio');
    const skyline = path.join(studio, 'LilinWallpapers', 'Skyline');
    fs.mkdirSync(skyline, { recursive: true });
    await writeStarterProject(skyline, { name: 'Skyline', id: 'skyline' });
    // Listed by an earlier FluidEQ as a project of its own, and open.
    const listFile = path.join(
      root,
      'userData',
      'member-scenes',
      'studio.json',
    );
    fs.mkdirSync(path.dirname(listFile), { recursive: true });
    const brokenId = '6e1c2b9e-8d3a-4e7b-9c11-2a6f0d5e7b32';
    fs.writeFileSync(
      listFile,
      JSON.stringify({
        projects: [{ id: brokenId, folder: studio, openedAt: 1 }],
        active: brokenId,
      }),
    );
    const registration = setup();
    const state = await invoke<Promise<IStudioState>>('studio-open');
    expect(state.projects.map((entry) => entry.folderName)).toEqual([
      'Skyline',
    ]);
    expect(state.activeId).toBe(state.projects[0]?.id);
    // Nothing on disk is touched.
    expect(fs.existsSync(path.join(skyline, 'pack.json'))).toBe(true);
    registration.dispose();
  });

  it('keeps a FluidEQ scene open to look inside whatever the account owns', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    chosen = await project();
    await link();
    const aurora = memberPack({ id: 'aurora', names: { en: 'Aurora' } });
    await registration.openInspection(aurora);
    const before = await invoke<Promise<IStudioState>>('studio-open');
    const official = before.projects.find((entry) => entry.official);
    expect(before.activeId).toBe(official?.id);

    owned = false;
    ownershipChanged();
    const after = await invoke<Promise<IStudioState>>('studio-open');
    expect(after.activeId).toBe(official?.id);
    expect(registration.activeIsInspection()).toBe(true);
    registration.dispose();
  });

  it('refreshes a look from a settings save, whatever the account owns', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    chosen = await project();
    await link();
    await invoke<Promise<TAddOutcome>>('studio-add-to-looks');
    const settings = { params: { glow: 0.25 } };
    expect(await invoke('studio-write-settings', settings)).toEqual({
      written: 'written',
      lookUpdated: true,
    });
    owned = false;
    ownershipChanged();
    expect(
      await invoke('studio-write-settings', { params: { glow: 0.5 } }),
    ).toEqual({ written: 'written', lookUpdated: true });
    registration.dispose();
  });

  it('opens a FluidEQ scene as a project marked to look inside, and never adds it to looks', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    const aurora = memberPack({ id: 'aurora', names: { en: 'Aurora' } });

    expect(await registration.openInspection(aurora)).toBe('opened');
    const projectsRoot = path.join(root, 'Documents', 'FluidEQ Studio');
    const folder = path.join(projectsRoot, 'Aurora (FluidEQ)');
    expect(fs.readFileSync(path.join(folder, 'scene.frag'), 'utf8')).toBe(
      aurora.source,
    );
    expect(registration.activeIsInspection()).toBe(true);
    expect(registration.activeFolder()).toBe(folder);
    const listed = await invoke<Promise<IStudioState>>('studio-open');
    expect(listed.projects[0]).toMatchObject({
      folderName: 'Aurora (FluidEQ)',
      official: true,
    });

    expect(await invoke('studio-add-to-looks')).toEqual({
      ok: false,
      reason: 'inspect-only',
    });
    expect(invoke<IMemberScenesListing>('member-scenes-list').scenes).toEqual(
      [],
    );

    // Asked again, the project already made is opened, not a second copy.
    expect(await registration.openInspection(aurora)).toBe('present');
    expect(fs.readdirSync(projectsRoot)).toEqual(['Aurora (FluidEQ)']);

    // The control: the member's own project beside it is added as ever.
    chosen = await project();
    await link();
    expect(registration.activeIsInspection()).toBe(false);
    expect(await invoke('studio-add-to-looks')).toMatchObject({ ok: true });
    registration.dispose();
  });

  it('makes a fresh project when the one it made has gone from its folder', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    const aurora = memberPack({ id: 'aurora', names: { en: 'Aurora' } });
    await registration.openInspection(aurora);
    const projectsRoot = path.join(root, 'Documents', 'FluidEQ Studio');
    fs.rmSync(path.join(projectsRoot, 'Aurora (FluidEQ)'), {
      recursive: true,
    });
    expect(await registration.openInspection(aurora)).toBe('opened');
    expect(registration.activeIsInspection()).toBe(true);
    registration.dispose();
  });

  it('has nowhere to save the code pane into before a project is open', async () => {
    const registration = setup();
    await invoke<Promise<IStudioState>>('studio-open');
    expect(await invoke('studio-write-code', 'scene.frag', '// nowhere')).toBe(
      'not-editable',
    );
    registration.dispose();
  });
});

// Ivan, 2026-11-09: what belongs in FluidEQ - its brief, its skills - is
// taken back out of every project an earlier version wrote it into.
it('tidies every project on the list once at start, never one opened from FluidEQ to look inside', () => {
  const studio = path.join(root, 'Documents', 'FluidEQ Studio');
  const mine = path.join(studio, 'Lake');
  const inspected = path.join(studio, 'Aurora');
  [mine, inspected].forEach((folder) =>
    fs.mkdirSync(folder, { recursive: true }),
  );
  fs.mkdirSync(path.join(root, 'userData', 'member-scenes'), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(root, 'userData', 'member-scenes', 'studio.json'),
    JSON.stringify({
      projects: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          folder: mine,
          openedAt: 2,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          folder: inspected,
          openedAt: 1,
          official: 'aurora',
        },
      ],
    }),
  );
  const tidyProject = jest.fn();
  const registration = setup({ tidyProject });
  expect(tidyProject.mock.calls).toEqual([[mine]]);
  registration.dispose();
});

/**
 * A palette scene from the Studio to the graph (2026-11-11). Ivan's palette
 * scenes played in the Studio, which reads the folder, and failed on the
 * graph with "'uPalette_colours' : undeclared identifier": the copy in the
 * looks had lost its palette. The graph loads the look over
 * 'member-scenes-load' and compiles `assembleFragmentSource(pack)`; both
 * ways into the looks — Add to looks, and publishing's keep — are held to the
 * shader the Studio compiles from the folder.
 */
describe('a palette scene from the Studio to the graph', () => {
  const PALETTE = 'uniform sampler2D uPalette_colours;';
  const COLOUR = 'uniform vec3 uColour_tint;';

  /** A starter project given a palette and a colour, as the Studio writes them. */
  const colouredProject = async () => {
    const folder = await project();
    const file = path.join(folder, 'pack.json');
    const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
    stored.params = [
      ...(stored.params ?? []),
      {
        type: 'palette',
        id: 'colours',
        names: { en: 'Colours' },
        stops: ['#ff0000', '#0000ff'],
      },
      { type: 'colour', id: 'tint', names: { en: 'Tint' }, value: '#00ffcc' },
    ];
    fs.writeFileSync(file, JSON.stringify(stored, null, 2));
    return folder;
  };

  const shaderOf = (pack: unknown) =>
    assembleFragmentSource(pack as IScenePack).source;

  it('compiles on the graph with its palette and colour after Add to looks', async () => {
    const registration = setup();
    chosen = await colouredProject();
    // The control: the Studio's own build declares both.
    const build = await readProject(chosen);
    if (!build.ok) {
      throw new Error(
        `the project does not build: ${JSON.stringify(build.problems)}`,
      );
    }
    expect(shaderOf(build.pack)).toContain(PALETTE);
    expect(shaderOf(build.pack)).toContain(COLOUR);

    await invoke<Promise<IStudioState>>('studio-open');
    await link();
    await invoke<Promise<TAddOutcome>>('studio-add-to-looks');
    const lookId = memberLookId(ME, 'my-first-scene');
    const onGraph = invoke('member-scenes-load', lookId);
    expect(shaderOf(onGraph)).toContain(PALETTE);
    expect(shaderOf(onGraph)).toContain(COLOUR);
    registration.dispose();
  });

  it('compiles on the graph with its palette and colour after publishing keeps it', async () => {
    const registration = setup();
    const build = await readProject(await colouredProject());
    if (!build.ok) {
      throw new Error(
        `the project does not build: ${JSON.stringify(build.problems)}`,
      );
    }
    registration.keepPublished(ME, build.pack);
    const onGraph = invoke(
      'member-scenes-load',
      memberLookId(ME, 'my-first-scene'),
    );
    expect(shaderOf(onGraph)).toContain(PALETTE);
    expect(shaderOf(onGraph)).toContain(COLOUR);
    registration.dispose();
  });
});
