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

import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createKaraokeLiveValue } from './karaokeLiveValue';
import {
  IKaraokeMakerEditorView,
  writeKaraokeMakerEditorView,
} from './karaokeEditorPersistence';

/** Where the editor was looking, and how big the preview was. */
export const DEFAULT_VIEW_MS = 12_000;
export const DEFAULT_PREVIEW_HEIGHT = 150;

/**
 * Kept apart from the rest of the view state on purpose.
 *
 * Everything else here is remembered per project — where you were looking in
 * *this* song. Whether the preview pane is open at all is a preference about
 * the editor, so it is one key for the app rather than one per karaoke file.
 */
const MAKER_PREVIEW_OPEN_KEY = 'fluideq.karaoke.maker-preview-open';

/**
 * The preview's height is the same kind of preference (Ivan, 2026-11-15:
 * "the resize of the preview in the Maker also gets saved"): it was kept per
 * song, so every other song, and one with no saved draft, opened it at the
 * default again.
 */
const MAKER_PREVIEW_HEIGHT_KEY = 'fluideq.karaoke.maker-preview-height';

/** The splitter's own range (`KaraokeMakerPreview`). */
const MIN_PREVIEW_HEIGHT = 96;
const MAX_PREVIEW_HEIGHT = 420;

export const initialPreviewHeight = (): number => {
  try {
    const stored = Number(
      window.localStorage.getItem(MAKER_PREVIEW_HEIGHT_KEY) ?? Number.NaN,
    );
    return Number.isFinite(stored) &&
      stored >= MIN_PREVIEW_HEIGHT &&
      stored <= MAX_PREVIEW_HEIGHT
      ? stored
      : DEFAULT_PREVIEW_HEIGHT;
  } catch {
    return DEFAULT_PREVIEW_HEIGHT;
  }
};

export const initialPreviewOpen = (): boolean => {
  try {
    return window.localStorage.getItem(MAKER_PREVIEW_OPEN_KEY) !== 'false';
  } catch {
    return true;
  }
};

/**
 * Where the editor was looking when you last closed it.
 *
 * Seven values that are one thing: they are written together, read together at
 * mount, and persisted together when the editor stops being looked at. In the
 * component they were seven `useState` calls in a row, three effects four
 * hundred lines below them, and a module-level storage key three hundred lines
 * above — related only by a reader noticing.
 *
 * `editorViewRef` is filled by the caller rather than here, because the
 * snapshot that gets written also carries the current selection and a viewport
 * duration clamped against the song length, and neither of those belongs to
 * this hook. So the hook owns the state and the writing; the component owns
 * what goes in the envelope.
 *
 * The unmount write reads `editorProjectIdRef` rather than the current project
 * id: a playlist can advance while the editor is closing, and the view being
 * saved belongs to the song it was recorded for.
 */
export const useKaraokeMakerEditorView = (
  projectId: string,
  /**
   * Read by the caller, not here.
   *
   * The selection is part of the persisted view and is also what the caller
   * seeds its own selection state from, so whoever reads storage has to do it
   * before both. Passing the result in keeps that one read instead of two that
   * have to agree.
   */
  initialEditorView: IKaraokeMakerEditorView | undefined,
) => {
  const editorViewRef = useRef<IKaraokeMakerEditorView | undefined>(undefined);
  const editorProjectIdRef = useRef(projectId);
  editorProjectIdRef.current = projectId;

  // WHERE THE VIEW STARTS IS NOT STATE. It moves on every step of a scroll,
  // a drag of the song strip and a follow glide, and as state each step
  // rendered the whole Maker - its hooks and its view, 3 to 4.5 ms a step in
  // the development build on a 240 Hz screen whose frame is 4.2 ms - to move
  // a picture only the canvas and the song strip draw. Held as a live value
  // (`karaokeLiveValue.ts`, as the playhead is), a step is read where it is
  // drawn: both repaint in their own frame and React renders nothing.
  const [viewStart] = useState(() =>
    createKaraokeLiveValue(initialEditorView?.viewStartMs ?? 0),
  );
  /** Takes what a state setter takes, so its callers are as they were. */
  const setViewStartMs = useCallback<Dispatch<SetStateAction<number>>>(
    (next) =>
      viewStart.write(
        typeof next === 'function' ? next(viewStart.read()) : next,
      ),
    [viewStart],
  );
  const [viewDurationMs, setViewDurationMs] = useState(
    initialEditorView?.viewDurationMs ?? DEFAULT_VIEW_MS,
  );
  const [followViewport, setFollowViewport] = useState(
    initialEditorView?.followViewport ?? true,
  );
  const [timingScope, setTimingScope] = useState<
    IKaraokeMakerEditorView['timingScope']
  >(initialEditorView?.timingScope ?? 'all');
  const [previewOpen, setPreviewOpen] = useState(
    initialEditorView?.previewOpen ?? initialPreviewOpen,
  );
  const [previewTextSize, setPreviewTextSize] = useState(
    initialEditorView?.previewTextSize ?? 100,
  );
  const [previewHeight, setPreviewHeight] = useState(initialPreviewHeight);

  useEffect(() => {
    try {
      window.localStorage.setItem(MAKER_PREVIEW_OPEN_KEY, String(previewOpen));
    } catch {
      // A blocked storage partition should not disable the editor preview.
    }
  }, [previewOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        MAKER_PREVIEW_HEIGHT_KEY,
        String(Math.round(previewHeight)),
      );
    } catch {
      // A blocked storage partition keeps the height for this session only.
    }
  }, [previewHeight]);

  /**
   * Write where the editor is looking, under the song it was looking at.
   *
   * Only read when the editor opens, so it is written when it stops being
   * looked at: the editor closing, the window hidden or going away, and a
   * project file opened over this one (`useMakerProjectFiles`, before it
   * reads the new one's). It was a 150 ms debounce after every change, which
   * guessed at when a pan or a zoom had finished and wrote the whole store
   * again each time it guessed — through every follow page of a song
   * playing. What it cannot cover is a crash, which now keeps the view from
   * the last time the window was hidden instead of from a moment before.
   */
  const flushEditorView = useCallback(() => {
    if (editorViewRef.current) {
      // The caller's envelope is of its last render; where the view starts
      // has moved since without one.
      writeKaraokeMakerEditorView(editorProjectIdRef.current, {
        ...editorViewRef.current,
        viewStartMs: viewStart.read(),
      });
    }
  }, [viewStart]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushEditorView();
      }
    };
    window.addEventListener('pagehide', flushEditorView);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushEditorView);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushEditorView();
    };
  }, [flushEditorView]);

  /** One function for the life of the editor, so the preview is not rendered for it. */
  const togglePreviewOpen = useCallback(
    () => setPreviewOpen((current) => !current),
    [],
  );

  return {
    /** Filled by the caller each render; see the note on this hook. */
    editorViewRef,
    editorProjectIdRef,
    flushEditorView,
    viewStart,
    setViewStartMs,
    viewDurationMs,
    setViewDurationMs,
    followViewport,
    setFollowViewport,
    timingScope,
    setTimingScope,
    previewOpen,
    setPreviewOpen,
    togglePreviewOpen,
    previewTextSize,
    setPreviewTextSize,
    previewHeight,
    setPreviewHeight,
  };
};
