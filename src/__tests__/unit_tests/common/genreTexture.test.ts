/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { KNOB_EQ_VOICES } from '../../../common/dsp/knobEqStage';
import { GENRE_RACKS } from '../../../common/dsp/genres';
import {
  GENRE_TEXTURE,
  genreTextureFor,
} from '../../../common/soundChat/genreTexture';

/**
 * The knob EQ's Texture by genre (`genreTexture.ts`), the table Ivan approved
 * on 2026-12-13: a row for every genre preset and none for anything else,
 * each a real voice at an amount a tuning uses, or none with its reason.
 */
describe('the Texture each genre preset gets', () => {
  const genres = GENRE_RACKS.map((rack) => rack.id);

  it('has a row for every genre preset, and only for them', () => {
    expect(Object.keys(GENRE_TEXTURE).sort()).toEqual([...genres].sort());
  });

  it('gives a voice the knob EQ has, between 0.2 and 0.5, or none with a reason', () => {
    const voiced = Object.values(GENRE_TEXTURE).flatMap((row) =>
      row.voice === null ? [] : [row],
    );
    // Control: the table does choose voices; an all-none table passes the rest.
    expect(voiced).toHaveLength(35);
    Object.values(GENRE_TEXTURE).forEach((row) =>
      expect(row.why.length).toBeGreaterThan(10),
    );
    voiced.forEach((row) => {
      expect(KNOB_EQ_VOICES).toContain(row.voice);
      expect(row.amount).toBeGreaterThanOrEqual(0.2);
      expect(row.amount).toBeLessThanOrEqual(0.5);
    });
  });

  it('keeps Texture off where the genre research keeps harmonics off', () => {
    ['jazz', 'metal', 'classical', 'piano', 'hiphop', 'amapiano'].forEach(
      (genre) => expect(genreTextureFor(genre)?.voice).toBeNull(),
    );
    // Control: the styles whose records are the gear get it.
    expect(genreTextureFor('lofi')).toMatchObject({
      voice: 'tape',
      amount: 0.4,
    });
    expect(genreTextureFor('soul')).toMatchObject({ voice: 'valve' });
  });

  it('answers nothing for an id that is not a genre preset', () => {
    expect(genreTextureFor('empty')).toBeUndefined();
    expect(genreTextureFor('toString')).toBeUndefined();
    expect(genreTextureFor('constructor')).toBeUndefined();
  });
});
