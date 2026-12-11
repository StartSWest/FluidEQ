/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Music that arrives with its sound: a FluidEQ whose own folder is empty
 * takes up the presets standing beside a song, keyed to its own Library.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { portableDspChainSettings } from 'common/dsp/dspChainPresetFile';
import { albumKey } from 'common/library/grouping';
import {
  RECORD_PRESETS_BESIDE,
  RECORD_PRESETS_LOAD,
  RECORD_PRESETS_PUT,
  recordPresetId,
  type IRecordOf,
  type IRecordPreset,
} from 'common/recordPresets';
import registerRecordPresetsIpc from 'main/recordPresets';

type THandler = (event: unknown, arg?: unknown) => unknown;
const mockHandlers = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));

const tags = { album: "CAN'T BUY MY LOVE", artist: 'YUI' };
const settings = portableDspChainSettings(DSP_DEFAULTS);
const presetFor = (record: IRecordOf): IRecordPreset => ({
  id: recordPresetId(record.kind, record.key),
  name: record.name,
  settings,
  record,
  stages: Object.keys(settings),
});

/** One FluidEQ: its own data folder, and its own id for the same file. */
const computer = (
  root: string,
  song: string,
  trackId: string,
  karaoke: Record<string, string> = {},
) => {
  const data = fs.mkdtempSync(path.join(root, 'data-'));
  const frame = {};
  const sender = { mainFrame: frame };
  const ipc = registerRecordPresetsIpc({
    getMainWindow: () =>
      ({ isDestroyed: () => false, webContents: sender }) as never,
    userDataDir: data,
    karaokeFile: async (songId) =>
      karaoke[songId] ? { file: karaoke[songId], title: songId } : undefined,
    getLibrary: () => ({
      answer: ({ ids }) =>
        ids.includes(trackId) ? [{ id: trackId, path: song, ...tags }] : [],
    }),
    logger: { warn: jest.fn(), error: jest.fn() },
  });
  const call = (channel: string, arg?: unknown) =>
    mockHandlers.get(channel)?.({ sender, senderFrame: frame }, arg);
  return { call, ipc };
};

