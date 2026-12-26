/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import en, { type Dictionary, type TranslationKey } from 'common/i18n/en';
import ko from 'common/i18n/ko';
import zhHant from 'common/i18n/zh-Hant';
import { fromApoText } from 'common/dsp/apoEqFormat';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { toDspChainPresetFile } from 'common/dsp/dspChainPresetFile';
import { GENRE_NOTES } from 'common/dsp/genreNotes';

const catalogs: [string, Dictionary][] = [
  ['ko', ko],
  ['zh-Hant', zhHant],
];
const keys = Object.keys(en) as TranslationKey[];
const normalizeNumber = (value: string) =>
  value.replace(/\s/g, '').replace(/−/g, '-');

const englishResidual = (key: string, value: string): string[] => {
  // A game keeps its own title in every locale, as a band keeps its name:
  // the 2.4 tour names the Gaming Lab's Heroes of the Storm mix.
  let text = value
    .replace(/\bThe Killers\b/g, '')
    .replace(/\bHeroes of the Storm\b/g, '')
    .replace(/https?:\S+/g, '');
  const genre = /^genre\.([^.]+)\./.exec(key)?.[1];
  // Reference titles and credited artists keep their canonical spelling in
  // every locale. "How You Like That" is a recording, not echoed English
  // prose. Protect only the names actually listed for this genre; the rest
  // of the paragraph must still pass the untranslated-sentence check.
  const recordings = genre ? (GENRE_NOTES[genre]?.listen ?? []) : [];
  recordings.forEach((recording) => {
    recording.split(' — ').forEach((name) => {
      text = text.split(name).join('');
    });
  });
  const phrases = text.match(/\b[A-Za-z]+(?:[\s,;:]+[A-Za-z]+){3,}\b/g) ?? [];
  return phrases.filter((phrase) =>
    /\b(?:the|your|is|are|was|were|this|that|each|every|when|then|press|open|ready|listen|say|could|will)\b/i.test(
      phrase,
    ),
  );
};

it('keeps known reference names while still detecting untranslated prose beside them', () => {
  expect(
    englishResidual('genre.kPop.story', '한국어 How You Like That 한국어'),
  ).toEqual([]);
  expect(
    englishResidual(
      'genre.kPop.story',
      '한국어 How You Like That 한국어 This sentence is not translated',
    ),
  ).toEqual(['This sentence is not translated']);
  // A reference name is not a blanket phrase exemption elsewhere in the app.
  expect(englishResidual('unrelated.key', 'How You Like That')).toEqual([
    'How You Like That',
  ]);
});

// A keyboard chord is the keys' own names, which both catalogues keep as the
// keyboard prints them (their `graph.scene.camera.key.*` say Ctrl, Alt and
// Shift), as the note scale and product names stay unchanged.
const KEY = String.raw`(?:Ctrl|Alt|Shift|Tab|Esc|Enter|Space|F\d{1,2}|[A-Z0-9])`;
const KEY_CHORD = new RegExp(`^${KEY}(?:\\+${KEY})+$`);

/**
 * Unit symbols, which are not words of English: a readout such as
 * "{hz} Hz · {slope} dB/oct" is the same in a catalogue that keeps the
 * symbols, as Korean's keeps "dB/oct" in its other slope readouts.
 */
const UNITS: ReadonlySet<string> = new Set([
  'Hz',
  'kHz',
  'dB',
  'dBFS',
  'dBTP',
  'LUFS',
  'LU',
  'ms',
  'oct',
]);

/**
 * Names the catalogues keep in English on purpose: Korean and Traditional
 * Chinese call the panel "Auto EQ" (`autoEq.title`), so What's New's
 * "EQ · AUTO EQ" kicker is the app's own name there, not untranslated prose.
 */
const KEPT_NAMES: ReadonlySet<string> = new Set(['EQ', 'AUTO', 'Auto', 'DSP']);

/**
 * What the two import boxes show as the text to paste: lines of a file, which
 * the importers read by these exact words. Translated ("필터: … 게인") they
 * show a line the app itself refuses, so every catalogue keeps them as the
 * file writes them. Whole values, so English beside one is still caught.
 */
const FILE_TEXT: ReadonlySet<string> = new Set([
  '"format": "fluideq-dsp-chain", ...',
  'Filter: ON PK Fc 1200 Hz Gain -2.1 dB Q 1.41',
]);

/** An English source handed back unchanged, as a whole translation. */
const isCopiedProse = (source: string, translated: string): boolean => {
  if (
    source !== translated ||
    /^(?:[A-G][♯♭]?\s*)+$/.test(source) ||
    KEY_CHORD.test(source) ||
    FILE_TEXT.has(source)
  ) {
    return false;
  }
  if (source === 'FluidEQ Audio Processing Engine') {
    return false;
  }
  const words = (
    source.replace(/\{\w+\}/g, '').match(/\b[A-Za-z]+\b/g) ?? []
  ).filter((word) => !UNITS.has(word) && !KEPT_NAMES.has(word));
  return words.length >= 3;
};

