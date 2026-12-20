/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  addKaraokeTranslation,
  createKaraokeMakerProject,
  type IKaraokeMakerProject,
} from 'common/karaoke/makerProject';
import {
  alignKaraokeTranslation,
  alignKaraokeTranslationsToLines,
  karaokeMakerDraftIdOf,
  karaokeSongKey,
  karaokeSongKeyOfId,
  karaokeSongTranslationsOf,
} from 'common/karaoke/songTranslations';
import type { IKaraokeLine } from 'common/karaoke/types';

/**
 * A song's other languages, laid under any surface's lines: by the original
 * line's id where the surface carries the Maker's ids, by when the line
 * starts where it does not (the Library's LRC), and never under a line that
 * starts somewhere else. Every word was written for this test.
 */

const ORIGINAL = [
  'Ropes on the harbour wall',
  'Gulls over the ferry',
  'Home before the tide',
];
const STARTS = [1_000, 8_000, 12_000];

const lineAt = (index: number, id = `line-${index}`): IKaraokeLine => ({
  id,
  startMs: STARTS[index],
  endMs: STARTS[index] + 3_000,
  tokens: ORIGINAL[index].split(' ').map((text, at) => ({
    text,
    startsWord: true,
    startMs: STARTS[index] + at * 500,
    endMs: STARTS[index] + at * 500 + 450,
  })),
});

const original = (): IKaraokeMakerProject =>
  createKaraokeMakerProject({
    id: 'harbour-1-1',
    title: 'Harbour',
    assets: [],
    timingPrecision: 'word',
    lines: ORIGINAL.map((_, index) => lineAt(index)),
    pitch: { kind: 'none', reason: 'missing' },
    meta: { sourceFormat: 'lrc', gapMs: 0, language: 'en' },
  });

const translated = (): IKaraokeMakerProject => {
  const spanish = addKaraokeTranslation(
    original(),
    'Cuerdas en el muro del puerto\nGaviotas sobre el ferry\nA casa antes de la marea',
    'es',
  ).project;
  return addKaraokeTranslation(
    spanish,
    'Cordes sur le mur du port\nMouettes sur le ferry\nChez nous avant la marée',
    'fr',
  ).project;
};

const words = (line: IKaraokeLine | undefined) =>
  line?.tokens.map((token) => token.text).join(' ');

describe('the song key', () => {
  it('is the same for the Karaoke song, the Maker project and the Library track', () => {
    const key = karaokeSongKey(
      'harbour lights',
      4_408_398,
      1_786_501_908_000.4,
    );
    expect(key).toBe('harbour lights-4408398-1786501908000');
    expect(karaokeSongKeyOfId(`maker-${key}`)).toBe(key);
    // A Karaoke song's own id is the key already.
    expect(karaokeSongKeyOfId(key)).toBe(key);
    expect(karaokeMakerDraftIdOf(key)).toBe(`maker-${key}`);
  });
});

describe('the sheets a draft carries', () => {
  it('has one sheet per other language, keyed by the original line ids', () => {
    const project = translated();
    const translations = karaokeSongTranslationsOf(project);
    expect(translations.originalLanguage).toBe('en');
    expect(translations.sheets.map((sheet) => sheet.language)).toEqual([
      'es',
      'fr',
    ]);
    const ids = project.lyrics.lines.map((line) => line.id);
    translations.sheets.forEach((sheet) =>
      expect(sheet.lines.map((line) => line.id)).toEqual(ids),
    );
    expect(words(translations.sheets[0].lines[1])).toBe(
      'Gaviotas sobre el ferry',
    );
  });

  it('has no sheet for a draft with no other language', () => {
    expect(karaokeSongTranslationsOf(original()).sheets).toEqual([]);
    // Control: the same project with a language added has one.
    expect(karaokeSongTranslationsOf(translated()).sheets).not.toEqual([]);
  });
});

describe('laying a translation under a surface', () => {
  it('pairs by id when the surface carries the Maker ids', () => {
    const project = translated();
    const translations = karaokeSongTranslationsOf(project);
    // The surface's lines carry the project's ids but no times at all, so
    // only the id can pair them.
    const lines = project.lyrics.lines.map((line, index) => ({
      ...lineAt(index, line.id),
      startMs: undefined,
    }));
    const aligned = alignKaraokeTranslationsToLines(lines, translations);
    expect(aligned.map((sheet) => sheet.language)).toEqual(['es', 'fr']);
    expect(aligned[1].lines.map((line) => line.id)).toEqual(
      lines.map((line) => line.id),
    );
    expect(words(aligned[1].lines[2])).toBe('Chez nous avant la marée');
  });

  it('pairs by start where the ids are not the Maker ones', () => {
    const translations = karaokeSongTranslationsOf(translated());
    // An LRC stamps to the hundredth: 40 ms off is the same line.
    const lines = ORIGINAL.map((_, index) => ({
      ...lineAt(index, `file-${index}`),
      startMs: STARTS[index] + 40,
    }));
    const aligned = alignKaraokeTranslationsToLines(lines, translations);
    expect(aligned[0].lines.map((line) => line.id)).toEqual([
      'file-0',
      'file-1',
      'file-2',
    ]);
    expect(words(aligned[0].lines[0])).toBe('Cuerdas en el muro del puerto');
  });

  it('pairs nothing under a line that starts somewhere else', () => {
    const translations = karaokeSongTranslationsOf(translated());
    const shifted = (by: number) =>
      ORIGINAL.map((_, index) => ({
        ...lineAt(index, `file-${index}`),
        startMs: STARTS[index] + by,
      }));
    expect(alignKaraokeTranslationsToLines(shifted(400), translations)).toEqual(
      [],
    );
    // Control: the same lines a hundredth-rounding apart do pair.
    expect(
      alignKaraokeTranslationsToLines(shifted(100), translations),
    ).toHaveLength(2);
  });

  it('uses each translated line once, so a sung-again line gets no copy', () => {
    const translations = karaokeSongTranslationsOf(translated());
    const [sheet] = translations.sheets;
    const aligned = alignKaraokeTranslation(
      [
        { key: 'first', startMs: STARTS[1] },
        { key: 'again', startMs: STARTS[1] + 10 },
      ],
      sheet,
      translations.startsById,
    );
    expect(words(aligned.get('first'))).toBe('Gaviotas sobre el ferry');
    expect(aligned.has('again')).toBe(false);
  });
});
