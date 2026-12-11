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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../utils/I18nContext';
import { useLibrary } from './LibraryContext';
import { usePlaylists } from './PlaylistContext';
import { useLibraryPlayerSession } from './player/LibraryPlayerContext';
import {
  BROWSE_MODE_KEY,
  BROWSE_MODES,
  forgetFolderReading,
  OPEN_ALBUM_KEY,
  OPEN_ARTIST_KEY,
  OPEN_FOLDER_KEY,
  OPEN_GENRE_KEY,
  OPEN_PLAYLIST_KEY,
  readPersistedMode,
  readPersistedText,
  SORT_DIRECTION_KEY,
  SORT_DIRECTIONS,
  SORT_KEY,
  SEARCH_FOLDER_OPENED_KEY,
  SEARCH_KEY,
  SEARCH_SORT_CHOSEN_KEY,
  SORTS,
  UP_NEXT_DEFAULT_WIDTH,
  UP_NEXT_FLOAT_WIDTH,
  UP_NEXT_FLOAT_WIDTH_TUNING,
  UP_NEXT_MAX,
  UP_NEXT_MIN,
  UP_NEXT_COLLAPSED_KEY,
  UP_NEXT_WIDTH_KEY,
  VIEW_MODE_KEY,
  VIEW_MODES,
  writePersistedMode,
  writePersistedText,
} from './libraryWorkspacePrefs';
import { holdPlacesTo, isBeneathRoots, rootsSignature } from './libraryPlaces';
import {
  type ILibraryTrack,
  type TLibraryBrowseMode,
  type TLibrarySort,
  type TLibrarySortDirection,
  type TLibraryViewMode,
} from '../../common/library/types';
import {
  isTrackBeneathFolder,
  normaliseFolderPath,
  parentFolderPath,
  trackFolderPath,
} from '../../common/library/grouping';
import { shelfQueryFor } from './libraryShelfQuery';
import { useLibraryList } from './useLibraryList';
import { useSoundChat } from '../soundChat/soundChatStore';
import { type ILibraryWorkspaceProps } from './LibraryWorkspace';
import shelfItemOf from './shelfItem';

/**
 * The song put back at launch has been shown (`showLoadedSong`): once per
 * window, not once per mount - a Library rebuilt on the way back from
 * another tab is where the reader left it, never pulled to the song again.
 */
const launchReveal = { isDone: false };

/**
 * The Library's shelf: the index and the queue, the browse mode, view and
 * sort, what is open in each mode and where the reader is inside it, the
 * Up next pane, and the list the shelf shows — everything the navigation
 * and the markup read, returned as one object in the order it is declared.
 */
