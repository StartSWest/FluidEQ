/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** What the tag editor has open, and what it offers (`TagEditorContext`). */

import type {
  ITagJobState,
  ITagWriteRequest,
  TTagItemAnswer,
} from '../../../common/library/tagFields';
import type { IPendingChanges } from './tagChanges';
import type { ITagDraft } from './tagDrafts';

export type TTagSetScope = 'album' | 'folder' | 'selection';

/**
 * A folder too big to edit at once: its folders listed from the Library's
 * index — nothing read from the files, a page at a time — each opened in the
 * editor on its own (Ivan, 2026-11-17, over his whole MUSIC folder: "we need
 * a better way to handle this type of request", "save ram so it doesn't load
 * all in memory").
 */
export interface ITagFoldersView {
  kind: 'folders';
  /** The folder, as the Folders shelf names it (forward slashes). */
  folderId: string;
  title: string;
  /** Which button opened it: each folder offers both, this one first. */
  mode: 'edit' | 'fix';
}

/** More songs than this in one folder, and the folder is listed instead. */
export const LARGE_FOLDER_SONGS = 300;

/**
 * "Name albums by their folder" over a big folder or the whole Library: the
 * folders read from the index a page at a time, each album's name proposed
 * from its folder, saved at once (Ivan, 2026-12-15).
 */
export interface ITagAlbumNamesView {
  kind: 'albumNames';
  /** The folder the list is under; absent for the whole Library. */
  folderId?: string;
  title: string;
}

export type TTagEditorView =
  /** One song in the side panel; ‹ › walks `ids`. */
  | { kind: 'song'; ids: string[]; index: number }
  | ITagFoldersView
  | ITagAlbumNamesView
  /** An album, a folder or a selection: the page becomes the editor. */
  | {
      kind: 'set';
      /**
       * Opened by Fix tags: the editor comes up with what Fix proposes
       * already typed in, to look over and save. It used to be a page of its
       * own, of ticks, sources and word diffs, that Ivan could not read
       * ("not liking this WTF is this", 2026-11-16).
       */
      fix?: boolean;
      scope: TTagSetScope;
      ids: string[];
      title: string;
      /** The folder an album or folder lives in, for the eyebrow. */
      place?: string;
      /** Opened from a big folder's list: Back and Save return to it. */
      back?: ITagFoldersView;
    };

export interface ITagEditorContextValue {
  view: TTagEditorView | undefined;
  openSong: (ids: readonly string[], startId: string) => void;
  openSet: (
    scope: TTagSetScope,
    ids: readonly string[],
    title: string,
    place?: string,
  ) => void;
  /** One folder of a big folder's list in the editor, Back returning to
   * the list. */
  openFromFolders: (
    list: ITagFoldersView,
    folderId: string,
    title: string,
    ids: readonly string[],
    fix: boolean,
  ) => void;
  /** "Name albums by their folder" under `folderId`, or the whole Library. */
  openAlbumNames: (folderId: string | undefined, title: string) => void;
  /** Folders saved from a big folder's list this session, for its marks. */
  doneFolders: ReadonlySet<string>;
  /** "Fix tags": the same editor, opened with Fix's proposals filled in. */
  openFix: (
    scope: TTagSetScope,
    ids: readonly string[],
    title: string,
    place?: string,
  ) => void;
  walkTo: (index: number) => void;
  close: () => void;
  /**
   * Leaves an album's, folder's or selection's page for `then` (a view, a
   * shelf, a folder, Back). It leaves at once unless the page holds unsaved
   * edits; then its leave question is raised and `then` waits for the answer.
   * With no page open, `then` simply runs.
   */
  leavePage: (then?: () => void) => void;
  /** A leave is waiting on the page's question. */
  isLeaveAsked: boolean;
  /** The page's answer: discard leaves and runs what waited, keep stays. */
  answerLeave: (discard: boolean) => void;
  /** The page says whether it holds unsaved edits. */
  setPageHasChanges: (hasChanges: boolean) => void;
  /** What a Save on the album page would do, for the side column's list;
   * absent with no page open. */
  pageChanges: IPendingChanges | undefined;
  setPageChanges: (changes: IPendingChanges | undefined) => void;
  drafts: ReadonlyMap<string, ITagDraft>;
  setDraft: (trackId: string, draft: ITagDraft) => void;
  discardDrafts: (trackIds?: readonly string[]) => void;
  /** Starts a write of the song drafts; answers whether main took it. */
  saveDrafts: () => Promise<boolean>;
  /** Starts any write (the set editor builds its own). */
  write: (request: ITagWriteRequest) => Promise<boolean>;
  /** Follows a write main started on its own (the album names' Save). */
  adoptJob: (jobId: string) => void;
  /** The latest write and, after Undo, the undo itself. */
  job: ITagJobState | undefined;
  /** The write Undo puts back: the latest write job that can be undone. */
  undoable: ITagJobState | undefined;
  answer: (trackId: string, answer: TTagItemAnswer) => void;
  cancel: () => void;
  undo: () => void;
  /** When each song's file was last written this session (a counter), for
   * sheets to read it again. */
  writtenRevisions: ReadonlyMap<string, number>;
  isProblemsOpen: boolean;
  setIsProblemsOpen: (open: boolean) => void;
  isJobInBackground: boolean;
  setIsJobInBackground: (background: boolean) => void;
}
