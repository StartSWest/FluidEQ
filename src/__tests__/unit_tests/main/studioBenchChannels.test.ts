/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { registerStudioProjectCode } from '../../../main/ipc/studioProjectCode';
import { writeStarterProject } from '../../../main/memberScenes/project';

/**
 * The requests the Studio's bench sends about the open project's own files -
 * the Code tab's list, check and write - at the point where they arrive from
 * the window: which project they are about, whether the member may, and that
 * what the window sent is read as a stranger's.
 *
 * Run against a real folder, through the handlers themselves: a page that
 * answers these for itself has not run them (a save once hung for good on
 * its first real folder, 2026-11-11).
 */

const mockHandlers = new Map<
  string,
  (event: unknown, value?: unknown) => unknown
>();
const mockRemoved: string[] = [];
jest.mock('electron', () => ({
  ipcMain: {
    handle: (
      name: string,
      handler: (event: unknown, value?: unknown) => unknown,
    ) => mockHandlers.set(name, handler),
    removeHandler: (name: string) => mockRemoved.push(name),
  },
}));

const WORLD = {
  camera: { fov: 45, position: [0, 2.6, 13], target: [0, 1.2, 0] },
  backdrop: '#0a1730',
  materials: { moon: { kind: 'basic', colour: '#f2ecd2' } },
  nodes: [
    {
      type: 'mesh',
      name: 'Moon',
      position: [5.5, 5.6, -9],
      geometry: { kind: 'sphere', radius: 0.9 },
      material: 'moon',
    },
  ],
};

let folder: string;
let may = true;
let open = true;
let dispose: () => void = () => undefined;

const send = (channel: string, value?: unknown) =>
  mockHandlers.get(channel)?.(undefined, value);

beforeEach(async () => {
  mockHandlers.clear();
  mockRemoved.length = 0;
  may = true;
  open = true;
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-bench-'));
  await writeStarterProject(folder, { name: 'Lake', id: 'lake' });
  const manifest = JSON.parse(
    fs.readFileSync(path.join(folder, 'pack.json'), 'utf8'),
  ) as Record<string, unknown>;
  fs.writeFileSync(path.join(folder, 'world.json'), JSON.stringify(WORLD));
  fs.writeFileSync(
    path.join(folder, 'pack.json'),
    JSON.stringify({ ...manifest, worldFile: 'world.json' }),
  );
  const deps = {
    activeFolder: () => (open ? folder : undefined),
  };
  const stopCode = registerStudioProjectCode({
    ...deps,
    mayRead: () => may,
    mayWrite: () => may,
  });
  dispose = stopCode;
});

afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

describe("the Code tab's files, as the window asks for them", () => {
  it("are the open project's, with nothing for the window to name", async () => {
    // Whatever is sent along is not looked at: there is no folder or file
    // the window can ask for.
    const files = (await send('studio-project-code', {
      folder: 'C:/Windows',
      file: '../secret.txt',
    })) as { file: string; role: string; text?: string }[];
    expect(files.map(({ role, file }) => `${role}:${file}`)).toEqual([
      'scene:scene.frag',
      'pack:pack.json',
      'world:world.json',
      'animation:animations/swallow-flight.json',
    ]);
    expect(files[2].text).toBe(JSON.stringify(WORLD));
  });

  it('are none with no project open, and for one the member may not use', async () => {
    open = false;
    expect(await send('studio-project-code')).toEqual([]);
    open = true;
    may = false;
    expect(await send('studio-project-code')).toEqual([]);
  });
});

describe('the channels', () => {
  it('are taken away again', () => {
    dispose();
    expect(mockRemoved.sort()).toEqual([
      'studio-check-code',
      'studio-project-code',
      'studio-write-code',
    ]);
  });
});