it('lets a kicker of kept names stand, and still catches a sentence round them', () => {
  expect(isCopiedProse('EQ · AUTO EQ', 'EQ · AUTO EQ')).toBe(false);
  // The control: the same names inside English prose are copied prose.
  expect(
    isCopiedProse('Open Auto EQ on the EQ page', 'Open Auto EQ on the EQ page'),
  ).toBe(true);
});

it('lets a keyboard chord stand as it is, and still catches a sentence round one', () => {
  expect(isCopiedProse('Ctrl+Shift+I', 'Ctrl+Shift+I')).toBe(false);
  // The control: the same chord inside English prose is copied prose.
  expect(
    isCopiedProse('Press Ctrl+Shift+I to fix', 'Press Ctrl+Shift+I to fix'),
  ).toBe(true);
  expect(isCopiedProse('Ctrl Shift Escape', 'Ctrl Shift Escape')).toBe(true);
});

it('lets a readout of numbers and unit symbols stand, and still catches words round them', () => {
  expect(
    isCopiedProse('{hz} Hz · {slope} dB/oct', '{hz} Hz · {slope} dB/oct'),
  ).toBe(false);
  // The control: the same symbols inside English prose are copied prose.
  expect(
    isCopiedProse(
      'Cut below {hz} Hz at {slope} dB/oct',
      'Cut below {hz} Hz at {slope} dB/oct',
    ),
  ).toBe(true);
});

it('lets a line of a preset file stand, and still catches a sentence round one', () => {
  const line = 'Filter: ON PK Fc 1200 Hz Gain -2.1 dB Q 1.41';
  expect(isCopiedProse(line, line)).toBe(false);
  // The control: the same line inside English prose is copied prose.
  expect(isCopiedProse(`Paste ${line}`, `Paste ${line}`)).toBe(true);
});

describe.each(catalogs)('%s catalog contracts', (_code, dictionary) => {
  it('has exactly the canonical keys, including concurrently added features', () => {
    expect(Object.keys(dictionary).sort()).toEqual([...keys].sort());
  });

  it('preserves the line breaks that split guide steps and paragraphs', () => {
    expect(
      keys.filter(
        (key) =>
          (dictionary[key].match(/\n/g) ?? []).length !==
          (en[key].match(/\n/g) ?? []).length,
      ),
    ).toEqual([]);
  });

  it('preserves technical measurements rather than dropping or changing them', () => {
    const missing = keys.flatMap((key) => {
      const numbers =
        en[key].match(
          /[-+−]?\d+(?:\.\d+)?\s*(?:dBTP|dBFS|dB|LUFS|kHz|Hz|ms|MB|GB|Mb\/s)\b/g,
        ) ?? [];
      return numbers
        .filter(
          (number) =>
            !normalizeNumber(dictionary[key]).includes(normalizeNumber(number)),
        )
        .map((number) => `${key}: ${number}`);
    });
    expect(missing).toEqual([]);
  });

  it('does not count copied English prose as a completed translation', () => {
    // A service can echo an entire batch while retaining every key and token.
    // Product names, the musical note scale and keyboard chords
    // deliberately stay unchanged (`isCopiedProse`).
    const copied = keys.filter((key) =>
      isCopiedProse(en[key], dictionary[key]),
    );
    expect(copied).toEqual([]);
  });

  it('shows import examples the importers can read', () => {
    const { bands, skipped } = fromApoText(
      dictionary['dsp.eqImport.placeholder'],
    );
    expect(skipped).toBe(0);
    expect(bands).toHaveLength(1);
    expect(bands[0]).toMatchObject({
      type: 'PK',
      frequency: 1200,
      gainDb: -2.1,
      quality: 1.41,
    });
    // The chain's example is the opening of a file, not a whole one: what it
    // shows must be what a saved chain says.
    const [opening] = dictionary['dsp.chainImport.placeholder'].split(',');
    expect(toDspChainPresetFile('', DSP_DEFAULTS)).toContain(opening);
  });

  it('does not leave English sentences inside partly translated paragraphs', () => {
    // Check paragraphs too: exact-value comparison misses a translated opening
    // followed by an echoed English sentence. Product names are not prose.
    const residual = keys.flatMap((key) => {
      return englishResidual(key, dictionary[key]).map(
        (phrase) => `${key}: ${phrase}`,
      );
    });
    expect(residual).toEqual([]);
  });
  it('preserves provider, product and format names people must recognize', () => {
    const brands = [
      'FluidEQ',
      'Equalizer APO',
      'Buy Me a Coffee',
      'Stripe',
      'Supabase',
      'Resend',
      'GitHub',
      'Razer Chroma',
      'Razer Synapse',
      'OPRA',
      'AutoEq',
      'Claude Code',
      'Squiglink',
      'YouTube',
      'Bandcamp',
      'Twitch',
      'Suno',
      'UltraStar',
    ];
    const normalized = (value: string) =>
      value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const missing = keys.flatMap((key) =>
      brands
        .filter(
          (brand) =>
            new RegExp(`\\b${brand}\\b`).test(en[key]) &&
            !normalized(dictionary[key]).includes(normalized(brand)),
        )
        .map((brand) => `${key}: ${brand}`),
    );
    expect(missing).toEqual([]);
  });
});
