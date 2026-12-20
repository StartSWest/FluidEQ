/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * A song's or an album's own preset: kept in FluidEQ's folder always, and
 * beside the music where the Library knows the song and the folder takes a
 * file; read back whole, with what it and this FluidEQ do not share.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { portableDspChainSettings } from 'common/dsp/dspChainPresetFile';
import {
  RECORD_PRESETS_FILENAME,
  RECORD_PRESETS_LOAD,
  RECORD_PRESETS_PUT,
  RECORD_PRESETS_REMOVE,
  readRecordPreset,
  recordAlbumFileName,
  rackStages,
  recordPresetGaps,
  recordPresetId,
  type IRecordOf,
  type IRecordPreset,
  type IRecordPresetPut,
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

const settings = portableDspChainSettings(DSP_DEFAULTS);
const presetFor = (record: IRecordOf): IRecordPreset => ({
  id: recordPresetId(record.kind, record.key),
  name: record.name,
  settings,
  record,
  stages: rackStages(settings),
});

const set = (inLibrary = true) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-record-'));
  const music = path.join(dir, 'music');
  const data = path.join(dir, 'data');
  fs.mkdirSync(music);
  fs.mkdirSync(data);
  const song = path.join(music, '02 Rolling star.mp3');
  fs.writeFileSync(song, 'x');
  const frame = {};
  const sender = { mainFrame: frame };
  const window = { isDestroyed: () => false, webContents: sender };
  const ipc = registerRecordPresetsIpc({
    getMainWindow: () => window as never,
    userDataDir: data,
    karaokeFile: async () => undefined,
    getLibrary: () =>
      inLibrary
        ? {
            answer: ({ ids }) =>
              ids.includes('t2') ? [{ id: 't2', path: song }] : [],
          }
        : undefined,
    logger: { warn: jest.fn(), error: jest.fn() },
  });
  const call = (channel: string, arg?: unknown, from: unknown = sender) =>
    mockHandlers.get(channel)?.({ sender: from, senderFrame: frame }, arg);
  return { music, data, call, ipc };
};

const songRecord: IRecordOf = {
  kind: 'song',
  key: 't2',
  name: 'Rolling star - YUI',
};
const albumRecord: IRecordOf = {
  kind: 'album',
  key: 'cant buy my love\u001fyui',
  name: "CAN'T BUY MY LOVE - YUI",
  trackId: 't2',
};

describe("a record's own preset", () => {
  it('is kept in FluidEQ’s folder and beside the song, under the song’s name', () => {
    const { music, data, call, ipc } = set();
    const put = call(
      RECORD_PRESETS_PUT,
      presetFor(songRecord),
    ) as IRecordPresetPut;
    expect(put.beside).toBe(true);
    const beside = path.join(music, '02 Rolling star.mp3.fluideq.json');
    expect(
      readRecordPreset(JSON.parse(fs.readFileSync(beside, 'utf8'))),
    ).toEqual(put.preset);
    expect(
      JSON.parse(
        fs.readFileSync(path.join(data, RECORD_PRESETS_FILENAME), 'utf8'),
      ),
    ).toHaveLength(1);
    expect(call(RECORD_PRESETS_LOAD)).toEqual([put.preset]);
    ipc.dispose();
  });

  it('keeps an album’s in the folder of one of its songs', () => {
    const { music, call, ipc } = set();
    const put = call(
      RECORD_PRESETS_PUT,
      presetFor(albumRecord),
    ) as IRecordPresetPut;
    expect(put.beside).toBe(true);
    expect(
      fs.existsSync(path.join(music, recordAlbumFileName(albumRecord.key))),
    ).toBe(true);
    ipc.dispose();
  });

  it('is kept in FluidEQ’s folder alone where the Library does not know the song', () => {
    const { music, call, ipc } = set(false);
    const put = call(
      RECORD_PRESETS_PUT,
      presetFor(songRecord),
    ) as IRecordPresetPut;
    // The control for the first case: kept all the same, and said so.
    expect(put.beside).toBe(false);
    expect(fs.readdirSync(music)).toEqual(['02 Rolling star.mp3']);
    expect(call(RECORD_PRESETS_LOAD)).toHaveLength(1);
    ipc.dispose();
  });

  it('replaces itself, one to a record', () => {
    const { call, ipc } = set();
    call(RECORD_PRESETS_PUT, presetFor(songRecord));
    call(RECORD_PRESETS_PUT, { ...presetFor(songRecord), name: 'Again' });
    const all = call(RECORD_PRESETS_LOAD) as IRecordPreset[];
    expect(all.map((one) => one.name)).toEqual(['Again']);
    ipc.dispose();
  });

  it('refuses one whose id is not its record’s, and another page’s ask', () => {
    const { call, ipc } = set();
    expect(
      call(RECORD_PRESETS_PUT, {
        ...presetFor(songRecord),
        id: 'user-chain:mine',
      }),
    ).toBe(false);
    expect(call(RECORD_PRESETS_PUT, presetFor(songRecord), {})).toBe(false);
    expect(call(RECORD_PRESETS_LOAD)).toEqual([]);
    ipc.dispose();
  });

  it('removes its own file beside the music, and no other', () => {
    const { music, call, ipc } = set();
    const put = call(
      RECORD_PRESETS_PUT,
      presetFor(songRecord),
    ) as IRecordPresetPut;
    const beside = path.join(music, '02 Rolling star.mp3.fluideq.json');
    // A file of that name that is not this preset is somebody's: it stays.
    fs.writeFileSync(beside, '{"mine":true}');
    expect(call(RECORD_PRESETS_REMOVE, put.preset.id)).toBe(true);
    expect(fs.existsSync(beside)).toBe(true);
    expect(call(RECORD_PRESETS_LOAD)).toEqual([]);

    const again = call(
      RECORD_PRESETS_PUT,
      presetFor(songRecord),
    ) as IRecordPresetPut;
    expect(call(RECORD_PRESETS_REMOVE, again.preset.id)).toBe(true);
    expect(fs.existsSync(beside)).toBe(false);
    ipc.dispose();
  });

  it('says which filters it has that this FluidEQ lacks, and which are newer', () => {
    const whole = presetFor(songRecord);
    expect(recordPresetGaps(whole)).toEqual({ gone: [], added: [] });
    const [first, ...rest] = whole.stages;
    const read = readRecordPreset({
      ...whole,
      settings: { ...whole.settings, laterFilter: { enabled: true } },
      stages: [...rest, 'laterFilter'],
    });
    expect(read && recordPresetGaps(read)).toEqual({
      gone: ['laterFilter'],
      added: [first],
    });
  });
});