const useLibraryWorkspaceShelf = ({
  revealRequest,
}: Pick<ILibraryWorkspaceProps, 'revealRequest'>) => {
  const { t } = useTranslation();
  const {
    summary,
    isIndexLoaded,
    isScanning,
    progress,
    isScanNoticeHidden,
    hideScanNotice,
    showScanNotice,
    addFolder,
    addFolderPaths,
    rescan,
    forceRescan,
    cancelScan,
    removeRoot,
    queueFiles,
  } = useLibrary();
  const { roots, wasReset, trackCount } = summary;
  const { playlists, wasReset: playlistsWereReset } = usePlaylists();
  const {
    playTracks,
    retargetQueue,
    topUpQueue,
    queue,
    appendToQueue,
    upNext,
    videoTrackId,
    track: playingTrack,
    isPlaying,
    seek,
    closeVideo,
  } = useLibraryPlayerSession();
  /**
   * Files dropped on the Library play, songs and films alike, in the order
   * they were dropped (Ivan, 2026-11-15: "what happens if I drop videos into
   * the Library player? We just play those"). They join the library on the
   * way, as a drop on the queue already does; a dropped folder plays what
   * is in it. Nothing playable in the drop leaves what is playing alone.
   */
  const playDroppedFiles = useCallback(
    async (paths: string[]) => {
      const trackIds = await queueFiles(paths);
      const first = trackIds[0];
      if (first !== undefined) {
        playTracks(trackIds, first);
      }
    },
    [playTracks, queueFiles],
  );

  /** The film on the tab, named in the place bar after the shelf it was
   * opened from. */
  const videoTitle =
    videoTrackId !== undefined && playingTrack?.id === videoTrackId
      ? playingTrack.title
      : undefined;

  /**
   * The Up Next panel's fold, and the width it takes when open.
   *
   * FOLDED WHEN THERE IS NOTHING IN IT, OPEN THE MOMENT THERE IS. A launch
   * with an empty list should not spend a fifth of the tab on saying so, and
   * a list that has just been added to should not have to be found. After
   * that it is the reader's: folding it by hand sticks until the list next
   * goes from empty to not.
   */
  //
  // AND IT COMES BACK AS IT WAS LEFT (Ivan, 2026-11-15: "coming from Karaoke
  // to the Library it forces Up Next open even when it was closed - open it
  // with no animation, like coming from DSP"). Karaoke playing takes the
  // Library's place as the last thing played, so the Library unmounts and is
  // built again on the way back, where DSP leaves it standing. Rebuilt, the
  // panel started folded, the list arrived, "from empty to not" opened it -
  // the slide in, over whatever the reader had chosen. The fold is kept
  // (`UP_NEXT_COLLAPSED_KEY`): a rebuilt Library starts in it, so nothing
  // moves, and the list arriving is not news.
  const [rememberedFold] = useState(() =>
    readPersistedText(UP_NEXT_COLLAPSED_KEY),
  );
  const [isUpNextCollapsed, setIsUpNextCollapsed] = useState(
    () => rememberedFold !== 'off',
  );
  const hadUpNextRef = useRef(rememberedFold !== undefined);
  useEffect(() => {
    const has = upNext.length > 0;
    // Folded by the reader, it stays folded whatever starts playing (Ivan,
    // 2026-11-15: "if Up Next is closed it needs to keep closed on
    // changes"): the list filling again is not a reason to open it.
    const isFoldedByChoice = readPersistedText(UP_NEXT_COLLAPSED_KEY) === 'on';
    if (has && !hadUpNextRef.current && !isFoldedByChoice) {
      setIsUpNextCollapsed(false);
    }
    hadUpNextRef.current = has;
  }, [upNext.length]);
  // Kept once it has been shown or changed: the fold a first launch starts
  // in is not a choice, and keeping it would switch the rule above off.
  const firstFoldRef = useRef<boolean | undefined>(isUpNextCollapsed);
  useEffect(() => {
    if (
      rememberedFold === undefined &&
      isUpNextCollapsed === firstFoldRef.current
    ) {
      return;
    }
    firstFoldRef.current = undefined;
    writePersistedText(UP_NEXT_COLLAPSED_KEY, isUpNextCollapsed ? 'on' : 'off');
  }, [isUpNextCollapsed, rememberedFold]);

  /** Dragged from the panel's own edge; remembered for the next session. */
  const [upNextWidth, setUpNextWidth] = useState(() => {
    const stored = Number(readPersistedText(UP_NEXT_WIDTH_KEY));
    return Number.isFinite(stored) && stored > 0
      ? Math.min(UP_NEXT_MAX, Math.max(UP_NEXT_MIN, stored))
      : UP_NEXT_DEFAULT_WIDTH;
  });
  /** The width the drag started from — the splitter reports a delta, not a
   * position, exactly as the karaoke panes' does. */
  const upNextResizeStartRef = useRef(upNextWidth);
  /**
   * The queue's edge is being dragged. Published on the card as
   * `is-resizing-up-next` for the stylesheet, which used to find it out with
   * `:has(.library-up-next__splitter .is-dragging)` — and paid for it: every
   * queue row picked up or put down re-asked the card, 9 ms a time against
   * 0.2 measured, because the rows' own drag wears `is-dragging` too.
   */
  const [isResizingUpNext, setIsResizingUpNext] = useState(false);
  /**
   * The width the last drag step asked for, remembered once the drag ends.
   *
   * Not on every width: it was an effect on the width, so each pointer move
   * of a drag wrote localStorage, which is synchronous, on the thread drawing
   * the drag — `commitPaneSizes` writes on release for the same reason. A ref
   * rather than the state, because a keyboard step is start, drag and end in
   * one handler, where the end still sees the width from before the step.
   */
  const upNextDraggedToRef = useRef(upNextWidth);

  /** Not over a video: there the picture is the whole surface. */
  /**
   * The queue is drawn on every surface this tab has, the picture included.
   *
   * It was withheld while a video played, on the reasoning that the picture
   * is the whole surface — but a video is a queue entry like any other, and
   * "what is next" is exactly the question a listener has while one is
   * playing. Karaoke keeps its playlist beside the stage in full screen for
   * the same reason. Over the picture it floats rather than taking a strip of
   * its own: see `is-over-video`.
   */
  const isUpNextOverVideo = videoTrackId !== undefined;

  /**
   * Narrow enough that the queue stops taking a strip and stands over the
   * shelf instead — a drawer.
   *
   * Measured in JS rather than left to the container query that used to own
   * this, because the drawer is not only a layout: it draws over the toolbar,
   * it blurs what is behind it, and a press outside it puts it away. The last
   * of those needs a listener, and a listener cannot read a container query.
   * One source of truth, and CSS follows the class.
   *
   * A `ResizeObserver`, which is what the queue panel already watches its own
   * scrollport with. The card is what is asked, not the window: the queue
   * takes a fifth of the card, so the two disagree by exactly the amount that
   * decides this.
   *
   * A CALLBACK REF, like the chrome's below, because the card is not one
   * element for the life of this hook: off its tab the workspace renders
   * nothing (`LibraryWorkspaceView`), and coming back mounts a new card. An
   * effect over a `useRef` observed only the card that existed at mount — or
   * none, if the hook mounted with the tab hidden — and kept watching a
   * detached one, whose zero width is ignored below. The drawer then stayed
   * whatever the last live card had been, so the same width docked the queue
   * one time and floated it the next (Ivan, 2026-11-15).
   */
  const [cardFit, setCardFit] = useState<'wide' | 'snug' | 'narrow'>('wide');
  const { open: isTuning } = useSoundChat();
  const isCardNarrow =
    cardFit === 'narrow' || (cardFit === 'snug' && !isTuning);
  const cardObserverRef = useRef<ResizeObserver | undefined>(undefined);
  const cardRef = useCallback((node: HTMLElement | null) => {
    cardObserverRef.current?.disconnect();
    cardObserverRef.current = undefined;
    if (!node || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries[entries.length - 1]?.contentRect.width;
      // A HIDDEN CARD HAS NO WIDTH TO JUDGE, and zero is not narrow.
      //
      // Over a video the card stays mounted while the tab is hidden, and
      // reports a width of 0 — which read as "very narrow", turned the drawer
      // on, and armed the press-outside listener. The next click anywhere in
      // the app, on any other tab, then folded the queue away for no reason
      // the reader could see. Nothing measurable means nothing to reconsider.
      if (width !== undefined && width > 0) {
        if (width < UP_NEXT_FLOAT_WIDTH_TUNING) {
          setCardFit('narrow');
        } else {
          setCardFit(width < UP_NEXT_FLOAT_WIDTH ? 'snug' : 'wide');
        }
      }
    });
    // Observing reports the current size at once, so a new card is judged on
    // its first frame rather than at its first resize.
    observer.observe(node);
    cardObserverRef.current = observer;
  }, []);
  useEffect(
    () => () => {
      cardObserverRef.current?.disconnect();
    },
    [],
  );
  /**
   * How tall the controls above the shelf are, so the drawer can start below
   * them.
   *
   * A drawer that covers the list is the point; one that covers the toolbar is
   * a bug — it took the search box and the folder controls with it, and there
   * was no way to reach them without closing the queue first. The row's height
   * is not a constant: it is one line or two depending on what has collapsed,
   * so it is measured rather than guessed at.
   */
  const [chromeHeight, setChromeHeight] = useState(0);
  const chromeObserverRef = useRef<ResizeObserver | undefined>(undefined);
  /**
   * A CALLBACK REF, not an effect over a `useRef`.
   *
   * The row is only rendered once the library has something in it, so on the
   * first pass there is no element to observe — and an effect with no
   * dependencies runs exactly once, before it exists. The height stayed at
   * zero, and the queue opened over the toolbar it was supposed to start
   * below. A callback ref fires when the node arrives, whenever that is.
   */
  const chromeRef = useCallback((node: HTMLDivElement | null) => {
    chromeObserverRef.current?.disconnect();
    chromeObserverRef.current = undefined;
    if (!node || typeof ResizeObserver === 'undefined') {
      return;
    }
    setChromeHeight(Math.round(node.getBoundingClientRect().height));
    const observer = new ResizeObserver((entries) => {
      // The border box: the head pads its top, and a content height short
      // by that padding put the drawer's edge across the breadcrumb.
      const height = entries[entries.length - 1]?.borderBoxSize?.[0]?.blockSize;
      if (height !== undefined && height > 0) {
        setChromeHeight(Math.round(height));
      }
    });
    observer.observe(node);
    chromeObserverRef.current = observer;
  }, []);
  useEffect(
    () => () => {
      chromeObserverRef.current?.disconnect();
    },
    [],
  );
  /**
   * Whether the queue stands over the shelf as a drawer rather than beside
   * it. Not whether it is open: the drawer keeps its look while it folds away
   * (`Library.scss`), or its shadow would drop off the first frame of closing.
   */
  const isUpNextDrawer = isCardNarrow && !isUpNextOverVideo;
  const isUpNextFloating = isUpNextDrawer && !isUpNextCollapsed;

  /**
   * A press anywhere else puts the drawer away.
   *
   * Only while it IS a drawer. In the strip layout the shelf beside it is not
   * "outside" anything — the two stand side by side — and folding the queue
   * because somebody clicked a song would be the worst kind of surprise.
   */
  useEffect(() => {
    if (!isUpNextFloating) {
      return undefined;
    }
    const onPointerDown = ({ target }: globalThis.MouseEvent) => {
      // The chip that opens it counts as inside: a press on it while the
      // drawer is up would otherwise close and reopen in one gesture, and the
      // drawer would look like it never went away.
      if (
        target instanceof Element &&
        !target.closest('.library-up-next, .library-up-next__chip')
      ) {
        setIsUpNextCollapsed(true);
      }
    };
    // Escape puts it away too, as every sheet here goes — unless something
    // in it answered the key first (a menu, a field clearing its text).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setIsUpNextCollapsed(true);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isUpNextFloating]);

  /**
   * The mark on the row, which is not the same as the track that is loaded.
   *
   * A paused song is the selected row and nothing more — the animated meter
   * beside a title says "this is what you are hearing", and there is nothing
   * to hear. `playingTrack` itself stays the loaded one wherever the question
   * is which album to open or which row to reveal, because that is still the
   * song being listened to.
   */
  const playingMarkId = isPlaying ? playingTrack?.id : undefined;

  const [isDragOver, setIsDragOver] = useState(false);
  const [isResetNoticeDismissed, setIsResetNoticeDismissed] = useState(false);
  const [isPlaylistNoticeDismissed, setIsPlaylistNoticeDismissed] =
    useState(false);

  // The toolbar's own state. Held here rather than inside `LibraryToolbar` so
  // that component stays a pure controlled view, testable without a
  // `LibraryProvider` above it.
  const [browseMode, setBrowseMode] = useState<TLibraryBrowseMode>(() => {
    forgetFolderReading();
    return readPersistedMode(BROWSE_MODE_KEY, BROWSE_MODES, 'album');
  });
  // Cover Flow on a fresh install, and albums with it: the first thing the
  // library should be is a shelf of covers, because that is what somebody
  // recognises their own music by. The grid is a fine second look and the list
  // is the one for work; neither is the one to open on. Anybody who picks
  // another keeps it — this is only the value with nothing remembered yet.
  const [viewMode, setViewMode] = useState<TLibraryViewMode>(() =>
    readPersistedMode(VIEW_MODE_KEY, VIEW_MODES, 'coverflow'),
  );
  const [sortDirection, setSortDirection] = useState<TLibrarySortDirection>(
    () => readPersistedMode(SORT_DIRECTION_KEY, SORT_DIRECTIONS, 'asc'),
  );
  const [sort, setSort] = useState<TLibrarySort>(() =>
    readPersistedMode(SORT_KEY, SORTS, 'title'),
  );
  const [query, setQuery] = useState(() => readPersistedText(SEARCH_KEY) ?? '');
  // Whether the order on screen was asked for or merely inherited. See
  // `viewSort`: it is the difference between "these are your matches, best
  // first" and "these are your matches, by year".
  const [isSortChosen, setIsSortChosen] = useState(
    () => readPersistedText(SEARCH_SORT_CHOSEN_KEY) === 'on',
  );

  // The drill-in behind a grid tile or a list row, kept across restarts along
  // with the browse and view modes: coming back and finding the album you
  // were reading closed is the same loss as finding the wrong view selected.
  //
  // Nothing validates these on the way in, deliberately. An id that no longer
  // groups to anything makes `LibraryDetail` orphan itself and call `onBack`
  // — the same path a rescan mid-session already takes — so a stale id
  // costs one render of nothing rather than needing a check here that would
  // have to run before the index has even arrived.
  const [openFolderPath, setOpenFolderPath] = useState<string | undefined>(() =>
    readPersistedText(OPEN_FOLDER_KEY),
  );
  const [openAlbumId, setOpenAlbumId] = useState<string | undefined>(() =>
    readPersistedText(OPEN_ALBUM_KEY),
  );
  const [openArtistId, setOpenArtistId] = useState<string | undefined>(() =>
    readPersistedText(OPEN_ARTIST_KEY),
  );
  const [openGenreId, setOpenGenreId] = useState<string | undefined>(() =>
    readPersistedText(OPEN_GENRE_KEY),
  );
  const [openPlaylistId, setOpenPlaylistId] = useState<string | undefined>(() =>
    readPersistedText(OPEN_PLAYLIST_KEY),
  );
  /**
   * Under a search on the Folders shelf, the folder the reader stands in was
   * OPENED from a result, not only stood in, so it is drawn as its panel.
   * The folder is both readings on that shelf, and a search answers the
   * standing one from the shelf; a result pressed there only moved where
   * the search's own matches go first, and the folder never opened (Ivan,
   * 2026-11-17). Read through `isResultFolderOpen` in the navigation, which
   * holds it to a search on the Folders shelf. Kept across a restart with
   * the search it was opened from.
   */
  const [isFolderOpened, setIsFolderOpened] = useState(
    () => readPersistedText(SEARCH_FOLDER_OPENED_KEY) === 'on',
  );

  /**
   * The folders the library reads, once the index has said what they are:
   * the places kept under other folders go (`holdPlacesTo`), and a folder
   * remembered from beneath a root since removed is let go, so the reader
   * lands on the shelf rather than inside a place that is not there.
   */
  useEffect(() => {
    if (!isIndexLoaded) {
      return;
    }
    holdPlacesTo(rootsSignature(roots));
    setOpenFolderPath((current) =>
      current === undefined || isBeneathRoots(current, roots)
        ? current
        : undefined,
    );
  }, [isIndexLoaded, roots]);

  useEffect(
    () => writePersistedText(OPEN_PLAYLIST_KEY, openPlaylistId),
    [openPlaylistId],
  );
  useEffect(
    () => writePersistedText(OPEN_ALBUM_KEY, openAlbumId),
    [openAlbumId],
  );
  useEffect(
    () => writePersistedText(OPEN_ARTIST_KEY, openArtistId),
    [openArtistId],
  );
  useEffect(
    () => writePersistedText(OPEN_GENRE_KEY, openGenreId),
    [openGenreId],
  );
  useEffect(
    () => writePersistedText(OPEN_FOLDER_KEY, openFolderPath),
    [openFolderPath],
  );

  // A keystroke's write, not a frame's: storage is synchronous, and the box
  // already re-asks the store on every key.
  useEffect(() => writePersistedText(SEARCH_KEY, query || undefined), [query]);
  useEffect(
    () =>
      writePersistedText(
        SEARCH_SORT_CHOSEN_KEY,
        isSortChosen ? 'on' : undefined,
      ),
    [isSortChosen],
  );
  useEffect(
    () =>
      writePersistedText(
        SEARCH_FOLDER_OPENED_KEY,
        isFolderOpened ? 'on' : undefined,
      ),
    [isFolderOpened],
  );

  useEffect(
    () => writePersistedMode(BROWSE_MODE_KEY, browseMode),
    [browseMode],
  );
  useEffect(() => writePersistedMode(VIEW_MODE_KEY, viewMode), [viewMode]);
  useEffect(() => writePersistedMode(SORT_KEY, sort), [sort]);
  useEffect(
    () => writePersistedMode(SORT_DIRECTION_KEY, sortDirection),
    [sortDirection],
  );

  // Set by whichever path changed the browse mode *and* set the drill-in for
  // it in the same pass — a reveal, or a browse chip carrying the open album
  // across. The effect below closes the drill-in on every other mode change;
  // this is how it tells the two apart. See that effect for why.
  const drillInDrivenMode = useRef<TLibraryBrowseMode | undefined>(undefined);

  /**
   * The row every view should scroll to and mark.
   *
   * Carries a nonce of its own so that asking twice for the same track still
   * moves the list — the reader may well have scrolled away in between, and
   * an id that looks unchanged would do nothing.
   *
   * Two things write it. The now-playing bar's "show me what is playing",
   * which also opens an album; and a switch to Songs, which is the one browse
   * mode with no drill-in to carry across and so carries the row instead —
   * without it, pressing Songs from an album dropped the reader at the top of
   * fourteen thousand of them with no sign of where they had been.
   */
  const [revealTrack, setRevealTrack] = useState<
    { trackId: string; nonce: number } | undefined
  >(undefined);
  const revealRow = useCallback((trackId: string) => {
    setRevealTrack((current) => ({
      trackId,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }, []);

  // "Show me what is playing", asked for by the now-playing bar. Browsing has
  // to move to albums first: the drill-in only exists in that mode, and the
  // browse-mode effect below closes any open album when the mode changes, so
  // setting both here in one pass is what makes the album survive the switch.
  // Keyed on the nonce so pressing it twice for the same album still works.
  const revealNonce = revealRequest?.nonce;
  const revealAlbumId = revealRequest?.albumId;
  const revealRequestTrackId = revealRequest?.trackId;
  useEffect(() => {
    if (revealAlbumId === undefined) {
      return;
    }
    drillInDrivenMode.current = 'album';
    setBrowseMode('album');
    setOpenArtistId(undefined);
    setOpenFolderPath(undefined);
    setOpenAlbumId(revealAlbumId);
    if (revealRequestTrackId !== undefined) {
      revealRow(revealRequestTrackId);
    }
    // `revealRequestTrackId` and `revealRow` are deliberately not
    // dependencies: this runs for a *request*, which the nonce identifies,
    // and listing the id would fire it again for an unrelated render that
    // happened to change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealAlbumId, revealNonce]);

  // An album id means nothing while artists are listed, and the reverse — a
  // mode change that brings no drill-in of its own closes whatever was open.
  //
  // Except when the switch was itself part of opening something: a reveal
  // moves to album mode *in order to* open an album, and a browse chip
  // re-derives the open album as the folder or artist it belongs to, both
  // in the same commit this effect fires on. The ref lets it recognise a
  // mode change that already settled the drill-in and leave it alone. A
  // boolean would not do — two of those in a row must both survive.
  // And except on the very first run, which is not a mode *change* at all —
  // it is this effect firing once on mount, and left ungated it threw away
  // the drill-in restored from the last session a frame after it was read
  // back.
  const hasSeenBrowseMode = useRef(false);
  useEffect(() => {
    if (!hasSeenBrowseMode.current) {
      hasSeenBrowseMode.current = true;
      return;
    }
    if (drillInDrivenMode.current === browseMode) {
      drillInDrivenMode.current = undefined;
      return;
    }
    setOpenAlbumId(undefined);
    setOpenArtistId(undefined);
    setOpenGenreId(undefined);
    // The open playlist goes with them, and unlike the folder below it has
    // no second reading: a playlist is a thing that was opened, never a
    // place the reader is standing, so it means nothing at all on a shelf of
    // albums.
    setOpenPlaylistId(undefined);
    // The folder stays. An album id means nothing while artists are listed —
    // that is what this effect is for — but a directory means the same thing
    // on every shelf, and it is where the reader is rather than what they had
    // opened. Cleared here it took them out of the folder they were standing
    // in every time they changed how it was arranged.
  }, [browseMode]);

  const karaokeSkippedCount = roots.reduce(
    (total, root) => total + root.karaokeSkipped,
    0,
  );

  // Spec §10: a root missing at rescan is marked offline and its tracks are
  // "kept and dimmed — never deleted". Recomputed only when the roots
  // themselves change, not on every render this workspace has (a scan tick,
  // most of all).
  const offlineRootIds = useMemo(
    () =>
      new Set(roots.filter((root) => root.isOffline).map((root) => root.id)),
    [roots],
  );

  /**
   * While a search is running, relevance IS the order — see `viewSort`.
   */
  const isSearching = query.trim().length > 0;

  /**
   * The order to hand the views: nothing while searching, which every one of
   * them reads as "leave this order alone" — the same meaning `LibraryDetail`
   * gives an unset sort for an album's own track listing.
   *
   * Until the reader asks for an order themselves. Relevance is the DEFAULT
   * under a search, not a lock on it: with a query in the box every column
   * header and the bar's own control went dead, on all five shelves, because
   * an unset sort tells the views to sort nothing. Pressing a header IS the
   * decision to stop ranking by relevance, so it takes effect; a new query
   * hands the ranking back.
   */
  const viewSort = isSearching && !isSortChosen ? undefined : sort;

  // What makes the list a DIFFERENT list, as opposed to the same list with
  // more in it. A scan republishes the whole index every batch, so the track
  // array's identity changes constantly and means nothing to the reader —
  // only these five do. The folder is one: the albums in `Pop` and the
  // albums in the whole library are two lists, each with its own place to
  // come back to, and without it stepping out of a folder kept the scroll
  // and selection of the one just left.
  const listResetKey = `${browseMode}|${openFolderPath ?? ''}|${query}|${sort}|${sortDirection}`;

  /**
   * The Folders shelf's row in Cover Flow is the level the open folder stands
   * on, so the open one is always among its neighbours: the row used to be
   * the roots and only the roots, and the second step into a tree closed the
   * panel and left a carousel of one card.
   */
  const folderLevel =
    browseMode === 'folder' &&
    viewMode === 'coverflow' &&
    openFolderPath !== undefined
      ? parentFolderPath(openFolderPath, roots)
      : undefined;

  /**
   * The shelf, as the store is asked for it — every rule of where the reader
   * stands and what a search reaches is `libraryShelfQuery.ts`'s. Every view
   * draws it a page at a time; none of them holds it whole.
   */
  const hasRoots = roots.length > 0;
  const shelfState = useMemo(
    () => ({
      browseMode,
      viewMode,
      folderPath: openFolderPath,
      search: query,
      sort: viewSort,
      direction: sortDirection,
      hasRoots,
      folderLevel,
    }),
    [
      browseMode,
      viewMode,
      openFolderPath,
      query,
      viewSort,
      sortDirection,
      hasRoots,
      folderLevel,
    ],
  );
  const shelfQuery = useMemo(() => shelfQueryFor(shelfState), [shelfState]);
  const shelfList = useLibraryList(shelfQuery);

  /**
   * The tile or cover the playing song belongs to on this shelf — its album,
   * artist, genre or folder, or the song itself — keyed the way the shelf
   * groups, so a cover and its songs never disagree about which is playing.
   * A song tagged with several genres marks the first: one cover can be the
   * one playing, and the tag's own order keeps the choice stable.
   */
  const playingItemId = useMemo(() => {
    if (!isPlaying || !playingTrack) {
      return undefined;
    }
    return shelfItemOf(browseMode, playingTrack);
  }, [browseMode, isPlaying, playingTrack]);

  /**
   * A cover for Cover Flow to centre, numbered so the same one twice still
   * moves the row. Written by `showSurprisePick`.
   */
  const [centreRequest, setCentreRequest] = useState<
    { id: string; nonce: number } | undefined
  >(undefined);
  /**
   * Surprise me's pick, shown where the reader is browsing (Ivan,
   * 2026-11-14: "it needs to also select that album so it shows down"). The
   * shelf moves to the cover the pick belongs to, and whatever drill-in was
   * open becomes the pick's own, so the panel under the row stops naming
   * the record that was playing before. Nothing opens that was not open.
   * Asked for while the draw spins, so Cover Flow is given back already
   * standing on it.
   */
  const showSurprisePick = useCallback(
    (track: ILibraryTrack) => {
      // A pick from outside the folder the reader stands in steps out of it.
      // A surprise comes from the whole library, but every shelf but Folders
      // is narrowed to that folder, so the place bar went on naming it over
      // the pick's own record — "Heidi Talbot › Exitos", Exitos being nowhere
      // in Heidi Talbot, and "Nothing in Heidi Talbot" over the row (Ivan,
      // 2026-11-15, after a surprise on Folders had left him standing there).
      if (
        browseMode !== 'folder' &&
        openFolderPath !== undefined &&
        !isTrackBeneathFolder(track.path, openFolderPath)
      ) {
        setOpenFolderPath(undefined);
      }
      if (browseMode === 'song') {
        revealRow(track.id);
        return;
      }
      if (browseMode === 'video' || browseMode === 'playlist') {
        return;
      }
      const itemId = shelfItemOf(browseMode, track);
      setCentreRequest((current) => ({
        id: itemId,
        nonce: (current?.nonce ?? 0) + 1,
      }));
      let isRecordOpen = true;
      if (browseMode === 'album' && openAlbumId !== undefined) {
        setOpenAlbumId(itemId);
      } else if (browseMode === 'artist' && openArtistId !== undefined) {
        setOpenArtistId(itemId);
      } else if (browseMode === 'genre' && openGenreId !== undefined) {
        setOpenGenreId(itemId);
      } else if (browseMode === 'folder' && openFolderPath !== undefined) {
        setOpenFolderPath(itemId);
      } else {
        isRecordOpen = false;
      }
      // The pick's own row in the record now open, marked and scrolled to
      // (Ivan, 2026-11-15: "sometimes during Surprise me the selected
      // highlight doesn't show"). The record changed to the pick's, and its
      // song played with the playing tint, but nothing asked the record's
      // list to select it, so the row had no mark when the record was the
      // same one or the list kept the selection of the one before.
      if (isRecordOpen) {
        revealRow(track.id);
      }
    },
    [
      browseMode,
      openAlbumId,
      openArtistId,
      openGenreId,
      openFolderPath,
      revealRow,
    ],
  );

  /**
   * A VIEW SWITCH WHILE A SONG IS LOADED SHOWS IT (Ivan, 2026-11-15:
   * "while playing a song, when I switch views it always shows that song in
   * view, or its root folder, or its album"). Details, Grid and Cover Flow are
   * three looks at the same shelf, and each opened wherever its own scroll
   * happened to be. The new view is handed what the playing song is on this
   * shelf: the song itself on Songs, its album, artist or genre on those, its
   * root on Folders' top level. With a record open the record keeps its
   * place, and the song is looked for inside it. This is the view switch
   * only: a shelf switch keeps where the reader stands, never what is playing
   * (`handleBrowseMode`).
   */
  const showLoadedSong = useCallback(
    (mode: TLibraryViewMode) => {
      // The loaded song, paused or not: it is still the one being listened
      // to, as the reveal from the now-playing bar has it.
      if (!playingTrack) {
        return;
      }
      const isRecordOpen =
        (browseMode === 'album' && openAlbumId !== undefined) ||
        (browseMode === 'artist' && openArtistId !== undefined) ||
        (browseMode === 'genre' && openGenreId !== undefined) ||
        (browseMode === 'folder' && openFolderPath !== undefined);
      if (browseMode === 'song' || isRecordOpen) {
        revealRow(playingTrack.id);
        return;
      }
      let itemId: string | undefined;
      if (browseMode === 'folder') {
        // The top level is the roots: the deepest one holding the song.
        const folder = trackFolderPath(playingTrack.path);
        [itemId] = roots
          .map((root) => normaliseFolderPath(root.path))
          .filter((path) => folder === path || folder.startsWith(`${path}/`))
          .sort((left, right) => right.length - left.length);
      } else if (browseMode !== 'video' && browseMode !== 'playlist') {
        itemId = shelfItemOf(browseMode, playingTrack);
      }
      if (itemId === undefined) {
        return;
      }
      // The list and the grid find any item of their row by id; Cover Flow
      // centres a container through its own request.
      if (mode === 'coverflow') {
        const id = itemId;
        setCentreRequest((current) => ({
          id,
          nonce: (current?.nonce ?? 0) + 1,
        }));
      } else {
        revealRow(itemId);
      }
    },
    [
      playingTrack,
      browseMode,
      openAlbumId,
      openArtistId,
      openGenreId,
      openFolderPath,
      revealRow,
      roots,
    ],
  );
  const chooseViewMode = useCallback(
    (mode: TLibraryViewMode) => {
      setViewMode(mode);
      if (mode !== viewMode) {
        showLoadedSong(mode);
      }
    },
    [showLoadedSong, viewMode],
  );

  /**
   * THE LIBRARY OPENS WHERE IT WAS LEFT (Ivan, 2026-11-15: "when opening
   * the app it needs to continue from where it left us in the Library, so
   * that song needs to be selected"). The song put back as the window
   * opens is shown and marked in the view it opens on, as a view switch
   * shows it - once in the window's life, the first time there is a loaded
   * song, so the reader is never pulled back to it afterwards
   * (`launchReveal`).
   */
  const loadedId = playingTrack?.id;
  useEffect(() => {
    if (loadedId === undefined || launchReveal.isDone) {
      return;
    }
    launchReveal.isDone = true;
    showLoadedSong(viewMode);
    // Once, for the first song loaded; `showLoadedSong` and `viewMode` are
    // read as they stand then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedId]);

  return {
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
    playTracks,
    retargetQueue,
    topUpQueue,
    queueSource: queue?.source,
    appendToQueue,
    upNext,
    videoTrackId,
    videoTitle,
    closeVideo,
    playingTrack,
    isPlaying,
    seek,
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
    playingMarkId,
    isDragOver,
    setIsDragOver,
    isResetNoticeDismissed,
    setIsResetNoticeDismissed,
    isPlaylistNoticeDismissed,
    setIsPlaylistNoticeDismissed,
    browseMode,
    setBrowseMode,
    viewMode,
    setViewMode,
    chooseViewMode,
    sortDirection,
    setSortDirection,
    sort,
    setSort,
    query,
    setQuery,
    setIsSortChosen,
    openFolderPath,
    setOpenFolderPath,
    openAlbumId,
    setOpenAlbumId,
    openArtistId,
    setOpenArtistId,
    openGenreId,
    setOpenGenreId,
    openPlaylistId,
    setOpenPlaylistId,
    isFolderOpened,
    setIsFolderOpened,
    drillInDrivenMode,
    revealTrack,
    revealRow,
    karaokeSkippedCount,
    offlineRootIds,
    isSearching,
    viewSort,
    listResetKey,
    shelfState,
    shelfQuery,
    shelfList,
    playingItemId,
    centreRequest,
    showSurprisePick,
  };
};

export type TLibraryWorkspaceShelf = ReturnType<
  typeof useLibraryWorkspaceShelf
>;

export default useLibraryWorkspaceShelf;
