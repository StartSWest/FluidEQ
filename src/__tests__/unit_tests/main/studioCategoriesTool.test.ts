/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The chat's choose_categories tool against a real project folder: the two
 * categories go where the Publish dialog reads them, everything else in the
 * notes stays, and they outlive the writes that rewrite the notes.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { PLUS_CATEGORIES } from '../../../common/plusGallery';
import {
  categoryGuideLines,
  readSceneCategories,
} from '../../../common/sceneCategoryGuide';
import { STUDIO_CATEGORIES_CONTRACT } from '../../../common/studioNotes';
import {
  clearVersionNote,
  markNotesPublished,
  readStudioNotes,
} from '../../../main/ipc/studioNotes';
import createCategoriesTool from '../../../main/studioChat/categoriesTool';
import {
  CATEGORIES_ASK,
  FIRST_VERSION_NOTE_ASK,
  noteAskWords,
  readNoteCategories,
  VERSION_NOTE_ASK,
} from '../../../main/studioChat/noteDue';

let folder: string;
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'categories-'));
});
afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

const notesFile = () => path.join(folder, 'studio-notes.json');
const choose = (categories: unknown) =>
  createCategoriesTool({
    project: () => ({ ok: true, id: 'record', folder }),
  }).call({ categories });

it('writes the two where the Publish dialog reads them, the better first', async () => {
  const result = await choose(['still-life', 'music']);
  expect(result.isError).toBeUndefined();
  expect(readStudioNotes(folder)?.categories).toEqual(['still-life', 'music']);
});

it('keeps every other key of the notes', async () => {
  const held = {
    schema: 1,
    description: 'a record player',
    whatsNew: { en: 'It spins', es: 'Gira' },
  };
  fs.writeFileSync(notesFile(), JSON.stringify(held));
  await choose(['music']);
  expect(JSON.parse(fs.readFileSync(notesFile(), 'utf8'))).toEqual({
    ...held,
    categories: ['music'],
  });
});

it('passes over a word that is no category, and refuses when none is', async () => {
  expect(readSceneCategories(['Records', 'music', 'music', 'cozy', 'space']))
    // Two, in the order said, none twice.
    .toEqual(['music', 'cozy']);
  const result = await choose(['records', 'vinyl']);
  expect(result.isError).toBe(true);
  expect(fs.existsSync(notesFile())).toBe(false);
});

it('outlives the line being taken out and a version going out', async () => {
  fs.writeFileSync(
    notesFile(),
    JSON.stringify({ description: 'd', whatsNew: 'It spins' }),
  );
  await choose(['music', 'party']);
  expect(clearVersionNote(folder)).toBe(true);
  expect(readStudioNotes(folder)?.categories).toEqual(['music', 'party']);
  expect(markNotesPublished(folder, 9)).toBe(true);
  expect(readStudioNotes(folder)).toMatchObject({
    published: 9,
    categories: ['music', 'party'],
  });
});

it('tells the chat every category there is, with what belongs in it', () => {
  PLUS_CATEGORIES.forEach((name) => {
    const line = categoryGuideLines()
      .split('\n')
      .find((each) => each.startsWith(`- ${name}: `));
    expect(line?.length).toBeGreaterThan(name.length + 10);
    expect(STUDIO_CATEGORIES_CONTRACT).toContain(name);
  });
});

it('is asked for with a first line, or alone where the line is there', () => {
  expect(readNoteCategories({ categories: true })).toBe(true);
  expect(readNoteCategories({ first: true })).toBe(false);
  expect(noteAskWords(undefined, true, true)).toBe(CATEGORIES_ASK);
  expect(noteAskWords(undefined, true)).toBe(FIRST_VERSION_NOTE_ASK);
  expect(FIRST_VERSION_NOTE_ASK).toContain('choose_categories');
  // The control: an update has its categories already.
  expect(VERSION_NOTE_ASK).not.toContain('choose_categories');
});
