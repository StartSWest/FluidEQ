/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, renderHook, waitFor } from '@testing-library/react';
import {
  createKaraokeMakerProject,
  serializeKaraokeMakerProject,
} from 'common/karaoke/makerProject';
import type { IKaraokeSong } from 'common/karaoke/types';
import useKaraokeMakerProject from 'renderer/karaoke/useKaraokeMakerProject';
import { useMakerProjectFiles } from 'renderer/karaoke/useMakerProjectFiles';

/** A project or lyrics file opened over the song on the bench. */

jest.mock('renderer/karaoke/makerAnalysis', () => ({
  extractKaraokeMakerWaveform: () =>
    Promise.resolve({ waveform: [0.1, 0.2], durationMs: 30_000 }),
}));

const songOf = (id: string): IKaraokeSong => ({
  id,
  title: id,
  artist: 'Tester',
  durationMs: 30_000,
  assets: [],
  lines: [],
  timingPrecision: 'none',
  pitch: { kind: 'none', reason: 'missing' },
  meta: { sourceFormat: 'plain', gapMs: 0 },
});
const save = jest.fn(async (_draft: { id: string; title: string }) => {});
const nothing = () => undefined;

const bench = async () => {
  const view = renderHook(() => {
    const maker = useKaraokeMakerProject({
      song: songOf('this-song'),
      audioFile: new File(['audio'], 'this.mp3', { type: 'audio/mpeg' }),
      restoreSavedDraft: false,
      t: ((key: string) => key) as never,
      onProjectAdopted: nothing,
    });
    const files = useMakerProjectFiles({
      project: maker.project,
      commit: maker.commit,
      t: ((key: string) => key) as never,
      localizeMakerError: (error) => String(error),
      translationLanguage: 'original',
      flushEditorView: nothing,
      setNotice: nothing,
      setAnalysisFile: nothing,
      setLyricsDraft: nothing,
      setExportOpen: nothing,
      setSelection: nothing,
      setViewStartMs: nothing,
      setViewDurationMs: nothing,
      setFollowViewport: nothing,
      setPreviewOpen: nothing,
      setPreviewHeight: nothing,
      setPreviewTextSize: nothing,
      setTimingScope: nothing,
    });
    return { maker, files };
  });
  await waitFor(() => expect(view.result.current.maker.draftReady).toBe(true));
  return {
    now: () => view.result.current.maker,
    open: (name: string, contents: string) =>
      act(async () => {
        const file = new File([contents], name);
        await view.result.current.files.openProject({
          target: { files: [file], value: '' },
        } as never);
      }),
  };
};

// Every edit at a moment of its own, as by hand: this file makes two in less
// than the millisecond their stamps are told apart by.
let clock: jest.SpyInstance;
afterEach(() => clock.mockRestore());

beforeEach(() => {
  let moment = Date.UTC(2026, 0, 1);
  const stamp = Date.prototype.toISOString;
  clock = jest.spyOn(Date.prototype, 'toISOString').mockImplementation(() => {
    moment += 1;
    return stamp.call(new Date(moment));
  });
  save.mockClear();
  window.localStorage.clear();
  window.electron = {
    ipcRenderer: {
      saveKaraokeMakerDraft: save,
      loadKaraokeMakerDraft: async () => undefined,
      deleteKaraokeMakerDraft: async () => undefined,
    },
  } as unknown as typeof window.electron;
});

it('a project made on another copy is this song’s from then on', async () => {
  const { now, open } = await bench();
  const mine = now().project;
  const other = {
    ...createKaraokeMakerProject(songOf('other-song')),
    title: 'Timed elsewhere',
  };
  await open('other.json', serializeKaraokeMakerProject(other));
  expect(now().project.title).toBe('Timed elsewhere');
  act(() => now().commit((project) => ({ ...project, title: 'And more' })));
  await waitFor(() =>
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'And more' }),
    ),
  );
  // Never written as the other song's draft, over its own work.
  expect(new Set(save.mock.calls.map(([draft]) => draft.id))).toEqual(
    new Set([mine.id]),
  );
});

it('what was open is one Undo away, from a project or from lyrics', async () => {
  const { now, open } = await bench();
  act(() => now().commit((project) => ({ ...project, title: 'My work' })));
  const mine = now().project;
  await open('words.lrc', '[00:01.00]New words\n');
  expect(now().project.lyrics.lines.length).toBeGreaterThan(0);
  act(() => now().undo());
  expect(now().project).toEqual(mine);
});
