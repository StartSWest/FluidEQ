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

/**
 * The tag editor's state for the whole Library tab: which editor is open,
 * the edits each song is waiting with, and the write running now.
 *
 * Drafts live here and not in the panel, because "Esc closes, keeping
 * unsaved edits" — closing the panel and opening it again on the same song
 * finds the edits where they were left. A song's draft goes the moment its
 * file is written, and only then: a file that refused keeps its edits for
 * the retry.
 *
 * A song playing in FluidEQ is sent as held; the moment the player moves
 * off it (another song, or stopped), main is told it may write it.
 */

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ITagJobState,
  ITagWriteRequest,
  TTagItemAnswer,
} from '../../../common/library/tagFields';
import type { IPendingChanges } from './tagChanges';
import { type ITagDraft, isDraftEmpty, requestOfDrafts } from './tagDrafts';
import {
  type ITagEditorContextValue,
  LARGE_FOLDER_SONGS,
  type TTagEditorView,
} from './tagEditorTypes';

export type { TTagSetScope } from './tagEditorTypes';

const TagEditorContext = createContext<ITagEditorContextValue | undefined>(
  undefined,
);

export const TagEditorProvider = ({ children }: { children: ReactNode }) => {
  const [view, setView] = useState<TTagEditorView | undefined>(undefined);
  const [drafts, setDrafts] = useState<ReadonlyMap<string, ITagDraft>>(
    () => new Map(),
  );
  /** Every job's latest state as main last told it, by id: a state can
   * arrive before the call that started its job has answered. */
  const states = useRef(new Map<string, ITagJobState>());
  const [statesTick, setStatesTick] = useState(0);
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const [writeJobId, setWriteJobId] = useState<string | undefined>(undefined);
  const [writtenRevisions, setWrittenRevisions] = useState<
    ReadonlyMap<string, number>
  >(() => new Map());
  const writeCount = useRef(0);
  const [isProblemsOpen, setIsProblemsOpen] = useState(false);
  const [isJobInBackground, setIsJobInBackground] = useState(false);
  /** Item states already seen, to notice the moment one is written. */
  const seenStates = useRef(new Map<string, string>());
  // Read through the tick, which every state from main bumps.
  const job = useMemo(
    () => (jobId === undefined ? undefined : states.current.get(jobId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- states is a ref read on each tick
    [jobId, statesTick],
  );
  const undoable = useMemo(() => {
    const state =
      writeJobId === undefined ? undefined : states.current.get(writeJobId);
    return state?.canUndo ? state : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- states is a ref read on each tick
  }, [writeJobId, statesTick]);

  useEffect(
    () =>
      window.electron.ipcRenderer.onLibraryTagJob((state) => {
        let wrote = false;
        const written: string[] = [];
        state.items.forEach((item) => {
          const key = `${state.jobId}|${item.trackId}`;
          if (seenStates.current.get(key) !== item.state) {
            seenStates.current.set(key, item.state);
            if (item.state === 'written') {
              wrote = true;
              written.push(item.trackId);
            }
          }
        });
        states.current.set(state.jobId, state);
        setStatesTick((tick) => tick + 1);
        if (wrote) {
          writeCount.current += 1;
          const revision = writeCount.current;
          setWrittenRevisions((current) => {
            const next = new Map(current);
            written.forEach((id) => next.set(id, revision));
            return next;
          });
          if (state.kind === 'write') {
            // Each song's edits go as its file is written, never sooner.
            setDrafts((current) => {
              const next = new Map(current);
              written.forEach((id) => {
                const draft = next.get(id);
                if (draft?.cover) {
                  URL.revokeObjectURL(draft.cover.url);
                }
                next.delete(id);
              });
              return next;
            });
          }
        }
      }),
    [],
  );

  const adoptJob = useCallback((started: string) => {
    setIsJobInBackground(false);
    setIsProblemsOpen(false);
    setJobId(started);
    setWriteJobId(started);
  }, []);

  const write = useCallback(
    async (request: ITagWriteRequest) => {
      if (request.edits.length === 0) {
        return false;
      }
      const started =
        await window.electron.ipcRenderer.writeLibraryTags(request);
      if (started === undefined) {
        return false;
      }
      adoptJob(started);
      return true;
    },
    [adoptJob],
  );

  const saveDrafts = useCallback(
    () => write(requestOfDrafts(drafts)),
    [drafts, write],
  );

  const setDraft = useCallback((trackId: string, draft: ITagDraft) => {
    setDrafts((current) => {
      const next = new Map(current);
      if (isDraftEmpty(draft)) {
        next.delete(trackId);
      } else {
        next.set(trackId, draft);
      }
      return next;
    });
  }, []);

  const discardDrafts = useCallback((trackIds?: readonly string[]) => {
    setDrafts((current) => {
      const next = new Map(current);
      (trackIds ?? [...current.keys()]).forEach((id) => {
        const draft = next.get(id);
        if (draft?.cover) {
          URL.revokeObjectURL(draft.cover.url);
        }
        next.delete(id);
      });
      return next;
    });
  }, []);

  const answer = useCallback(
    (trackId: string, reply: TTagItemAnswer) => {
      if (job !== undefined) {
        window.electron.ipcRenderer
          .answerLibraryTagItem(job.jobId, trackId, reply)
          .catch(() => undefined);
      }
    },
    [job],
  );

  const cancel = useCallback(() => {
    if (job !== undefined) {
      window.electron.ipcRenderer
        .cancelLibraryTagJob(job.jobId)
        .catch(() => undefined);
    }
  }, [job]);

  const undo = useCallback(() => {
    if (undoable === undefined) {
      return;
    }
    window.electron.ipcRenderer
      .undoLibraryTagJob(undoable.jobId)
      .then((undoId) => {
        if (undoId !== undefined) {
          setIsJobInBackground(false);
          setIsProblemsOpen(false);
          setJobId(undoId);
        }
        return undefined;
      })
      .catch(() => undefined);
  }, [undoable]);

  // Ivan, 2026-11-16: pressing Cover Flow, Grid or Details over the editor
  // "tiene que ir para atrás, salir de ahí". A ref, because the page reports
  // on every edit and nothing has to draw from it.
  const pageHasChanges = useRef(false);
  const [waitingLeave, setWaitingLeave] = useState<
    { go: (() => void) | undefined } | undefined
  >(undefined);

  const leavePage = useCallback(
    (then?: () => void) => {
      if (view?.kind === 'folders' || view?.kind === 'albumNames') {
        setView(undefined);
        then?.();
        return;
      }
      if (view?.kind !== 'set') {
        then?.();
        return;
      }
      if (pageHasChanges.current) {
        setWaitingLeave({ go: then });
        return;
      }
      // Back alone returns to the big folder's list it came from; a view,
      // a shelf or a folder pressed elsewhere leaves for that place.
      setView(then === undefined ? view.back : undefined);
      then?.();
    },
    [view],
  );

  const answerLeave = useCallback(
    (discard: boolean) => {
      setWaitingLeave(undefined);
      if (discard) {
        pageHasChanges.current = false;
        const go = waitingLeave?.go;
        setView((current) =>
          go === undefined && current?.kind === 'set'
            ? current.back
            : undefined,
        );
        go?.();
      }
    },
    [waitingLeave],
  );

  const [doneFolders, setDoneFolders] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const setPageHasChanges = useCallback((hasChanges: boolean) => {
    pageHasChanges.current = hasChanges;
  }, []);
  const [pageChanges, setPageChanges] = useState<IPendingChanges | undefined>(
    undefined,
  );

  const value = useMemo<ITagEditorContextValue>(
    () => ({
      view,
      openSong: (ids, startId) => {
        const list = [...ids];
        const index = Math.max(0, list.indexOf(startId));
        setView({
          kind: 'song',
          ids: list.length > 0 ? list : [startId],
          index,
        });
      },
      openSet: (scope, ids, title, place) => {
        setWaitingLeave(undefined);
        setView(
          scope === 'folder' &&
            place !== undefined &&
            ids.length > LARGE_FOLDER_SONGS
            ? { kind: 'folders', folderId: place, title, mode: 'edit' }
            : { kind: 'set', scope, ids: [...ids], title, place },
        );
      },
      openFix: (scope, ids, title, place) => {
        setWaitingLeave(undefined);
        setView(
          scope === 'folder' &&
            place !== undefined &&
            ids.length > LARGE_FOLDER_SONGS
            ? { kind: 'folders', folderId: place, title, mode: 'fix' }
            : {
                kind: 'set',
                fix: true,
                scope,
                ids: [...ids],
                title,
                place,
              },
        );
      },
      openFromFolders: (list, folderId, title, ids, fix) => {
        setWaitingLeave(undefined);
        setView({
          kind: 'set',
          fix,
          scope: 'folder',
          ids: [...ids],
          title,
          place: folderId,
          back: list,
        });
      },
      openAlbumNames: (folderId, title) => {
        setWaitingLeave(undefined);
        setView({
          kind: 'albumNames',
          title,
          ...(folderId === undefined ? {} : { folderId }),
        });
      },
      doneFolders,
      walkTo: (index) =>
        setView((current) =>
          current?.kind === 'song' && index >= 0 && index < current.ids.length
            ? { ...current, index }
            : current,
        ),
      close: () => {
        setWaitingLeave(undefined);
        // Saved from a big folder's list: marked done there, and back to it.
        if (view?.kind === 'set' && view.back && view.place) {
          const saved = view.place;
          setDoneFolders((done) => new Set(done).add(saved));
          setView(view.back);
          return;
        }
        setView(undefined);
      },
      leavePage,
      isLeaveAsked: waitingLeave !== undefined,
      answerLeave,
      setPageHasChanges,
      pageChanges,
      setPageChanges,
      drafts,
      setDraft,
      discardDrafts,
      saveDrafts,
      write,
      adoptJob,
      job,
      undoable,
      answer,
      cancel,
      undo,
      writtenRevisions,
      isProblemsOpen,
      setIsProblemsOpen,
      isJobInBackground,
      setIsJobInBackground,
    }),
    [
      view,
      leavePage,
      waitingLeave,
      answerLeave,
      setPageHasChanges,
      pageChanges,
      doneFolders,
      drafts,
      setDraft,
      discardDrafts,
      saveDrafts,
      write,
      adoptJob,
      job,
      undoable,
      answer,
      cancel,
      undo,
      writtenRevisions,
      isProblemsOpen,
      isJobInBackground,
    ],
  );

  return (
    <TagEditorContext.Provider value={value}>
      {children}
    </TagEditorContext.Provider>
  );
};

export const useTagEditor = (): ITagEditorContextValue => {
  const context = useContext(TagEditorContext);
  if (context === undefined) {
    throw new Error('useTagEditor must be used inside TagEditorProvider');
  }
  return context;
};

/** The editor when the Library has one above, for the parts that also draw
 * without it (a menu in a harness, a test). */
export const useTagEditorIfAny = (): ITagEditorContextValue | undefined =>
  useContext(TagEditorContext);
