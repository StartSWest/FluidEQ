/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A published scene changed in the Studio stays "Changed" when another scene
 * is opened and when FluidEQ starts again, until its maker publishes (a
 * maker's report on 3.0, 2026-12-21). Letting go of a setting saves the scene
 * into the looks too; 3.0 took that copy for the publication, the project it
 * was made from matched it, and the Studio said the change was in the gallery
 * "exactly as you see it" with nothing sent.
 *
 * Replayed over the Studio's own channels, on real folders and stores.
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
  dialog: { showOpenDialog: jest.fn() },
  shell: { openPath: jest.fn() },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import type { IScenePack } from '../../../common/scenePacks';
import {
  registerMemberScenesIpc,
  type IStudioState,
} from '../../../main/ipc/memberScenes';
import type { IStudioSettingsOutcome } from '../../../main/ipc/studioSettings';
import { readProject } from '../../../main/memberScenes/project';
import { createHeldPublications } from '../../../main/memberScenes/heldPublications';
import {
  createPublishedAdoption,
  sceneSha256,
} from '../../../main/memberScenes/publishedAdoption';
import {
  createPublicationRecorder,
  createPublishedRecords,
  folderFingerprint,
} from '../../../main/memberScenes/publishedRecords';
import { daylightControl, ME } from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const DAY = { surface: '#101820', accent: '#ff8040', glow: '#ffd0a0' };
const DUSK = { surface: '#181020', accent: '#40c0ff', glow: '#a0d0ff' };

let root: string;
let chosen: string | undefined;

const invoke = async <T>(channel: string, ...args: unknown[]): Promise<T> => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return (await handler({}, ...args)) as T;
};

/** One run of FluidEQ over the same files; `as30` is 3.0's rule. */
const launch = (as30 = false) => {
  handlers.clear();
  const userData = path.join(root, 'userData');
  const records = createPublishedRecords(userData);
  const held = createHeldPublications({
    official: () => ({ newestVersion: () => undefined, load: () => undefined }),
    member: () => studio.store,
    accountId: () => ME,
  });
  const adoption = createPublishedAdoption({
    records,
    ...(as30
      ? {
          // 3.0: any own copy at that version was the publication.
          heldOf: (sceneId: string, version: number) => {
            const kept = studio.store.load(ME, sceneId);
            return kept?.version === version
              ? [{ pack: kept, signed: false }]
              : [];
          },
        }
      : held),
    differsFile: path.join(userData, 'studio-published-checked.json'),
  });
  let pass: Promise<boolean> = Promise.resolve(false);
  const studio = registerMemberScenesIpc({
    getMainWindow: () => null,
    userDataDir: userData,
    documentsDir: path.join(root, 'Documents'),
    session: {
      state: () => ({ status: 'signed-in', identity: { id: ME } }),
    } as never,
    ownership: { owns: () => true, subscribe: () => () => undefined },
    dialogImpl: {
      showOpenDialog: (async () =>
        chosen
          ? { canceled: false, filePaths: [chosen] }
          : { canceled: true, filePaths: [] }) as never,
    },
    openPath: async () => '',
    publishedOf: records.stateOf,
    adoptPublished: (folders) => {
      pass = pass.then(() => adoption.adopt(folders));
      return pass;
    },
  });
  return {
    records,
    studio,
    adoption,
    /** Every folder read again, as the Studio does it, and that pass over. */
    settled: async () => {
      await pass;
      await adoption.adopt([path.join(root, 'lake')]);
    },
  };
};

const scene = (id: string): Record<string, unknown> => ({
  schema: 1,
  id,
  version: 1,
  contract: 9,
  names: { en: id },
  swatch: ['#050a1a', '#00e5cf'],
  sourceFile: 'scene.frag',
  params: [
    daylightControl(),
    { id: 'glow', names: { en: 'Glow' }, min: 0, max: 1, value: 0.5 },
    {
      id: 'sky',
      type: 'palette',
      names: { en: 'Sky' },
      stops: ['#101820', '#ff8040'],
    },
    { id: 'lamp', type: 'colour', names: { en: 'Lamp' }, value: '#ff8040' },
  ],
  wave: { height: 1, position: 0.28 },
  windowColours: DAY,
});

