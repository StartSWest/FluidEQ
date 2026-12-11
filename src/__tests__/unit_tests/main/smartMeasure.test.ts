/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_DEFAULTS, clampDspSettings } from '../../../common/dsp/chain';
import {
  SOUND_BAND_HZ,
  type ISoundFigures,
} from '../../../common/soundChat/soundChat';
import type {
  ISmartProgress,
  TSmartChecked,
  TSmartMeasured,
} from '../../../common/smartPreset/smartRun';
import createSmartMeasure from '../../../main/soundChat/smartMeasure';
import type { TSoundLibrary } from '../../../main/soundChat/soundLibrary';
import type {
  ISoundRenderAsk,
  TSoundRendered,
} from '../../../main/soundChat/soundRender';
import type { ISoundTrack } from '../../../main/soundChat/soundTools';

const figures = (lufs: number): ISoundFigures => ({
  seconds: 120,
  spectrumDb: SOUND_BAND_HZ.map(() => -30),
  integratedLufs: lufs,
  truePeakDbtp: -1,
  crestDb: -1 - lufs,
});

const song = (id: string, lufs: number, genre?: string): ISoundTrack => ({
  id,
  file: `D:/music/${id}.flac`,
  title: `Song ${id}`,
  artist: 'The Band',
  seconds: 200,
  integratedLufs: lufs,
  ...(genre ? { genre } : {}),
});

const ALBUM = [
  song('a', -18, 'Funk'),
  song('b', -9, 'Funk'),
  song('c', -14, 'Soul'),
  song('d', -12),
  song('e', -16),
  song('f', -11),
  song('g', -13),
];

/** What the player says it has read of a song after its first piece. */
const HEARD_SO_FAR = [-31, -30, -29];

const made = (
  rendered: (ask: ISoundRenderAsk) => TSoundRendered | Promise<TSoundRendered>,
) => {
  const handlers = new Map<string, (arg: unknown) => unknown>();
  const asks: ISoundRenderAsk[] = [];
  const told: ISmartProgress[] = [];
  let stops = 0;
  const library: TSoundLibrary = {
    find: () => [],
    track: (id) => ALBUM.find((one) => one.id === id),
    karaoke: async () => undefined,
    album: (key) =>
      key === 'the-album'
        ? { title: 'The Album', artist: 'The Band', tracks: ALBUM }
        : undefined,
  };
  createSmartMeasure({
    library,
    render: {
      render: async (ask) => {
        asks.push(ask);
        ask.onProgress?.(1, 2, HEARD_SO_FAR);
        return rendered(ask);
      },
      stop: async () => {
        stops += 1;
      },
    },
    pageOf: () =>
      ({
        send: (_channel: string, progress: ISmartProgress) =>
          told.push(progress),
      }) as never,
    handle: (channel, _refused, listener) => {
      handlers.set(channel, listener);
    },
  });
  return {
    asks,
    told,
    stops: () => stops,
    measure: (arg: unknown) =>
      handlers.get('smart-eq-measure')?.(arg) as Promise<TSmartMeasured>,
    check: (arg: unknown) =>
      handlers.get('smart-eq-check')?.(arg) as Promise<TSmartChecked>,
    cancel: () => handlers.get('smart-eq-cancel')?.(undefined),
    end: () => handlers.get('smart-eq-end')?.(undefined),
  };
};

const loudnessOf = (ask: ISoundRenderAsk): number =>
  ALBUM.find((one) => one.file === ask.file)?.integratedLufs ?? -14;

