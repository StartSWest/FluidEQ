/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, renderHook } from '@testing-library/react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  type IKaraokeMakerProject,
  createKaraokeMakerProject,
} from 'common/karaoke/makerProject';
import type { IKaraokeSong } from 'common/karaoke/types';
import { useMakerCanvasGesture } from 'renderer/karaoke/useMakerCanvasGesture';
import {
  type IMakerCanvasPointerParams,
  useMakerCanvasPointer,
} from 'renderer/karaoke/useMakerCanvasPointer';

const song = {
  id: 'song-1-1',
  title: 'Song',
  assets: [],
  timingPrecision: 'word',
  lines: [
    {
      id: 'line',
      startMs: 1_000,
      endMs: 3_000,
      tokens: [
        { text: 'one', startsWord: true, startMs: 1_000, endMs: 1_500 },
        { text: 'two', startsWord: true, startMs: 2_000, endMs: 2_500 },
      ],
    },
  ],
  pitch: { kind: 'none' },
  meta: { sourceFormat: 'ultrastar', gapMs: 0 },
} as unknown as IKaraokeSong;

const live = <T,>(value: T) => ({
  read: () => value,
  subscribe: () => () => {},
});

/** The editor's canvas, 1000 px of 10 s, with the first word under x 100. */
const mountCanvas = () => {
  const project = createKaraokeMakerProject(song);
  const [word] = project.lyrics.lines[0].tokens;
  const nothing = () => undefined;
  const calls = {
    pushHistory: jest.fn(),
    setProject: jest.fn<void, [unknown]>(),
  };
  const { result } = renderHook(() => {
    const gesture = useMakerCanvasGesture();
    gesture.hitRegions.current = [
      { kind: 'word', id: word.id, left: 80, right: 180, top: 0, bottom: 40 },
    ];
    return useMakerCanvasPointer({
      ...calls,
      activeLyricWordId: undefined,
      cancelAudibleInteractions: nothing,
      canvasLyricWords: [],
      canvasRef: { current: null },
      commit: nothing,
      effectiveDurationMs: 10_000,
      gesture,
      handPanMode: false,
      headerHeight: 40,
      lineEntryMode: false,
      maximumViewDurationMs: 10_000,
      maximumViewStartMs: 0,
      minimumViewDurationMs: 1_000,
      noteAudition: { play: nothing, stop: nothing },
      noteEditMode: undefined,
      onPause: nothing,
      onPlay: nothing,
      onSeek: nothing,
      panPitch: nothing,
      pitchWindow: { lowMidi: 48, highMidi: 72 },
      playhead: live(9_000),
      project,
      projectRef: { current: project },
      renderCanvasRef: { current: nothing },
      selectedNote: undefined,
      selectedNoteIds: new Set<string>(),
      selection: undefined,
      setFollowViewport: nothing,
      setHoveredEditHandle: nothing,
      setIsCanvasPanning: nothing,
      setIsCanvasScrubbing: nothing,
      setIsPitchPanReady: nothing,
      setLyricFollowRequestKey: nothing,
      setScrubAuditionAnchorMs: nothing,
      setSelectedNoteIds: nothing,
      setSelection: nothing,
      setViewDurationMs: nothing,
      setViewStartMs: nothing,
      viewStart: live(0),
      visibleViewDurationMs: 10_000,
      whenPlayheadReaches: () => nothing,
      zoomPitch: nothing,
    } as unknown as IMakerCanvasPointerParams);
  });
  const at = (clientX: number, clientY = 20) =>
    ({
      pointerId: 1,
      button: 0,
      clientX,
      clientY,
      type: 'pointer',
      preventDefault: nothing,
      currentTarget: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 1_000,
          height: 400,
        }),
        setPointerCapture: nothing,
        hasPointerCapture: () => false,
        focus: nothing,
      },
    }) as unknown as ReactPointerEvent<HTMLCanvasElement>;
  return { at, calls, project, pointer: () => result.current };
};

describe('pressing a word in the Maker', () => {
  it('is not an edit, nor is a click that shook by a pixel', () => {
    const { at, calls, pointer } = mountCanvas();
    act(() => {
      pointer().onCanvasPointerDown(at(130));
      pointer().onCanvasPointerMove(at(131, 21));
      pointer().onCanvasPointerUp(at(131, 21));
    });
    expect(calls.setProject).not.toHaveBeenCalled();
    expect(calls.pushHistory).not.toHaveBeenCalled();
  });

  it('is one once the word is dragged, with the song as it was one Undo away', () => {
    const { at, calls, pointer, project } = mountCanvas();
    act(() => {
      pointer().onCanvasPointerDown(at(130));
      pointer().onCanvasPointerMove(at(160));
      pointer().onCanvasPointerUp(at(160));
    });
    const [moved] = calls.setProject.mock.calls[0] as [IKaraokeMakerProject];
    expect(moved.lyrics.lines[0].tokens[0].startMs).toBeGreaterThan(1_000);
    expect(calls.pushHistory).toHaveBeenCalledTimes(1);
    expect(calls.pushHistory).toHaveBeenCalledWith(project);
  });
});
