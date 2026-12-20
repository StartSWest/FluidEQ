/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  SOUND_BAND_HZ,
  type ISoundMeasureCard,
} from '../../../../common/soundChat/soundChat';
import { HELP_PLAYING } from '../../../help/live/libraryFigureData';

/** The made-up song 2.7's walks tune: the one Help's Library plays. */
export const TUNE_SONG = HELP_PLAYING.title;
export const TUNE_ARTIST = HELP_PLAYING.artist ?? '';
export const MINUS = String.fromCharCode(0x2212);

/**
 * A finished master's long-term spectrum, per third octave: full under
 * 150 Hz, falling some 3.5 dB an octave through the mids and faster past
 * 12 kHz, as a warm record measures.
 */
const SPECTRUM = SOUND_BAND_HZ.map((hz) => {
  const octaves = Math.log2(hz / 120);
  const body = octaves < 0 ? -24 + 7 * Math.min(0, octaves + 1.3) : -24;
  const fall = Math.max(0, octaves) * 3.5;
  const air = Math.max(0, Math.log2(hz / 12000)) * 14;
  return Math.round((body - fall - air) * 10) / 10;
});

export const TUNE_MEASURE: ISoundMeasureCard = {
  card: 'measure',
  basis: 'measured',
  title: TUNE_SONG,
  artist: TUNE_ARTIST,
  figures: {
    seconds: (HELP_PLAYING.durationMs ?? 0) / 1000,
    spectrumDb: SPECTRUM,
    integratedLufs: -9.6,
    truePeakDbtp: -0.4,
    crestDb: 10.8,
    rangeLu: 6.1,
  },
};
