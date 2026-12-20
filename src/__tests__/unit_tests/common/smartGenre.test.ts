/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { GENRE_RACKS, genreChainId } from '../../../common/dsp/genres';
import { DSP_PRESETS } from '../../../common/dsp/presets';
import {
  SMART_GENRE_TAGS,
  genreOfTags,
} from '../../../common/smartPreset/smartGenre';

describe("Smart EQ reads a record's genre from its tags", () => {
  it('knows a tag for every genre FluidEQ ships, and for nothing else', () => {
    const shipped = GENRE_RACKS.map((rack) => rack.id).sort();
    expect(Object.keys(SMART_GENRE_TAGS).sort()).toEqual(shipped);
  });

  it('gives no spelling to two genres', () => {
    const all = Object.values(SMART_GENRE_TAGS).flat();
    expect(all.filter((tag, index) => all.indexOf(tag) !== index)).toEqual([]);
  });

  it("answers with a preset's own id, which the presets have", () => {
    Object.keys(SMART_GENRE_TAGS).forEach((id) => {
      const [tag] = SMART_GENRE_TAGS[id];
      const chain = genreOfTags([tag]);
      const rack = GENRE_RACKS.find((one) => one.id === id);
      expect(rack && genreChainId(rack)).toBe(chain);
      expect(chain).toBeDefined();
      expect(DSP_PRESETS.some((preset) => preset.id === chain)).toBe(true);
    });
  });

  it.each([
    ['Funk', 'funk'],
    ['Funk / Soul', 'funk'],
    ['Hip-Hop/Rap', 'hiphop'],
    ['hip hop', 'hiphop'],
    ['R&B', 'rnb'],
    ['Drum & Bass', 'drum-bass'],
    ['Música Latina', 'latin'],
    ['Alternative Rock, Indie', 'alternativeRock'],
    ['Heavy Metal', 'metal'],
    ['K-Pop', 'kPop'],
  ])('reads %s as %s', (tag, chain) => {
    expect(genreOfTags([tag])).toBe(chain);
  });

  it('takes the longest name where two start a tag: Pop Rock is not Pop', () => {
    expect(genreOfTags(['Pop Rock'])).toBe('popRock');
    // The control: the shorter name alone is its own genre.
    expect(genreOfTags(['Pop'])).toBe('pop');
  });

  it('names no genre for a tag it does not know', () => {
    expect(genreOfTags(['Podcast'])).toBeUndefined();
    expect(genreOfTags(['Other'])).toBeUndefined();
    expect(genreOfTags([])).toBeUndefined();
    // A word inside another word is not that word: "Popular" is not Pop.
    expect(genreOfTags(['Popular'])).toBeUndefined();
  });

  it('takes the first tag that names a genre, in the order given', () => {
    expect(genreOfTags(['Misc', 'Salsa', 'Rock'])).toBe('salsa');
  });
});