describe('the presets beside a song', () => {
  it('are taken up once by a FluidEQ that has never seen them', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const song = path.join(root, '02 Rolling star.mp3');
    fs.writeFileSync(song, 'x');
    const album = albumKey(tags);

    // Where they were tuned: the song is `old-7` in that Library.
    const first = computer(root, song, 'old-7');
    first.call(
      RECORD_PRESETS_PUT,
      presetFor({ kind: 'song', key: 'old-7', name: 'Rolling star - YUI' }),
    );
    first.call(
      RECORD_PRESETS_PUT,
      presetFor({
        kind: 'album',
        key: album,
        name: "CAN'T BUY MY LOVE - YUI",
        trackId: 'old-7',
      }),
    );
    // There they are known already: nothing is taken up twice.
    expect(await first.call(RECORD_PRESETS_BESIDE, 'old-7')).toEqual([]);
    first.ipc.dispose();

    // Another FluidEQ, the same files: the song is `new-3` here.
    const second = computer(root, song, 'new-3');
    const taken = (await second.call(
      RECORD_PRESETS_BESIDE,
      'new-3',
    )) as IRecordPreset[];
    expect(
      taken.map((one) => [one.record.kind, one.record.key, one.id]),
    ).toEqual([
      ['song', 'new-3', recordPresetId('song', 'new-3')],
      ['album', album, recordPresetId('album', album)],
    ]);
    expect(taken[0].name).toBe('Rolling star - YUI');
    expect(second.call(RECORD_PRESETS_LOAD)).toHaveLength(2);
    // Asked again, as every later play asks: taken already.
    expect(await second.call(RECORD_PRESETS_BESIDE, 'new-3')).toEqual([]);
    second.ipc.dispose();
  });

  it('are taken up once when two songs of an album ask together', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const song = path.join(root, '02 Rolling star.mp3');
    fs.writeFileSync(song, 'x');
    const first = computer(root, song, 'old-7');
    first.call(
      RECORD_PRESETS_PUT,
      presetFor({ kind: 'song', key: 'old-7', name: 'Rolling star - YUI' }),
    );
    first.ipc.dispose();
    const second = computer(root, song, 'new-3');
    const asked = await Promise.all([
      second.call(RECORD_PRESETS_BESIDE, 'new-3'),
      second.call(RECORD_PRESETS_BESIDE, 'new-3'),
    ]);
    expect(asked.flat()).toHaveLength(1);
    expect(second.call(RECORD_PRESETS_LOAD)).toHaveLength(1);
    second.ipc.dispose();
  });

  it('are never written into a folder that is no longer there', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const gone = path.join(root, 'Renamed since');
    const here = computer(root, path.join(gone, '02 Rolling star.mp3'), 't7');
    expect(
      here.call(
        RECORD_PRESETS_PUT,
        presetFor({ kind: 'song', key: 't7', name: 'Rolling star - YUI' }),
      ),
    ).toMatchObject({ beside: false });
    expect(fs.existsSync(gone)).toBe(false);
    here.ipc.dispose();
  });

  it('take up nothing from a file that is not one of FluidEQ’s', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const song = path.join(root, '02 Rolling star.mp3');
    fs.writeFileSync(song, 'x');
    fs.writeFileSync(
      path.join(root, '02 Rolling star.mp3.fluideq.json'),
      '{"name":"mine","settings":{}}',
    );
    const here = computer(root, song, 'new-3');
    expect(await here.call(RECORD_PRESETS_BESIDE, 'new-3')).toEqual([]);
    expect(here.call(RECORD_PRESETS_LOAD)).toEqual([]);
    here.ipc.dispose();
  });

  it('stand beside a Karaoke song too, and come back with it', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const song = path.join(root, 'Furry Old Lobster.mp3');
    fs.writeFileSync(song, 'x');
    const songId = 'furry old lobster-1-2';
    const key = `karaoke:${songId}`;
    const record: IRecordOf = {
      kind: 'song',
      key,
      name: 'Furry Old Lobster - Jonathan Coulton',
      player: 'karaoke',
    };
    const first = computer(root, song, 'none', { [songId]: song });
    expect(await first.call(RECORD_PRESETS_PUT, presetFor(record))).toEqual(
      expect.objectContaining({ beside: true }),
    );
    expect(fs.existsSync(`${song}.fluideq.json`)).toBe(true);
    first.ipc.dispose();

    // A FluidEQ that has never seen it: the Karaoke song brings it along.
    const second = computer(root, song, 'none', { [songId]: song });
    const taken = (await second.call(RECORD_PRESETS_BESIDE, {
      karaoke: key,
    })) as IRecordPreset[];
    expect(taken.map((one) => [one.id, one.record])).toEqual([
      [recordPresetId('song', key), record],
    ]);
    expect(await second.call(RECORD_PRESETS_BESIDE, { karaoke: key })).toEqual(
      [],
    );
    second.ipc.dispose();
  });

  it('are never written for a song another program plays', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-beside-'));
    const song = path.join(root, 'Still Alive.mp3');
    fs.writeFileSync(song, 'x');
    const here = computer(root, song, 'system:Spotify.exe:still alive:jc');
    const record: IRecordOf = {
      kind: 'song',
      key: 'system:Spotify.exe:still alive:jc',
      name: 'Still Alive - Jonathan Coulton',
      player: 'other',
    };
    expect(await here.call(RECORD_PRESETS_PUT, presetFor(record))).toEqual(
      expect.objectContaining({ beside: false }),
    );
    // Kept all the same, in FluidEQ's own folder.
    expect(here.call(RECORD_PRESETS_LOAD)).toHaveLength(1);
    expect(fs.readdirSync(root).filter((one) => one.endsWith('.json'))).toEqual(
      [],
    );
    here.ipc.dispose();
  });
});
