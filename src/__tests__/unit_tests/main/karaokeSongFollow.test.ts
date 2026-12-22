/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-follow-'));
const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  app: { getPath: () => userData },
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      handlers.set(channel, fn),
    on: () => undefined,
  },
}));
jest.mock('../../../main/nativeInference', () => ({
  __esModule: true,
  default: {},
  onInferenceInvalidated: () => undefined,
}));

/* eslint-disable import/first -- the mocks above must be installed first */
import type { IKaraokeMakerProject } from '../../../common/karaoke/makerProject';
import { karaokeMakerDraftIdOf } from '../../../common/karaoke/songTranslations';
import followKaraokeSong from '../../../main/karaokeSongFollow';
import {
  loadKaraokeMakerDraft,
  saveKaraokeMakerDraft,
} from '../../../main/karaokeMakerStorage';
import { registerKaraokeSeparation } from '../../../main/karaokeSeparation';
import { karaokeSongKeyOfFacts } from '../../../main/karaokeSongMoves';
/* eslint-enable import/first */

/** A song's Karaoke work stays with it when the tag editor writes its file. */

const song = (name: string, size: number, mtimeMs: number) => ({
  path: path.join('D:\\Music', name),
  size,
  mtimeMs,
});
type TSong = ReturnType<typeof song>;
const idOf = (one: TSong) => karaokeMakerDraftIdOf(karaokeSongKeyOfFacts(one));

const draftOf = (
  one: TSong,
  title: string,
  at: Partial<Pick<IKaraokeMakerProject, 'createdAt' | 'updatedAt'>> = {},
): IKaraokeMakerProject => ({
  version: 2,
  id: idOf(one),
  title,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T01:00:00.000Z',
  ...at,
  audio: {
    name: path.basename(one.path),
    relativePath: path.basename(one.path),
    size: one.size,
    lastModified: Math.floor(one.mtimeMs),
    durationMs: 2_000,
  },
  lyrics: { source: 'manual', lines: [] },
  melody: { source: 'manual', octavePolicy: 'nearest-target', notes: [] },
  meta: { gapMs: 0, rightsConfirmed: false },
  analysis: {},
  provenance: [],
});

/** What the Maker checks before it adopts a draft for the song it opened. */
const adopted = (one: TSong) => {
  const draft = loadKaraokeMakerDraft(userData, idOf(one));
  return draft &&
    draft.id === idOf(one) &&
    draft.audio.name === path.basename(one.path) &&
    draft.audio.size === one.size &&
    draft.audio.lastModified === Math.floor(one.mtimeMs)
    ? draft.title
    : undefined;
};

const invoke = (channel: string, ...args: unknown[]): Promise<unknown> =>
  Promise.resolve(handlers.get(channel)?.({}, ...args));

beforeAll(() => registerKaraokeSeparation());
afterAll(() => fs.rmSync(userData, { recursive: true, force: true }));

it('finds the work under the file’s new name, size and time', async () => {
  const before = song('Old - Name.mp3', 1_000, 5_000.7);
  const after = song('New Name.mp3', 1_400, 9_000.2);
  await saveKaraokeMakerDraft(userData, draftOf(before, 'an hour of work'));
  await invoke('karaoke-stems-save', {
    key: karaokeSongKeyOfFacts(before),
    vocals: new Uint8Array([1]).buffer,
    instrumental: new Uint8Array([2]).buffer,
  });
  expect(adopted(after)).toBeUndefined();

  await expect(followKaraokeSong(userData, before, after)).resolves.toEqual({
    from: karaokeSongKeyOfFacts(before),
    to: karaokeSongKeyOfFacts(after),
  });

  expect(adopted(after)).toBe('an hour of work');
  await expect(
    invoke('karaoke-stems-load', karaokeSongKeyOfFacts(after)),
  ).resolves.toEqual({
    vocals: Buffer.from([1]),
    instrumental: Buffer.from([2]),
  });
});

it('keeps what a Maker still open on the song saves by its old id', async () => {
  const before = song('Open.mp3', 10, 100);
  const after = song('Open.mp3', 20, 200);
  await saveKaraokeMakerDraft(userData, draftOf(before, 'first'));
  await followKaraokeSong(userData, before, after);

  await saveKaraokeMakerDraft(userData, draftOf(before, 'typed since'));

  expect(adopted(after)).toBe('typed since');
  expect(adopted(before)).toBe('typed since');
});

