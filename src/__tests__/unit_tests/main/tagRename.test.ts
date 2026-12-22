/**
 * @jest-environment node
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { renameTrackFile } from '../../../main/library/tagRename';

/** Renaming a song's file in its own folder, never over another song's. */

let folder = '';
const at = (name: string) => path.join(folder, name);
const write = (name: string) => fs.writeFileSync(at(name), `the song ${name}`);
const read = (name: string) => fs.readFileSync(at(name), 'utf8');
const rename = (from: string, to: string) =>
  renameTrackFile(at(from), to, at('lyrics'));

/**
 * The system's numbers for these files, one apart and past what an ordinary
 * number holds exactly, as a large disk gives them.
 */
const neighbours = (names: readonly string[]) => {
  const { stat } = fs.promises;
  jest.spyOn(fs.promises, 'stat').mockImplementation((async (
    file: string,
    options?: { bigint?: boolean },
  ) => {
    const found = await stat(file, { bigint: true });
    const id =
      9_007_199_254_740_992n + BigInt(names.indexOf(path.basename(file)));
    return Object.assign(
      found,
      options?.bigint
        ? { ino: id }
        : { ino: Number(id), dev: Number(found.dev) },
    );
  }) as unknown as typeof fs.promises.stat);
};

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-rename-'));
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(folder, { recursive: true, force: true });
});

it('takes a free name, and its lyrics follow', async () => {
  write('old.mp3');
  write('old.lrc');
  expect(await rename('old.mp3', 'new')).toEqual({
    state: 'renamed',
    newPath: at('new.mp3'),
  });
  expect(read('new.mp3')).toBe('the song old.mp3');
  expect(read('new.lrc')).toBe('the song old.lrc');
});

it('leaves another song alone, however close the two files’ numbers', async () => {
  write('one.mp3');
  write('two.mp3');
  neighbours(['one.mp3', 'two.mp3']);
  expect(await rename('one.mp3', 'two')).toEqual({
    state: 'failed',
    reason: 'taken',
  });
  expect(read('one.mp3')).toBe('the song one.mp3');
  expect(read('two.mp3')).toBe('the song two.mp3');
});

it('leaves lyrics that belong to another song', async () => {
  write('one.mp3');
  write('one.lrc');
  write('two.lrc');
  neighbours(['one.lrc', 'two.lrc']);
  await rename('one.mp3', 'two');
  expect(read('two.lrc')).toBe('the song two.lrc');
});

it('changes the case of its own name', async () => {
  write('song.mp3');
  expect((await rename('song.mp3', 'Song')).state).toBe('renamed');
  expect(fs.readdirSync(folder)).toContain('Song.mp3');
});