const makeProject = (id: string) => {
  const folder = path.join(root, id);
  fs.mkdirSync(folder);
  fs.writeFileSync(
    path.join(folder, 'pack.json'),
    JSON.stringify(scene(id), null, 2),
  );
  fs.writeFileSync(
    path.join(folder, 'scene.frag'),
    'vec4 sceneColour(vec2 uv) {\n  return vec4(uParam_glow * uColour_lamp * paletteColour(uPalette_sky, uv.x), 1.0);\n}\n',
  );
  return folder;
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-after-setting-'));
  chosen = undefined;
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const packOf = async (folder: string): Promise<IScenePack> => {
  const build = await readProject(folder);
  if (!build.ok) {
    throw new Error(JSON.stringify(build));
  }
  return build.pack;
};

type TRun = ReturnType<typeof launch>;

/** The lake, published at version 1 as it stands, open in the Studio. */
const published = async (as30: boolean, isCertain: boolean) => {
  const lake = makeProject('lake');
  const city = makeProject('city');
  const run = launch(as30);
  await invoke('studio-open');
  chosen = city;
  await invoke('studio-link-folder');
  chosen = lake;
  await invoke('studio-link-folder');
  const wentOut = await packOf(lake);
  run.studio.keepPublished(ME, wentOut);
  run.records.record(
    lake,
    'lake',
    1,
    isCertain ? { packSha256: sceneSha256(wentOut) } : {},
  );
  return { run, lake, wentOut };
};

const markOf = async (run: TRun, folder: string) => {
  await run.settled();
  return (await run.records.stateOf(folder))?.unchanged;
};

const change = async (settings: unknown) =>
  expect(
    await invoke<IStudioSettingsOutcome>('studio-write-settings', settings),
  ).toEqual({ written: 'written', lookUpdated: true });

const close = async (run: TRun) => {
  await invoke('studio-close');
  run.studio.dispose();
};

/** The report's steps: the mark after the change, the switch and the restart. */
const replay = async (settings: unknown, as30 = false) => {
  const { run, lake } = await published(as30, !as30);
  const marks = [await markOf(run, lake)];
  await change(settings);
  marks.push((await run.records.stateOf(lake))?.unchanged);

  const state = await invoke<IStudioState>('studio-open');
  const idOf = (name: string) =>
    state.projects.find((entry) => entry.folderName === name)?.id;
  await invoke('studio-select-project', idOf('city'));
  await invoke('studio-select-project', idOf('lake'));
  marks.push(await markOf(run, lake));
  await close(run);

  const next = launch(as30);
  await invoke('studio-open');
  marks.push(await markOf(next, lake));
  await close(next);
  return marks;
};

const MOVED = { wave: { height: 1, position: 0.3 } };
const BACK = { wave: { height: 1, position: 0.28 } };

const CHANGES: ReadonlyArray<[string, unknown]> = [
  ['the wave', MOVED],
  ['a slider', { params: { glow: 0.7 } }],
  ['a palette', { palettes: { sky: { stops: ['#000000', '#ffffff'] } } }],
  ['a colour', { colours: { lamp: '#00ff00' } }],
  ['the response', { response: { sensitivity: 1.5, threshold: 0.2 } }],
  ['the window colours', { windowColourStops: { '100': DUSK } }],
];

it.each(CHANGES)(
  'stays changed over a scene switch and a restart: %s',
  async (_name, settings) => {
    expect(await replay(settings)).toEqual([true, false, false, false]);
  },
);

it('control: 3.0 took any own copy for the publication, and forgot the change', async () => {
  expect(await replay(MOVED, true)).toEqual([true, false, true, true]);
});

it('is published again once the change is put back', async () => {
  const { run, lake } = await published(false, true);
  await change(MOVED);
  expect(await markOf(run, lake)).toBe(false);
  await change(BACK);
  expect(await markOf(run, lake)).toBe(true);
  await close(run);
});

describe('a wrong "Published" that 3.0 kept', () => {
  /** What 3.0 left on disk: the wave moved, and a record saying it is out. */
  const leftBy30 = async () => {
    const { run, lake, wentOut } = await published(true, false);
    await change(MOVED);
    expect(await markOf(run, lake)).toBe(true);
    await close(run);
    return { lake, wentOut };
  };

  /** This FluidEQ opened over it. */
  const updated = async () => {
    const left = await leftBy30();
    const now = launch();
    await invoke('studio-open');
    return { now, ...left };
  };

  it('is not said while nothing here can tell', async () => {
    const { now, lake } = await updated();
    expect(await markOf(now, lake)).toBeUndefined();
    await close(now);
  });

  it('is put right by the gallery’s copy, and by it only', async () => {
    const { now, lake, wentOut } = await updated();
    expect(await now.adoption.settle(lake, wentOut)).toBe(true);
    expect(await markOf(now, lake)).toBe(false);
    // Settled for good: nothing is compared with the gallery twice.
    expect(await now.adoption.settle(lake, wentOut)).toBe(false);
    await change(BACK);
    expect(await markOf(now, lake)).toBe(true);
    await close(now);
  });

  it('control: a copy at another version settles nothing', async () => {
    const { now, lake, wentOut } = await updated();
    expect(await now.adoption.settle(lake, { ...wentOut, version: 2 })).toBe(
      false,
    );
    expect(await markOf(now, lake)).toBeUndefined();
    await close(now);
  });

  /** A pass that has read the record, and stands still before it acts. */
  const pausedPass = async (lake: string) => {
    const records = createPublishedRecords(path.join(root, 'userData'));
    let reached = () => undefined as void;
    let go = () => undefined as void;
    const atRecord = new Promise<void>((resolve) => {
      reached = resolve;
    });
    const gate = new Promise<void>((resolve) => {
      go = resolve;
    });
    const adoption = createPublishedAdoption({
      records: {
        ...records,
        stateOf: async (folder) => {
          const state = await records.stateOf(folder);
          reached();
          await gate;
          return state;
        },
      },
      heldOf: () => [],
      keptFromBench: () => true,
    });
    const pass = adoption.adopt([lake]);
    await atRecord;
    return { records, adoption, pass, go: () => go() };
  };

  it('keeps the gallery’s answer when a pass was under way as it landed', async () => {
    const { lake, wentOut } = await leftBy30();
    const { records, adoption, pass, go } = await pausedPass(lake);
    const settled = adoption.settle(lake, wentOut);
    // Room for the whole of an answer that did not wait its turn: it is a
    // handful of reads, and each of these is one.
    for (let read = 0; read < 100; read += 1) {
      // eslint-disable-next-line no-await-in-loop -- one read after another
      await fs.promises.readFile(path.join(lake, 'pack.json'));
    }
    go();
    await Promise.all([pass, settled]);
    expect((await records.stateOf(lake))?.unchanged).toBe(false);
  });

  it('keeps the record of a version that went out during a pass', async () => {
    const { lake } = await leftBy30();
    const { records, pass, go } = await pausedPass(lake);
    records.record(lake, 'lake', 1, {
      packSha256: sceneSha256(await packOf(lake)),
    });
    go();
    expect(await pass).toBe(false);
    expect((await records.stateOf(lake))?.unchanged).toBe(true);
  });
});

describe('a scene written while it is being sent', () => {
  const send = async (during?: unknown) => {
    const { run, lake, wentOut } = await published(false, true);
    const askAgain = jest.fn();
    const record = createPublicationRecorder({
      records: run.records,
      hashOfScene: sceneSha256,
      stampNotes: () => {
        fs.writeFileSync(path.join(lake, 'studio-notes.json'), '{}');
      },
      askAgain,
    });
    const fingerprint = folderFingerprint(lake);
    if (during) {
      await change(during);
    }
    record(lake, wentOut, fingerprint);
    const mark = (await run.records.stateOf(lake))?.unchanged;
    const after = await markOf(run, lake);
    await close(run);
    return { mark, after, asked: askAgain.mock.calls.length };
  };

  it('is changed: what was written did not go out', async () => {
    expect(await send(MOVED)).toEqual({ mark: false, after: false, asked: 1 });
  });

  it('control: one left alone is published, its notes stamped', async () => {
    expect(await send()).toEqual({ mark: true, after: true, asked: 0 });
  });
});

describe('one of FluidEQ’s own, held signed', () => {
  it('puts a wrong record right with nothing asked of the gallery', async () => {
    const { run, lake, wentOut } = await published(true, false);
    await change(MOVED);
    expect(await markOf(run, lake)).toBe(true);
    const records = createPublishedRecords(path.join(root, 'signed'));
    records.record(lake, 'lake', 1);
    const adoption = createPublishedAdoption({
      records,
      heldOf: () => [{ pack: wentOut, signed: true }],
      keptFromBench: () => true,
    });
    expect(await adoption.adopt([lake])).toBe(true);
    expect((await records.stateOf(lake))?.unchanged).toBe(false);
    await close(run);
  });
});