it('follows the file back when Undo restores it', async () => {
  const before = song('Undo.mp3', 10, 100);
  const after = song('Undo it.mp3', 20, 200);
  await saveKaraokeMakerDraft(userData, draftOf(before, 'kept'));
  await followKaraokeSong(userData, before, after);
  await followKaraokeSong(userData, after, before);
  expect(adopted(before)).toBe('kept');
  await followKaraokeSong(userData, before, after);
  expect(adopted(after)).toBe('kept');
});

it('never writes over work already at the new place', async () => {
  const before = song('A.mp3', 10, 100);
  const after = song('B.mp3', 10, 100);
  await saveKaraokeMakerDraft(
    userData,
    draftOf(before, 'of A', { updatedAt: '2026-01-03T00:00:00.000Z' }),
  );
  await saveKaraokeMakerDraft(
    userData,
    draftOf(after, 'of B', { createdAt: '2026-01-01T00:30:00.000Z' }),
  );
  await expect(
    followKaraokeSong(userData, before, after),
  ).resolves.toBeUndefined();
  expect(adopted(after)).toBe('of B');
  // Nor does a Maker still open on the first save into the second's.
  await saveKaraokeMakerDraft(userData, draftOf(before, 'more of A'));
  expect(adopted(after)).toBe('of B');
});

it('leaves the other copy of a tagged file its own work', async () => {
  const both = song('Copied.mp3', 10, 100);
  const tagged = song('Copied.mp3', 20, 200);
  await saveKaraokeMakerDraft(userData, draftOf(both, 'made on one'));
  await followKaraokeSong(userData, both, tagged);
  expect(adopted(tagged)).toBe('made on one');
  // At the next launch, with this one's notes of what moved forgotten.
  await jest.isolateModulesAsync(async () => {
    const storage = await import('../../../main/karaokeMakerStorage');
    expect(storage.loadKaraokeMakerDraft(userData, idOf(both))?.title).toBe(
      'made on one',
    );
  });
});

it('takes the draft worked in over the empty one a restart left beside it', async () => {
  const one = song('Twice.mp3', 10, 900.6);
  const rounded = song('Twice.mp3', 10, 901);
  await jest.isolateModulesAsync(async () => {
    // As two launches of an older FluidEQ left them, each knowing one key.
    const draftIn = (two: TSong, title: string, touched: boolean) =>
      draftOf(two, title, {
        createdAt: '2026-01-05T00:00:00.000Z',
        updatedAt: touched
          ? '2026-01-05T04:00:00.000Z'
          : '2026-01-05T00:00:00.000Z',
      });
    const { createHash } = await import('crypto');
    const write = (draft: IKaraokeMakerProject) =>
      fs.writeFileSync(
        path.join(
          userData,
          'karaoke-maker',
          `${createHash('sha256').update(draft.id).digest('hex')}.json`,
        ),
        JSON.stringify(draft),
      );
    write(draftIn(rounded, 'an evening of work', true));
    write(draftIn(one, 'nothing yet', false));
  });
  expect(adopted(one)).toBe('an evening of work');
  await followKaraokeSong(userData, one, song('Twice.mp3', 30, 999));
  expect(adopted(song('Twice.mp3', 30, 999))).toBe('an evening of work');
});

it('sets a draft it cannot read aside before the editor saves over it', async () => {
  const one = song('Damaged.mp3', 10, 100);
  await saveKaraokeMakerDraft(userData, draftOf(one, 'hours'));
  const folder = path.join(userData, 'karaoke-maker');
  const file = fs
    .readdirSync(folder)
    .find((name) =>
      fs.readFileSync(path.join(folder, name), 'utf8').includes('"hours"'),
    );
  fs.writeFileSync(path.join(folder, String(file)), '{"half a dra');

  expect(adopted(one)).toBeUndefined();
  await saveKaraokeMakerDraft(userData, draftOf(one, 'empty'));

  const aside = fs
    .readdirSync(folder)
    .filter((name) => name.endsWith('.unreadable'));
  expect(aside).toHaveLength(1);
  expect(fs.readFileSync(path.join(folder, aside[0]), 'utf8')).toBe(
    '{"half a dra',
  );
});

it('finds a draft an older FluidEQ saved with the time rounded up', async () => {
  const one = song('Sent.mp3', 10, 700.8);
  const rounded = song('Sent.mp3', 10, 701);
  await saveKaraokeMakerDraft(userData, draftOf(rounded, 'from the Library'));
  expect(adopted(one)).toBe('from the Library');
  // And saves back to the same draft rather than starting a second one.
  await saveKaraokeMakerDraft(userData, draftOf(one, 'later'));
  expect(adopted(rounded)).toBe('later');
});
