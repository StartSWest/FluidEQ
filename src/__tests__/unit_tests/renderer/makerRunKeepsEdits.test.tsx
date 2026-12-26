/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, renderHook } from '@testing-library/react';
import {
  type IKaraokeMakerProject,
  createKaraokeMakerProject,
  makerLinesFromPlainText,
} from 'common/karaoke/makerProject';
import type { IKaraokeSong } from 'common/karaoke/types';
import {
  type IKaraokeMakerWhisperTranscript,
  decodeMono,
  transcribeKaraokeWithWhisper,
} from 'renderer/karaoke/makerAi';
import {
  type IMakerAnalysisRunParams,
  useMakerAnalysisRun,
} from 'renderer/karaoke/useMakerAnalysisRun';

jest.mock('renderer/karaoke/makerAi', () => ({
  ...jest.requireActual<object>('renderer/karaoke/makerAi'),
  decodeMono: jest.fn(),
  transcribeKaraokeWithWhisper: jest.fn(),
}));

const words = (project: IKaraokeMakerProject) =>
  project.lyrics.lines.map((line) =>
    line.tokens.map((token) => token.text).join(' '),
  );

const withLyrics = (text: string): IKaraokeMakerProject => {
  const project = createKaraokeMakerProject({
    id: 'song-1-1',
    title: 'Song',
    assets: [],
    timingPrecision: 'none',
    lines: [],
    pitch: { kind: 'none' },
    meta: { gapMs: 0 },
  } as unknown as IKaraokeSong);
  return {
    ...project,
    lyrics: { ...project.lyrics, lines: makerLinesFromPlainText(text) },
  };
};

/** The words, heard one a half second. */
const heard = (text: string): IKaraokeMakerWhisperTranscript =>
  text.split(' ').map((word, index) => ({
    text: word,
    startMs: index * 500,
    endMs: index * 500 + 400,
  }));

/** The speech model listens for minutes with the editor open. */
it('lays what it heard on the song as it is by then, not as it was', async () => {
  jest.mocked(decodeMono).mockRejectedValue(new Error('no audio in a test'));
  jest.spyOn(console, 'info').mockImplementation(() => undefined);
  let answer: (transcript: IKaraokeMakerWhisperTranscript) => void = () =>
    undefined;
  jest.mocked(transcribeKaraokeWithWhisper).mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const start = withLyrics('hello world');
  const projectRef = { current: start };
  const pushHistory = jest.fn();
  const setProject = jest.fn();
  const nothing = () => undefined;
  const { result } = renderHook(() =>
    useMakerAnalysisRun({
      analysisAbortRef: { current: undefined },
      analysisFile: new File([], 'song.mp3'),
      localizeMakerError: String,
      lyricsWorkflowActiveRef: { current: false },
      openLyricsEditor: nothing,
      prepareAfterWhisperRef: { current: false },
      project: start,
      projectRef,
      pushHistory,
      setProject,
      startLineEntrySync: nothing,
      setAnalysisError: nothing,
      setAnalysisMessage: nothing,
      setAnalysisNotes: nothing,
      setAnalysisProgress: nothing,
      setAnalysisRetry: nothing,
      setDownloadProgress: nothing,
      setLyricsDraft: nothing,
      setLyricsOpen: nothing,
      setLyricsWorkflowActive: nothing,
      setNotice: nothing,
      setToolPanel: nothing,
      setWhisperConsentOpen: nothing,
      setWhisperRunProfile: nothing,
      setWhisperStage: nothing,
      t: (key: string) => key,
      tokens: [],
    } as unknown as IMakerAnalysisRunParams),
  );

  let run: Promise<void> = Promise.resolve();
  act(() => {
    run = result.current.runWhisper();
  });
  const edited = withLyrics('hello world\ngood night');
  projectRef.current = edited;
  await act(async () => {
    answer(heard('hello world good night'));
    await run;
  });

  const [done] = setProject.mock.calls[0] as [IKaraokeMakerProject];
  expect(words(done)).toEqual(['hello world', 'good night']);
  expect(
    done.lyrics.lines
      .flatMap((line) => line.tokens)
      .every((token) => token.startMs !== undefined),
  ).toBe(true);
  expect(pushHistory).toHaveBeenCalledWith(edited);
});
