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

import { CSSProperties, DragEvent, useRef } from 'react';
import {
  droppedFilePath,
  RAIL_PINNED_KEY,
  UP_NEXT_MAX,
  UP_NEXT_MIN,
  UP_NEXT_WIDTH_KEY,
  writePersistedText,
} from './libraryWorkspacePrefs';
import LibraryVideoStage from './player/LibraryVideoStage';
import LibraryTopBar from './LibraryTopBar';
import LibraryTuneChip from './LibraryTuneChip';
import LibraryShelfRail from './LibraryShelfRail';
import { useLibraryRailWidth } from './LibraryRailSplitter';
import StudioRail, { useRailPinned } from '../widgets/StudioRail';
import LibraryStatusLine from './LibraryStatusLine';
import LibraryShelfViews from './LibraryShelfViews';
import { LibraryUpNextChip, upNextTotal } from './LibraryUpNext';
import LibraryRightPane from './LibraryRightPane';
import SurpriseDrawLayer from './surpriseDraw/SurpriseDrawLayer';
import type { ISurpriseStage } from './surpriseDraw/surpriseStage';
import LibraryScanProgress from './LibraryScanProgress';
import LibraryEmptyState from './LibraryEmptyState';
import Spinner from '../icons/Spinner';
import LibraryPlaceBar from './LibraryPlaceBar';
import KaraokePaneSplitter from '../karaoke/KaraokePaneSplitter';
import { trackFolderPath } from '../../common/library/grouping';
import { type ILibraryWorkspaceProps } from './LibraryWorkspace';
import { type TLibraryWorkspaceShelf } from './useLibraryWorkspaceShelf';
import { type TLibraryWorkspaceNavigation } from './useLibraryWorkspaceNavigation';
import { type TLibrarySteps } from './useLibrarySteps';
import { useLibraryAnswer, useShelfCounts } from './useLibraryAnswer';
import { useTagEditor } from './tags/TagEditorContext';
import LibraryTagSongPanel from './tags/LibraryTagSongPanel';
import LibraryTagChangesPanel from './tags/LibraryTagChangesPanel';
import LibraryTagAlbumNamesPage from './tags/LibraryTagAlbumNamesPage';
import LibraryTagFoldersPage from './tags/LibraryTagFoldersPage';
import LibraryTagProblemsPanel from './tags/LibraryTagProblemsPanel';
import LibraryTagWriteCard from './tags/LibraryTagWriteCard';
import LibraryTagSetEditor from './tags/LibraryTagSetEditor';
import SoundChatColumn from '../soundChat/SoundChatColumn';
import { useSoundChat } from '../soundChat/soundChatStore';

type TLibraryWorkspaceViewProps = Pick<
  ILibraryWorkspaceProps,
  'isFullScreen' | 'isHidden' | 'onToggleFullScreen'
> &
  Required<Pick<ILibraryWorkspaceProps, 'isGraphBackdrop'>> & {
    shelf: TLibraryWorkspaceShelf;
    navigation: TLibraryWorkspaceNavigation;
    steps: TLibrarySteps;
  };

/** The rail's names for the shelves, which the breadcrumb starts from. */
const SHELF_LABEL_KEYS = {
  album: 'library.browse.album',
  artist: 'library.browse.artist',
  genre: 'library.browse.genre',
  song: 'library.browse.song',
  folder: 'library.browse.folder',
  video: 'library.videos',
  playlist: 'library.browse.playlist',
} as const;

const DismissGlyph = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M3 3l6 6M9 3l-6 6" />
  </svg>
);

/**
 * THE LIBRARY, LAID OUT AS ONE STUDIO (Ivan, 2026-11-14: the "A + C"
 * design): the shelves' rail on the left, the place being read in the
 * middle under its top bar and breadcrumb, Up Next beside it, and a quiet
 * status line across the foot. Three columns of one grid, so the rail, the
 * shelf and the queue can never disagree about how much of the tab each has
 * — the queue used to stand absolutely over the card while every other child
 * took a margin to clear it.
 *
 * Holds no state and runs no hooks beyond the two small questions the rail
 * and the status line ask; everything else comes from the shelf, the
 * navigation and the reader's steps.
 */
