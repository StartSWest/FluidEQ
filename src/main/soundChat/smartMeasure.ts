/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { WebContents } from 'electron';
import { clampDspSettings } from '../../common/dsp/chain';
import { portableDspCurve } from '../../common/dsp/dspChainPresetFile';
import type { ISoundDraftCheck } from '../../common/soundChat/soundChat';
import {
  albumFigures,
  albumStretch,
  pickAlbumSongs,
} from '../../common/soundChat/soundAlbum';
import type {
  ISmartMeasuredSong,
  ISmartProgress,
  ISmartSound,
  TSmartChecked,
  TSmartFailure,
  TSmartMeasured,
} from '../../common/smartPreset/smartRun';
import { albumTags } from './soundAlbumTool';
import type { TSoundLibrary } from './soundLibrary';
import type { TSoundRender, TSoundRendered } from './soundRender';
import type { ISoundTrack } from './soundTools';

/**
 * Smart EQ's measuring, asked for by the window: a song or an album of the
 * Library measured without being heard, and a preset checked on a song
 * against the sound from before. The kind of measuring player, the choice
 * of an album's songs and the stretch of each are Tune with AI's own
 * (`soundRender.ts`, `soundAlbum.ts`), and the player itself is this one's
 * alone: it is stopped when a run ends, which must not be somebody else's
 * measurement ending. There is no chat here and no
 * assistant - the window decides what the figures mean (`smartPreset.ts`).
 *
 * One run at a time: a new one ends the one before.
 */

