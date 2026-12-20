/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { act, renderHook } from '@testing-library/react';
import { readKaraokeMakerEditorView } from 'renderer/karaoke/karaokeEditorPersistence';
import {
  DEFAULT_PREVIEW_HEIGHT,
  DEFAULT_VIEW_MS,
  useKaraokeMakerEditorView,
} from 'renderer/karaoke/useKaraokeMakerEditorView';

/** The envelope the caller fills each render; the hook decides when to post it. */
const view = (hook: {
  result: { current: { editorViewRef: { current: unknown } } };
}) => hook.result.current.editorViewRef;

/**
 * Where the editor was looking, remembered per project.
 *
 * Seven values that are written together and read together. The failure they
 * guard against is quiet: reopen a song and find yourself at the start of it
 * with the preview shut, having lost nothing the app would ever report.
 */
describe('the Maker editor view', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts at the defaults when the song has never been opened', () => {
    const { result } = renderHook(() =>
      useKaraokeMakerEditorView('fresh-song', undefined),
    );

    expect(result.current.viewStart.read()).toBe(0);
    expect(result.current.viewDurationMs).toBe(DEFAULT_VIEW_MS);
    expect(result.current.previewHeight).toBe(DEFAULT_PREVIEW_HEIGHT);
    expect(result.current.followViewport).toBe(true);
    expect(result.current.timingScope).toBe('all');
  });

  it('takes its starting point from the view it is handed', () => {
    // The record is read by the caller, because the selection seeds from the
    // same read — two reads that have to agree is one more than is needed.
    const { result } = renderHook(() =>
      useKaraokeMakerEditorView('song', {
        viewStartMs: 4_000,
        viewDurationMs: 8_000,
        followViewport: false,
        previewOpen: false,
        previewTextSize: 120,
        previewHeight: 210,
        timingScope: 'from-word',
      }),
    );

    expect(result.current.viewStart.read()).toBe(4_000);
    expect(result.current.viewDurationMs).toBe(8_000);
    expect(result.current.followViewport).toBe(false);
    expect(result.current.previewOpen).toBe(false);
    expect(result.current.previewTextSize).toBe(120);
    // Not the song's: the preview's height is one preference for the Maker
    // since 2026-11-15 ("the resize of the preview in the Maker also gets
    // saved"), so a song's old record does not move it.
    expect(result.current.previewHeight).toBe(DEFAULT_PREVIEW_HEIGHT);
    expect(result.current.timingScope).toBe('from-word');
  });

  it('opens the preview at the height it was last resized to, for every song', () => {
    window.localStorage.setItem('fluideq.karaoke.maker-preview-height', '212');
    const { result } = renderHook(() =>
      useKaraokeMakerEditorView('another song', undefined),
    );
    expect(result.current.previewHeight).toBe(212);
    // CONTROL: a height outside the splitter's range is not taken.
    window.localStorage.setItem('fluideq.karaoke.maker-preview-height', '9000');
    const outside = renderHook(() =>
      useKaraokeMakerEditorView('another song', undefined),
    );
    expect(outside.result.current.previewHeight).toBe(DEFAULT_PREVIEW_HEIGHT);
    window.localStorage.removeItem('fluideq.karaoke.maker-preview-height');
  });

  it('writes the view back under the song it belongs to when the window goes', () => {
    const hook = renderHook(() =>
      useKaraokeMakerEditorView('song-a', undefined),
    );

    act(() => {
      hook.result.current.setViewStartMs(7_500);
      hook.result.current.setTimingScope('from-word');
    });
    // The caller fills the envelope; the hook decides when it is posted,
    // and puts in where the view starts NOW: the envelope is of the caller's
    // last render, and a scroll moves the view without one.
    act(() => {
      view(hook as never).current = {
        viewStartMs: 0,
        viewDurationMs: DEFAULT_VIEW_MS,
        followViewport: true,
        previewOpen: true,
        previewTextSize: 100,
        previewHeight: DEFAULT_PREVIEW_HEIGHT,
        timingScope: 'from-word',
        selection: undefined,
      };
    });
    // Not on a clock: it was a 150 ms debounce after every change.
    expect(jest.getTimerCount()).toBe(0);
    expect(readKaraokeMakerEditorView('song-a')).toBeUndefined();

    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });

    const saved = readKaraokeMakerEditorView('song-a');
    expect(saved?.viewStartMs).toBe(7_500);
    expect(saved?.timingScope).toBe('from-word');
    // And nothing was written under a song that was never opened.
    expect(readKaraokeMakerEditorView('song-b')).toBeUndefined();
  });

  it('writes the view when the window is hidden, and not when it is shown', () => {
    const hook = renderHook(() =>
      useKaraokeMakerEditorView('song-a', undefined),
    );
    act(() => {
      hook.result.current.setViewStartMs(2_000);
      view(hook as never).current = {
        viewStartMs: 0,
        viewDurationMs: DEFAULT_VIEW_MS,
        followViewport: false,
        previewOpen: true,
        timingScope: 'all',
        selection: undefined,
      };
    });
    const setVisibility = (state: DocumentVisibilityState) => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: state,
      });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
    };

    setVisibility('visible');
    expect(readKaraokeMakerEditorView('song-a')).toBeUndefined();
    setVisibility('hidden');
    expect(readKaraokeMakerEditorView('song-a')?.viewStartMs).toBe(2_000);
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('moves the view without rendering the editor', () => {
    // Scrolling a song was slow because where the view starts was state of
    // the whole Maker: every step of a scroll rendered all of it. It is a
    // live value now, heard by what draws it.
    let renders = 0;
    const hook = renderHook(() => {
      renders += 1;
      return useKaraokeMakerEditorView('song-a', undefined);
    });
    const heard: number[] = [];
    const { viewStart } = hook.result.current;
    viewStart.subscribe(() => heard.push(viewStart.read()));
    const rendersBefore = renders;

    act(() => {
      hook.result.current.setViewStartMs(1_000);
      // As a state setter takes it: from the value before.
      hook.result.current.setViewStartMs((start) => start + 500);
    });

    expect(heard).toEqual([1_000, 1_500]);
    expect(renders).toBe(rendersBefore);
    // CONTROL: what is still state does render it.
    act(() => hook.result.current.setViewDurationMs(9_000));
    expect(renders).toBe(rendersBefore + 1);
  });

  it('remembers the preview pane for the app, not for one song', () => {
    // Where you were looking is about this song. Whether the preview is open at
    // all is a preference about the editor, so it is one key rather than one
    // per karaoke file.
    const first = renderHook(() =>
      useKaraokeMakerEditorView('song-a', undefined),
    );
    expect(first.result.current.previewOpen).toBe(true);

    act(() => first.result.current.setPreviewOpen(false));

    const second = renderHook(() =>
      useKaraokeMakerEditorView('song-b', undefined),
    );
    expect(second.result.current.previewOpen).toBe(false);
  });

  it('saves against the song it was recorded for, not the one now open', () => {
    // A playlist can advance while the editor is closing. The unmount write
    // reads the id it recorded rather than whatever is current, or the view
    // lands on the wrong song.
    const hook = renderHook(
      ({ id }) => useKaraokeMakerEditorView(id, undefined),
      { initialProps: { id: 'song-a' } },
    );

    act(() => {
      hook.result.current.setViewStartMs(3_000);
      view(hook as never).current = {
        viewStartMs: 0,
        viewDurationMs: DEFAULT_VIEW_MS,
        followViewport: true,
        previewOpen: true,
        timingScope: 'all',
        selection: undefined,
      };
    });
    hook.unmount();

    expect(readKaraokeMakerEditorView('song-a')?.viewStartMs).toBe(3_000);
  });
});