const LibraryWorkspaceView = ({
  shelf,
  navigation,
  steps,
  isFullScreen,
  isGraphBackdrop,
  isHidden,
  onToggleFullScreen,
}: TLibraryWorkspaceViewProps) => {
  const surpriseStageRef = useRef<ISurpriseStage | undefined>(undefined);
  const {
    t,
    isIndexLoaded,
    isScanning,
    progress,
    isScanNoticeHidden,
    hideScanNotice,
    showScanNotice,
    addFolder,
    addFolderPaths,
    playDroppedFiles,
    rescan,
    forceRescan,
    cancelScan,
    removeRoot,
    roots,
    wasReset,
    trackCount,
    playlists,
    playlistsWereReset,
    upNext,
    videoTrackId,
    videoTitle,
    closeVideo,
    isUpNextCollapsed,
    setIsUpNextCollapsed,
    upNextWidth,
    setUpNextWidth,
    upNextResizeStartRef,
    isResizingUpNext,
    setIsResizingUpNext,
    upNextDraggedToRef,
    isUpNextOverVideo,
    cardRef,
    chromeHeight,
    chromeRef,
    isUpNextDrawer,
    isDragOver,
    setIsDragOver,
    isResetNoticeDismissed,
    setIsResetNoticeDismissed,
    isPlaylistNoticeDismissed,
    setIsPlaylistNoticeDismissed,
    browseMode,
    viewMode,
    chooseViewMode,
    sortDirection,
    sort,
    query,
    openFolderPath,
    folderRevealCount,
    playingTrack,
    openPlaylistId,
    karaokeSkippedCount,
    isSearching,
    showSurprisePick,
  } = shelf;
  const {
    isDrilledIn,
    placeRecord,
    handleQuery,
    handleSortDirection,
    handlePickSort,
    upNextRestTotal,
    shownTracksQuery,
    transportRef,
    transportAtPressRef,
  } = navigation;
  const {
    canGoBack,
    canGoForward,
    handleGoBack,
    handleGoForward,
    handleBrowseMode,
    handleShowPlaylist,
    handleAllMusic,
    handlePlaceFolder,
    handleShowPlayingFolder,
  } = steps;
  const counts = useShelfCounts();
  const rail = useLibraryRailWidth();
  const [isRailPinned, setRailPinned] = useRailPinned(RAIL_PINNED_KEY);
  const tagEditor = useTagEditor();
  const { open: isTuning } = useSoundChat();
  /** The side column shows a tag panel in place of the queue while one is
   * open: the files that need an answer first, then the song being edited. */
  const isTagPanelOpen =
    tagEditor.isProblemsOpen || tagEditor.view?.kind === 'song';
  /** An album, folder or selection being edited: the page is the editor. */
  const isTagPage =
    tagEditor.view?.kind === 'set' ||
    tagEditor.view?.kind === 'folders' ||
    tagEditor.view?.kind === 'albumNames';
  /** Beside that page, what a Save would do — in Up Next's place. */
  const isChangesPanelOpen =
    tagEditor.view?.kind === 'set' && !tagEditor.isProblemsOpen;
  /** Up Next gives the column up at once to a tag panel, and takes it back
   * as it was when the panel goes (Ivan, 2026-11-16: the two stood together
   * while one slid in and the other out). */
  const isUpNextDisplaced = isTagPanelOpen || isChangesPanelOpen;
  const hasLibrary = roots.length > 0;
  const shownTotals = useLibraryAnswer(
    hasLibrary && !isHidden && shownTracksQuery !== undefined
      ? { type: 'totals', query: shownTracksQuery }
      : undefined,
  );

  const handleAddFolder = () => {
    addFolder().catch(() => undefined);
  };

  // A drag or drop a part of the card has already taken — a lyrics file on
  // the Lyrics tab — is not a folder for the library, and the card's edge
  // stops saying it is. Said by the part calling `preventDefault`, so the
  // card still hears the event and its edge is never left lit.
  const onDragOver = (event: DragEvent<HTMLElement>) => {
    if (event.defaultPrevented) {
      setIsDragOver(false);
      return;
    }
    // Required for the element to accept the drop at all.
    event.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    setIsDragOver(false);
    if (event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    const paths = Array.from(event.dataTransfer.files)
      .map(droppedFilePath)
      .filter((path): path is string => path.length > 0);
    if (paths.length === 0) {
      return;
    }
    // An empty library takes a drop as the folders to read, as its empty
    // state says; one with music plays what was dropped.
    if (hasLibrary) {
      playDroppedFiles(paths).catch(() => undefined);
    } else {
      addFolderPaths(paths).catch(() => undefined);
    }
  };

  // Audio lives in LibraryPlayerProvider's detached decks. With no video
  // element to keep, an off-tab library needs no workspace DOM at all.
  if (isHidden && !videoTrackId) {
    return null;
  }

  // Withheld while a record is open, because this orders the SHELF and the
  // record replaces it — except in Cover Flow, whose record opens under the
  // row it reorders. Withheld on Playlists, which keep their own order, and
  // over a film, which has the tab and nothing to order.
  const canSort =
    !(isDrilledIn && viewMode !== 'coverflow') &&
    browseMode !== 'playlist' &&
    videoTrackId === undefined;

  /**
   * A film has the tab until the reader goes somewhere else: a shelf, a
   * folder or a playlist picked in the rail, a step of the place bar, a view
   * or a search, closes it and shows that place (Ivan, 2026-11-15: "when I jump out of
   * the video it needs to exit the video, because I moved to Albums and it
   * was still showing the video").
   */
  const leaveFilm = () => {
    if (videoTrackId) {
      closeVideo();
    }
  };
  /**
   * The same for an album's, folder's or selection's tag page (Ivan,
   * 2026-11-16: "cuando le dé clic en Coverflow o algo, tiene que ir para
   * atrás, salir de ahí"). `go` waits only while the page asks about unsaved
   * edits, and is dropped if the reader keeps editing.
   */
  const leaveFor = (go: () => void) => {
    leaveFilm();
    tagEditor.leavePage(go);
  };

  const upNextCount = upNextTotal(upNext, upNextRestTotal);
  /** The picture owns the screen: no bar, no rail, no status line. */
  const isVideoFull = Boolean(videoTrackId) && isFullScreen;

  const studio = (
    <section
      className={`library-workspace${isDragOver ? ' is-drag-over' : ''}${
        hasLibrary ? ' has-library' : ''
      }${
        // Only while the panel is drawn: folded, its column gives the width
        // back. Over a video too — the queue stands BESIDE the picture, as
        // karaoke's playlist does, never over a strip of it.
        !isUpNextCollapsed ? ' has-up-next' : ''
      }${isUpNextOverVideo ? ' has-video' : ''}${
        isUpNextDrawer ? ' has-up-next-floating' : ''
      }${
        // The picture owns the screen; said on the card so the stylesheet
        // need not ask the card's subtree with `:has()`.
        isVideoFull ? ' is-video-full' : ''
      }${
        isResizingUpNext && !isHidden && !isUpNextCollapsed
          ? ' is-resizing-up-next'
          : ''
      }${
        isTagPanelOpen ? ' has-tag-panel' : ''
      }${isChangesPanelOpen ? ' has-changes-panel' : ''}`}
      ref={cardRef}
      aria-label={t('tabs.library')}
      aria-hidden={isHidden}
      // The song on the transport as a press begins — captured ahead of the
      // press itself, which may change it. See `handleRestartTrack`.
      onClickCapture={(event) => {
        if (event.detail === 1) {
          transportAtPressRef.current = transportRef.current.trackId;
        }
      }}
      style={
        {
          '--up-next-width': `${upNextWidth}px`,
          // What the surprise draw has to clear inside the main column.
          '--library-chrome-height': `${chromeHeight}px`,
        } as CSSProperties
      }
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* From the first run too: an empty library shows the shelves a folder
          will fill, with the empty state beside them rather than alone in
          the middle of a bare card (Ivan, 2026-11-15). On the studio rail
          every page with one shares (`StudioRail`): the Library's own name
          beside a pin that folds it to its glyphs, the splitter on its
          edge. Over a video in full screen it stays mounted and is not drawn
          (`.is-video-full`), so the folder tree keeps what was open. */}
      {!isHidden && (
        <StudioRail
          rail={rail}
          isPinned={isRailPinned}
          onPinnedChange={setRailPinned}
          heading={t('library.rail.library')}
        >
          <LibraryShelfRail
            browseMode={browseMode}
            counts={counts}
            roots={roots}
            playlists={playlists}
            openFolderPath={openFolderPath}
            folderRevealCount={folderRevealCount}
            onGoToPlaying={
              playingTrack
                ? () => {
                    leaveFor(() =>
                      handleShowPlayingFolder(
                        trackFolderPath(playingTrack.path),
                        playingTrack.id,
                      ),
                    );
                  }
                : undefined
            }
            openPlaylistId={openPlaylistId}
            onBrowseMode={(mode) => {
              leaveFor(() => handleBrowseMode(mode));
            }}
            onOpenFolder={(folder) => {
              leaveFor(() => handlePlaceFolder(folder));
            }}
            onShowPlaylist={(playlistId) => {
              leaveFor(() => handleShowPlaylist(playlistId));
            }}
            onAddFolder={handleAddFolder}
            onRemoveRoot={(rootId) => {
              removeRoot(rootId).catch(() => undefined);
            }}
          />
        </StudioRail>
      )}
      <div className="library-main">
        {/* First in the column, so hiding the workspace never remounts a
            playing video: hidden, only this engine and its wrapper stay. */}
        {videoTrackId && (
          <LibraryVideoStage
            isHidden={isHidden}
            isFullScreen={isFullScreen}
            onToggleFullScreen={onToggleFullScreen}
          />
        )}
        {!isHidden && (
          <>
            {/* A library that emptied itself after a bad shutdown, said once
                and dismissibly rather than folded into the empty state. */}
            {wasReset && !isResetNoticeDismissed && (
              <div className="library-workspace__notice" role="status">
                <span>{t('library.indexReset')}</span>
                <button
                  type="button"
                  aria-label={t('app.dismiss')}
                  onClick={() => setIsResetNoticeDismissed(true)}
                >
                  <DismissGlyph />
                </button>
              </div>
            )}
            {/* Worth more than the one above: a rescan puts songs back, and
                nothing puts back a playlist. */}
            {playlistsWereReset && !isPlaylistNoticeDismissed && (
              <div className="library-workspace__notice" role="status">
                <span>{t('library.playlist.reset')}</span>
                <button
                  type="button"
                  aria-label={t('app.dismiss')}
                  onClick={() => setIsPlaylistNoticeDismissed(true)}
                >
                  <DismissGlyph />
                </button>
              </div>
            )}
            {/* Over a video too: the picture takes what is left under the
                bar, so leaving a video is the same gesture as leaving
                anything else (`has-video` orders the two). */}
            {hasLibrary && (
              <div className="library-head" ref={chromeRef}>
                <LibraryTopBar
                  browseMode={browseMode}
                  viewMode={viewMode}
                  sort={sort}
                  sortDirection={sortDirection}
                  // Over a film the views and the search are still there, and
                  // either one leaves the film for what it asks for (Ivan,
                  // 2026-11-15: "if we search we just exit the video", "or
                  // if we click Details or Grid we go to that view").
                  onViewMode={(mode) => {
                    leaveFor(() => chooseViewMode(mode));
                  }}
                  onSort={canSort ? handlePickSort : undefined}
                  onSortDirection={canSort ? handleSortDirection : undefined}
                  query={query}
                  // The search is taken at once, as typed — a controlled box
                  // that waited on the page's question would drop the keys
                  // pressed meanwhile; its results show once the page goes.
                  onQuery={(next) => {
                    leaveFilm();
                    handleQuery(next);
                    tagEditor.leavePage();
                  }}
                  // Over a video the back arrow leaves the film for the shelf
                  // it was opened from, where the picture's own Back button
                  // used to float (Ivan, 2026-11-15: "improve the video view,
                  // that back button and things, to be like the music with
                  // the navigator").
                  history={
                    videoTrackId
                      ? {
                          canGoBack: true,
                          canGoForward: false,
                          onGoBack: closeVideo,
                          onGoForward: () => undefined,
                        }
                      : {
                          // Over a tag page, Back is one step: off the page,
                          // to the shelf it was opened on.
                          canGoBack: canGoBack || isTagPage,
                          canGoForward,
                          onGoBack: () =>
                            isTagPage ? tagEditor.leavePage() : handleGoBack(),
                          onGoForward: () => leaveFor(handleGoForward),
                        }
                  }
                  tail={
                    !isVideoFull && (
                      <>
                        <LibraryUpNextChip
                          isOpen={!isUpNextCollapsed}
                          count={upNextCount}
                          onToggle={() => setIsUpNextCollapsed((open) => !open)}
                        />
                        <LibraryTuneChip />
                      </>
                    )
                  }
                />
                {/* Where the reader stands, over every shelf and view. On the
                    Folders shelf inside a folder the path is the start, as
                    in a file manager. Over a video, the film is the last
                    step, and any step before it leaves the film for it. */}
                {trackCount > 0 && (
                  <LibraryPlaceBar
                    shelf={
                      browseMode === 'folder' &&
                      openFolderPath !== undefined &&
                      !isSearching
                        ? undefined
                        : t(SHELF_LABEL_KEYS[browseMode])
                    }
                    folderPath={openFolderPath}
                    roots={roots}
                    record={
                      videoTitle === undefined
                        ? placeRecord
                        : { kind: 'video', name: videoTitle }
                    }
                    onAllMusic={() => {
                      leaveFor(handleAllMusic);
                    }}
                    onOpenFolder={(folder) => {
                      leaveFor(() => handlePlaceFolder(folder));
                    }}
                  />
                )}
              </div>
            )}
            {/* The corner the long jobs float in, over the shelf rather
                than pushing it down: a tag write, from its first file to its
                result, over a scan when both run (Ivan, 2026-11-16: "it makes
                the ui to push down ... make that one floating on the corner
                like the lib scan"). */}
            <div className="library-corner">
              <LibraryTagWriteCard />
              {isScanning && progress && !isScanNoticeHidden && (
                <LibraryScanProgress
                  progress={progress}
                  onCancel={cancelScan}
                  onHide={hideScanNotice}
                />
              )}
            </div>
            {/* Only once the index has been read: it starts empty, and gated
                on the count alone this greeted a full library with "no music
                yet" every time the tab opened. */}
            {isIndexLoaded && trackCount === 0 && (
              <LibraryEmptyState
                karaokeSkippedCount={karaokeSkippedCount}
                onAddFolder={handleAddFolder}
              />
            )}
            {!isIndexLoaded && (
              <div className="library-loading" role="status">
                <Spinner />
              </div>
            )}
            {/* An album, a folder or a selection being edited: the page is
                the editor until it is saved or left. */}
            {tagEditor.view?.kind === 'albumNames' && (
              <LibraryTagAlbumNamesPage key={tagEditor.view.folderId ?? ''} />
            )}
            {tagEditor.view?.kind === 'folders' && (
              <LibraryTagFoldersPage key={tagEditor.view.folderId} />
            )}
            {tagEditor.view?.kind === 'set' && (
              <LibraryTagSetEditor
                key={`${tagEditor.view.ids.join('|')}${tagEditor.view.fix ? '|fix' : ''}`}
              />
            )}
            {!isTagPage && (
              <LibraryShelfViews
                shelf={shelf}
                navigation={navigation}
                steps={steps}
                surpriseStageRef={surpriseStageRef}
              />
            )}
            {/* Over whichever shelf is drawn, after every view so it lies
                above them. Never over a video, which has the tab. */}
            <SurpriseDrawLayer
              isShelfShown={trackCount > 0 && !videoTrackId && !isTagPage}
              stageRef={surpriseStageRef}
              onPick={showSurprisePick}
            />
          </>
        )}
      </div>
      {/* The queue belongs to the tab rather than to whichever shelf is
          drawing it: a column of its own. Mounted folded as well, so it
          closes and opens on the Plus rail's motion instead of vanishing. */}
      {!isHidden && (
        <div className="library-side">
          {/* The karaoke panes' splitter, on the column's inner edge.
              Dragging left widens the queue: the panel is anchored right. */}
          {tagEditor.isProblemsOpen && <LibraryTagProblemsPanel />}
          {!tagEditor.isProblemsOpen && tagEditor.view?.kind === 'song' && (
            <LibraryTagSongPanel />
          )}
          {isChangesPanelOpen && <LibraryTagChangesPanel />}
          {!isUpNextDisplaced && !isUpNextCollapsed && (
            <div className="library-up-next__splitter">
              <KaraokePaneSplitter
                orientation="vertical"
                ariaLabel={t('library.upNext')}
                valuePercent={
                  ((upNextWidth - UP_NEXT_MIN) / (UP_NEXT_MAX - UP_NEXT_MIN)) *
                  100
                }
                onStart={() => {
                  upNextResizeStartRef.current = upNextWidth;
                  setIsResizingUpNext(true);
                }}
                onDrag={(delta) => {
                  const next = Math.min(
                    UP_NEXT_MAX,
                    Math.max(UP_NEXT_MIN, upNextResizeStartRef.current - delta),
                  );
                  upNextDraggedToRef.current = next;
                  setUpNextWidth(next);
                }}
                onEnd={() => {
                  setIsResizingUpNext(false);
                  writePersistedText(
                    UP_NEXT_WIDTH_KEY,
                    String(upNextDraggedToRef.current),
                  );
                }}
              />
            </div>
          )}
          <LibraryRightPane
            isCollapsed={isUpNextCollapsed || isUpNextDisplaced}
            canSurprise={trackCount > 0 && !videoTrackId}
            head={
              isUpNextDrawer && (
                <LibraryUpNextChip
                  isOpen={!isUpNextCollapsed}
                  count={upNextCount}
                  onToggle={() => setIsUpNextCollapsed(true)}
                />
              )
            }
          />
        </div>
      )}
      {!isHidden && hasLibrary && (
        <LibraryStatusLine
          shown={shownTotals}
          shownKind={browseMode === 'video' ? 'video' : 'song'}
          counts={counts}
          isScanning={isScanning}
          progress={progress}
          isScanNoticeHidden={isScanNoticeHidden}
          onShowScan={showScanNotice}
          onRescan={() => {
            rescan().catch(() => undefined);
          }}
          onForceRescan={() => {
            forceRescan().catch(() => undefined);
          }}
        />
      )}
    </section>
  );

  return (
    <div
      className={`library-page workspace-tab-panel workspace-tab-panel--library${
        isHidden ? ' is-hidden' : ''
      }${isGraphBackdrop ? ' is-playback-backdrop' : ''}${
        isDragOver ? ' is-drag-over' : ''
      }${isVideoFull ? ' is-video-full' : ''}`}
    >
      {studio}
      {/* Tune with AI, beside the songs and to the right of Up next. Not
          while the film plays under another page's expanded graph: that
          page has the pane, and it is one pane. */}
      <SoundChatColumn isOpen={isTuning && !isHidden && !isGraphBackdrop} />
    </div>
  );
};

export default LibraryWorkspaceView;
