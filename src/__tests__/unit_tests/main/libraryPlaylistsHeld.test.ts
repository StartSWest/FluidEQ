/**
 * @jest-environment node
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { ILibraryPlaylists } from '../../../common/library/playlists';

/** The playlists when another program holds their file as they are read. */

type THandler = (...args: unknown[]) => unknown;
const mockHandlers = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: THandler) =>
      mockHandlers.set(name, handler),
  },
}));

const KEPT: ILibraryPlaylists = {
  version: 1,
  playlists: [
    {
      id: 'pl-road',
      name: 'Road',
      trackIds: ['a', 'b'],
      createdAt: 1,
      updatedAt: 1,
    },
  ],
};
let folder = '';
const file = () => path.join(folder, 'library-playlists.json');
const call = async (channel: string, ...args: unknown[]) =>
  (await mockHandlers.get(channel)?.({}, ...args)) as never;
const open = async () => {
  jest.resetModules();
  const { registerLibraryPlaylistsIpc } =
    await import('../../../main/ipc/libraryPlaylists');
  registerLibraryPlaylistsIpc({
    userDataDir: folder,
    getMainWindow: () => null,
  });
};
const names = (set: ILibraryPlaylists) =>
  set.playlists.filter(({ isBuiltIn }) => !isBuiltIn).map(({ name }) => name);
const onDisk = () =>
  names(JSON.parse(fs.readFileSync(file(), 'utf8')) as ILibraryPlaylists);

/** Held by another program until `release`. */
const hold = () => {
  const { readFileSync } = fs;
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const spy = jest.spyOn(fs, 'readFileSync').mockImplementation(((
    target: fs.PathOrFileDescriptor,
    options?: BufferEncoding,
  ) => {
    if (target === file()) {
      throw Object.assign(new Error('busy'), { code: 'EBUSY' });
    }
    return readFileSync(target, options);
  }) as typeof fs.readFileSync);
  return () => spy.mockRestore();
};

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-playlists-'));
  fs.writeFileSync(file(), JSON.stringify(KEPT));
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(folder, { recursive: true, force: true });
});

it('are left as they are, and read once it lets go', async () => {
  const release = hold();
  await open();
  await call('library-playlists-get');
  await call('library-playlist-create', 'New', []);
  release();
  expect(onDisk()).toEqual(['Road']);
  expect(names(await call('library-playlist-create', 'New', []))).toEqual([
    'Road',
    'New',
  ]);
  expect(onDisk()).toEqual(['Road', 'New']);
});

it('control: a file that holds none is set aside and said', async () => {
  fs.writeFileSync(file(), '{"version":');
  await open();
  expect(await call('library-playlists-get')).toMatchObject({ wasReset: true });
  expect(fs.existsSync(`${file()}.bak`)).toBe(true);
});