export interface ISmartMeasureDeps {
  library: TSoundLibrary;
  render: TSoundRender;
  pageOf(): WebContents | undefined;
  handle<T>(channel: string, refused: T, listener: (arg: unknown) => T): void;
  logger?: { warn(message: string): void };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A minute from a third of the way in, as a draft is checked (`soundTools.ts`). */
const checkStretch = (track: ISoundTrack) => {
  const whole = track.seconds ?? 180;
  const seconds = Math.min(60, whole);
  return {
    from: Math.max(0, Math.min(whole / 3, whole - seconds)),
    seconds,
  };
};

const soundOf = (raw: unknown): ISmartSound | undefined => {
  if (!isRecord(raw) || !isRecord(raw.settings)) {
    return undefined;
  }
  const curve = portableDspCurve(raw.curve);
  return {
    settings: clampDspSettings(raw.settings),
    ...(curve ? { curve } : {}),
  };
};

const createSmartMeasure = ({
  library,
  render,
  pageOf,
  handle,
  logger,
}: ISmartMeasureDeps) => {
  let running: AbortController | undefined;

  const began = (): AbortController => {
    running?.abort();
    running = new AbortController();
    return running;
  };
  const tell = (progress: ISmartProgress) =>
    pageOf()?.send('smart-eq-progress', progress);
  const over = (phase: ISmartProgress['phase']) =>
    tell({ phase, title: '', done: 0, total: 0 });

  const measured = (
    track: ISoundTrack,
    stretch: { from: number; seconds: number },
    signal: AbortSignal,
    phase: ISmartProgress['phase'],
    step: [number, number],
    through?: ISmartSound,
  ): Promise<TSoundRendered> =>
    render.render({
      file: track.file,
      from: stretch.from,
      seconds: stretch.seconds,
      signal,
      ...(through ? { through } : {}),
      onProgress: (done, total, spectrumDb) =>
        tell({
          phase,
          title: track.title,
          done: step[0] * total + done,
          total: step[1] * total,
          ...(phase === 'measure' ? { spectrumDb } : {}),
        }),
    });

  const measure = async (raw: unknown): Promise<TSmartMeasured> => {
    if (!isRecord(raw)) {
      return { ok: false, reason: 'not-found' };
    }
    const album =
      raw.kind === 'album' && typeof raw.key === 'string'
        ? library.album(raw.key)
        : undefined;
    const song =
      raw.kind === 'song' && typeof raw.id === 'string'
        ? library.track(raw.id)
        : undefined;
    const tracks = album?.tracks ?? (song ? [song] : []);
    if (tracks.length === 0) {
      return { ok: false, reason: 'not-found' };
    }
    const chosen = pickAlbumSongs(tracks);
    const { signal } = began();
    const songs: ISmartMeasuredSong[] = [];
    const missed: string[] = [];
    let failure: TSmartFailure | undefined;
    try {
      for (let at = 0; at < chosen.length && !failure; at += 1) {
        const track = chosen[at];
        // One at a time: the player that measures is one player.
        // eslint-disable-next-line no-await-in-loop
        const result = await measured(
          track,
          albumStretch(track.seconds),
          signal,
          'measure',
          [at, chosen.length],
        );
        if (result.ok) {
          songs.push({
            id: track.id,
            title: track.title,
            figures: result.figures,
          });
        } else if (
          result.reason === 'cancelled' ||
          result.reason === 'no-host'
        ) {
          failure = result.reason;
        } else {
          missed.push(track.title);
        }
      }
    } finally {
      over('measure');
    }
    const figures = albumFigures(songs.map((one) => one.figures));
    if (failure || !figures) {
      return { ok: false, reason: failure ?? 'unreadable' };
    }
    // Checked where the limiter works hardest and where it works least.
    const byLoudness = [...songs].sort(
      (a, b) =>
        (a.figures.integratedLufs ?? 0) - (b.figures.integratedLufs ?? 0),
    );
    const checkOn = [
      ...new Set([byLoudness[0].id, byLoudness[byLoudness.length - 1].id]),
    ];
    const tags = albumTags(tracks);
    const artist = album ? album.artist : song?.artist;
    return {
      ok: true,
      title: album ? album.title : (song?.title ?? ''),
      ...(artist ? { artist } : {}),
      figures,
      songs,
      total: tracks.length,
      genres: tags.genres ?? [],
      years: tags.years ?? [],
      checkOn,
      missed,
    };
  };

  const check = async (raw: unknown): Promise<TSmartChecked> => {
    const before = isRecord(raw) ? soundOf(raw.before) : undefined;
    const draft = isRecord(raw) ? soundOf(raw.draft) : undefined;
    const ids =
      isRecord(raw) && Array.isArray(raw.songs)
        ? raw.songs.filter((id): id is string => typeof id === 'string')
        : [];
    const tracks = ids
      .slice(0, 2)
      .map((id) => library.track(id))
      .filter((track): track is ISoundTrack => track !== undefined);
    if (!before || !draft || tracks.length === 0) {
      return { ok: false, reason: 'not-found' };
    }
    const { signal } = began();
    const checks: ISoundDraftCheck[] = [];
    const steps = tracks.length * 2;
    try {
      for (let at = 0; at < tracks.length; at += 1) {
        const track = tracks[at];
        const stretch = checkStretch(track);
        // eslint-disable-next-line no-await-in-loop -- one player, one render after another
        const was = await measured(
          track,
          stretch,
          signal,
          'check',
          [at * 2, steps],
          before,
        );
        if (!was.ok) {
          return { ok: false, reason: was.reason };
        }
        // eslint-disable-next-line no-await-in-loop
        const now = await measured(
          track,
          stretch,
          signal,
          'check',
          [at * 2 + 1, steps],
          draft,
        );
        if (!now.ok) {
          return { ok: false, reason: now.reason };
        }
        const { truePeakDbtp, integratedLufs, crestDb } = now.figures;
        // A stretch of silence checks nothing: the other song's check stands.
        if (
          truePeakDbtp !== undefined &&
          integratedLufs !== undefined &&
          crestDb !== undefined &&
          was.figures.integratedLufs !== undefined
        ) {
          checks.push({
            title: track.title,
            truePeakDbtp,
            crestDb,
            againstBeforeLu:
              Math.round((integratedLufs - was.figures.integratedLufs) * 10) /
              10,
          });
        }
      }
    } finally {
      over('check');
    }
    return { ok: true, checks };
  };

  const refused: Promise<TSmartMeasured> = Promise.resolve({
    ok: false,
    reason: 'failed',
  });
  handle<Promise<TSmartMeasured>>('smart-eq-measure', refused, (raw) =>
    measure(raw).catch((error: unknown): TSmartMeasured => {
      logger?.warn(`Smart EQ could not measure: ${String(error)}`);
      return { ok: false, reason: 'failed' };
    }),
  );
  handle<Promise<TSmartChecked>>(
    'smart-eq-check',
    Promise.resolve({ ok: false, reason: 'failed' }),
    (raw) =>
      check(raw).catch((error: unknown): TSmartChecked => {
        logger?.warn(`Smart EQ could not check a preset: ${String(error)}`);
        return { ok: false, reason: 'failed' };
      }),
  );
  handle('smart-eq-cancel', undefined, () => {
    running?.abort();
  });
  // A run is over: its measuring player goes, as a reply's does.
  handle('smart-eq-end', undefined, () => {
    render.stop().catch((error: unknown) => {
      logger?.warn(`Smart EQ's measuring host did not stop: ${String(error)}`);
    });
  });

  return {
    /** FluidEQ is quitting: the run ends and its player goes. */
    dispose: async () => {
      running?.abort();
      await render.stop();
    },
  };
};

export default createSmartMeasure;