describe("Smart EQ's measuring", () => {
  it('tells the window what a song reads as so far, and not what a check reads', async () => {
    const run = made((ask) => ({
      ok: true,
      figures: figures(loudnessOf(ask)),
    }));
    await run.measure({ kind: 'song', id: 'c' });
    const measuring = run.told.filter(
      (one) => one.phase === 'measure' && one.total > 0,
    );
    expect(measuring).toHaveLength(1);
    expect(measuring[0].spectrumDb).toEqual(HEARD_SO_FAR);

    const sound = { settings: {}, curve: undefined };
    await run.check({ songs: ['c'], before: sound, draft: sound });
    const checking = run.told.filter(
      (one) => one.phase === 'check' && one.total > 0,
    );
    expect(checking.length).toBeGreaterThan(0);
    checking.forEach((one) => expect(one).not.toHaveProperty('spectrumDb'));
  });

  it('measures one song by its id, and checks a preset on that song', async () => {
    const run = made((ask) => ({
      ok: true,
      figures: figures(loudnessOf(ask)),
    }));
    const measured = await run.measure({ kind: 'song', id: 'c' });
    expect(measured).toMatchObject({
      ok: true,
      title: 'Song c',
      artist: 'The Band',
      total: 1,
      genres: ['Soul'],
      checkOn: ['c'],
      missed: [],
    });
    expect(run.asks).toHaveLength(1);
    expect(run.asks[0].through).toBeUndefined();
    // Progress from the first piece, and taken down at the end.
    expect(run.told[0]).toMatchObject({ phase: 'measure', title: 'Song c' });
    expect(run.told[run.told.length - 1]).toMatchObject({ total: 0 });
  });

  it('measures every song of an album, and checks on its quietest and loudest', async () => {
    const run = made((ask) => ({
      ok: true,
      figures: figures(loudnessOf(ask)),
    }));
    const measured = await run.measure({ kind: 'album', key: 'the-album' });
    if (!measured.ok) {
      throw new Error('not measured');
    }
    // All seven: an album is made of all its songs, the first twenty of a
    // longer one (`soundChatAlbum.test.ts` holds the limit).
    expect(measured.songs).toHaveLength(7);
    expect(measured.total).toBe(7);
    expect(measured.title).toBe('The Album');
    // The commonest tag first.
    expect(measured.genres).toEqual(['Funk', 'Soul']);
    expect(measured.checkOn).toEqual(['a', 'b']);
    // The album as one sound: the mean of what was measured.
    expect(measured.figures.spectrumDb).toHaveLength(SOUND_BAND_HZ.length);
  });

  it('answers not-found for a record the Library does not have', async () => {
    const run = made(() => ({ ok: true, figures: figures(-14) }));
    expect(await run.measure({ kind: 'song', id: 'nope' })).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(await run.measure({ kind: 'album', key: 'nope' })).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(await run.measure('a path')).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(run.asks).toHaveLength(0);
  });

  it('goes on past a song that will not open, and names it', async () => {
    const run = made((ask) =>
      ask.file.endsWith('a.flac')
        ? { ok: false, reason: 'unreadable' }
        : { ok: true, figures: figures(loudnessOf(ask)) },
    );
    const measured = await run.measure({ kind: 'album', key: 'the-album' });
    expect(measured).toMatchObject({ ok: true, missed: ['Song a'] });
    // The control: with every song unreadable there is nothing to answer.
    const none = made(() => ({ ok: false, reason: 'unreadable' }));
    expect(await none.measure({ kind: 'album', key: 'the-album' })).toEqual({
      ok: false,
      reason: 'unreadable',
    });
  });

  it("stops at the member's Cancel", async () => {
    const run = made((ask) => {
      // Cancelled while the first song is measured.
      run.cancel();
      return ask.signal.aborted
        ? { ok: false, reason: 'cancelled' }
        : { ok: true, figures: figures(-14) };
    });
    expect(await run.measure({ kind: 'album', key: 'the-album' })).toEqual({
      ok: false,
      reason: 'cancelled',
    });
    expect(run.asks).toHaveLength(1);
  });

  it('checks a preset against the sound from before, song by song', async () => {
    const before = {
      settings: clampDspSettings({ ...DSP_DEFAULTS, enabled: false }),
    };
    const draft = {
      settings: clampDspSettings({ ...DSP_DEFAULTS, enabled: true }),
    };
    const run = made((ask) => ({
      ok: true,
      // The draft plays 1.5 LU louder than the sound from before.
      figures: figures(ask.through?.settings.enabled ? -12.5 : -14),
    }));
    const checked = await run.check({ songs: ['a', 'b'], before, draft });
    expect(checked).toEqual({
      ok: true,
      checks: [
        {
          title: 'Song a',
          truePeakDbtp: -1,
          crestDb: 11.5,
          againstBeforeLu: 1.5,
        },
        {
          title: 'Song b',
          truePeakDbtp: -1,
          crestDb: 11.5,
          againstBeforeLu: 1.5,
        },
      ],
    });
    // Each song twice, through a profile each time, on the same stretch.
    expect(run.asks).toHaveLength(4);
    expect(run.asks.every((ask) => ask.through !== undefined)).toBe(true);
    expect(run.asks[0].from).toBe(run.asks[1].from);
    expect(run.told.some((one) => one.phase === 'check')).toBe(true);
  });

  it('refuses a check with no song or no sound to check', async () => {
    const run = made(() => ({ ok: true, figures: figures(-14) }));
    const sound = { settings: clampDspSettings(DSP_DEFAULTS) };
    expect(await run.check({ songs: [], before: sound, draft: sound })).toEqual(
      { ok: false, reason: 'not-found' },
    );
    expect(await run.check({ songs: ['a'], before: sound })).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(run.asks).toHaveLength(0);
  });

  it('lets its measuring player go when the run says it is over', () => {
    const run = made(() => ({ ok: true, figures: figures(-14) }));
    expect(run.stops()).toBe(0);
    run.end();
    expect(run.stops()).toBe(1);
  });
});
