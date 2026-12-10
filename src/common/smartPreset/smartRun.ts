/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings, IEqSettings } from '../dsp/chain';
import type { ISoundDraftCheck, ISoundFigures } from '../soundChat/soundChat';

/**
 * What the window and main say to each other while Smart EQ makes a preset.
 * Main measures - it has the Library's files and the measuring player - and
 * the window decides and puts the draft on, as it does for Tune with AI.
 * A song is named by the Library's id and an album by its key: no path
 * crosses either way.
 */

/** What Smart EQ is asked to make a preset for. */
export type TSmartReference =
  { kind: 'song'; id: string } | { kind: 'album'; key: string };

export interface ISmartMeasuredSong {
  id: string;
  title: string;
  figures: ISoundFigures;
}

export type TSmartFailure =
  'not-found' | 'no-host' | 'unreadable' | 'cancelled' | 'failed';

export type TSmartMeasured =
  | {
      ok: true;
      title: string;
      artist?: string;
      /** The reference as one sound: a song's figures, or an album's mean. */
      figures: ISoundFigures;
      /** Each measured song on its own; one, for a song. */
      songs: ISmartMeasuredSong[];
      /** How many songs the album has; 1 for a song. */
      total: number;
      /** The record's own genre tags, the commonest first, and its years. */
      genres: string[];
      years: number[];
      /** The songs a preset is checked on: the quietest and the loudest. */
      checkOn: string[];
      /** Songs that were chosen and could not be opened, by title. */
      missed: string[];
    }
  | { ok: false; reason: TSmartFailure };

export interface ISmartSound {
  settings: IDspSettings;
  curve?: IEqSettings;
}

export interface ISmartCheckAsk {
  songs: string[];
  /** The sound from before, and the preset to check against it. */
  before: ISmartSound;
  draft: ISmartSound;
}

export type TSmartChecked =
  | { ok: true; checks: ISoundDraftCheck[] }
  | { ok: false; reason: TSmartFailure };

/** How far a measurement or a check has got; nothing running at total 0. */
export interface ISmartProgress {
  phase: 'measure' | 'check';
  title: string;
  done: number;
  total: number;
  /**
   * While a song is measured: its third-octave spectrum as read so far,
   * for the graph's points (`renderer/soundChat/tuneDust.ts`). Not sent
   * for a check, which reads a preset and not a record.
   */
  spectrumDb?: number[];
}
