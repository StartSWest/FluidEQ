/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A whole album as one reference: which of its songs stand for it, however
 * many it has, and what the measured ones have in common.
 */
import {
  SOUND_ALBUM_SECONDS,
  SOUND_ALBUM_SONGS,
  albumFigures,
  albumSpread,
  albumStretch,
  pickAlbumSongs,
} from 'common/soundChat/soundAlbum';
import { readSoundCard } from 'common/soundChat/soundChat';
import { DSP_DEFAULTS } from 'common/dsp/chain';

const song = (id: string, seconds: number, integratedLufs?: number) => ({
  id,
  seconds,
  ...(integratedLufs !== undefined ? { integratedLufs } : {}),
});

describe('the songs that stand for an album', () => {
  it('are never more than the limit, whatever the album holds', () => {
    const box = Array.from({ length: 120 }, (_, index) =>
      song(`s${index}`, 200, -20 + (index % 13)),
    );
    expect(pickAlbumSongs(box)).toHaveLength(SOUND_ALBUM_SONGS);
    // The control: a short record is taken whole.
    expect(pickAlbumSongs(box.slice(0, 4))).toHaveLength(4);
  });

  it('run from the quietest to the loudest, in the album order', () => {
    const album = [
      song('a', 200, -9),
      song('b', 200, -14),
      song('c', 200, -11),
      song('d', 200, -18),
      song('e', 200, -10),
      song('f', 200, -12),
      song('g', 200, -13),
      song('h', 200, -8),
    ];
    const picked = pickAlbumSongs(album).map((one) => one.id);
    expect(picked).toContain('d');
    expect(picked).toContain('h');
    expect(picked).toEqual([...picked].sort());
    // The same album gives the same songs.
    expect(pickAlbumSongs(album).map((one) => one.id)).toEqual(picked);
  });

  it('leave the interludes out while real songs remain', () => {
    const album = [
      song('intro', 40, -25),
      ...Array.from({ length: 8 }, (_, index) => song(`s${index}`, 220, -12)),
      song('skit', 30, -30),
    ];
    const picked = pickAlbumSongs(album).map((one) => one.id);
    expect(picked).not.toContain('intro');
    expect(picked).not.toContain('skit');
  });

  it('are spread through the running order where loudness is unknown', () => {
    const album = Array.from({ length: 11 }, (_, index) =>
      song(`s${String(index).padStart(2, '0')}`, 200),
    );
    expect(pickAlbumSongs(album).map((one) => one.id)).toEqual([
      's00',
      's03',
      's05',
      's08',
      's10',
    ]);
  });

  it('are measured past the intro and never past the end', () => {
    expect(albumStretch(300)).toEqual({
      from: 60,
      seconds: SOUND_ALBUM_SECONDS,
    });
    expect(albumStretch(100)).toEqual({ from: 0, seconds: 100 });
  });
});

describe('an album as one sound', () => {
  const quiet = {
    seconds: 120,
    spectrumDb: [-30, -20, -40],
    integratedLufs: -16,
    truePeakDbtp: -3,
  };
  const loud = {
    seconds: 120,
    spectrumDb: [-20, -10, -20],
    integratedLufs: -8,
    truePeakDbtp: 1.5,
  };

  it('is the mean of its songs, with the highest of their peaks', () => {
    expect(albumFigures([quiet, loud])).toEqual({
      seconds: 240,
      spectrumDb: [-25, -15, -30],
      integratedLufs: -12,
      truePeakDbtp: 1.5,
    });
    expect(albumFigures([])).toBeUndefined();
  });

  it('says how far apart its songs are, level aside', () => {
    // The same shape 10 dB apart is one sound; only the last band differs.
    expect(albumSpread([quiet, loud])).toEqual({ bandsDb: 6.7, loudnessLu: 8 });
    expect(albumSpread([quiet, quiet]).bandsDb).toBe(0);
  });
});

describe("a draft's card with its sound", () => {
  const card = {
    card: 'draft',
    name: 'Disco (modified)',
    basis: 'measured',
    rows: [],
    curveOnly: false,
  };

  it('reads the sound back through the rack own clamp', () => {
    const read = readSoundCard({
      ...card,
      profile: {
        name: 'ignored',
        settings: { ...DSP_DEFAULTS, maximizer: { ceilingDb: 9000 } },
      },
    });
    expect(read?.card).toBe('draft');
    const profile = read?.card === 'draft' ? read.profile : undefined;
    expect(profile?.name).toBe('Disco (modified)');
    expect(profile?.settings.maximizer.ceilingDb).toBeLessThanOrEqual(0);
  });

  it('has none where the card held none, or held something else', () => {
    const plain = readSoundCard(card);
    expect(plain?.card === 'draft' ? plain.profile : 'x').toBeUndefined();
    const odd = readSoundCard({ ...card, profile: 'a string' });
    expect(odd?.card === 'draft' ? odd.profile : 'x').toBeUndefined();
  });
});
