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

import { useLayoutEffect, useRef } from 'react';
import type {
  ILibraryRoot,
  TLibraryBrowseMode,
} from '../../common/library/types';
import {
  FAVORITES_PLAYLIST_ID,
  type ILibraryPlaylist,
  sortPlaylists,
} from '../../common/library/playlists';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { formatCount } from './libraryFormat';
import LibraryFolderTree from './LibraryFolderTree';
import LibraryRootsMenu from './LibraryRootsMenu';
import { useLibraryPlace } from './useLibraryPlace';
import { type ILibraryShelfCounts } from './useLibraryAnswer';
import usePlaylistTileMenu from './usePlaylistTileMenu';

/** The shelves that read the files, in the order the chips had them. */
const SHELVES = [
  { mode: 'album', icon: 'album', label: 'library.browse.album' },
  { mode: 'artist', icon: 'artist', label: 'library.browse.artist' },
  { mode: 'genre', icon: 'genre', label: 'library.browse.genre' },
  { mode: 'song', icon: 'song', label: 'library.browse.song' },
  { mode: 'folder', icon: 'folder', label: 'library.browse.folder' },
  { mode: 'video', icon: 'video', label: 'library.videos' },
] as const satisfies readonly {
  mode: TLibraryBrowseMode;
  icon: MenuIconName;
  label: string;
}[];

interface ILibraryShelfRailProps {
  browseMode: TLibraryBrowseMode;
  counts: ILibraryShelfCounts;
  roots: readonly ILibraryRoot[];
  playlists: readonly ILibraryPlaylist[];
  /** The folder the reader stands in, lit in the tree. */
  openFolderPath: string | undefined;
  /** How many times the reader asked to go to what is playing (the tree's). */
  folderRevealCount: number;
  /**
   * To the folder of the song loaded, on the Folders shelf; absent while
   * nothing is loaded, when there is nowhere to go.
   */
  onGoToPlaying: (() => void) | undefined;
  /** The playlist open on the Playlists shelf, lit in the list. */
  openPlaylistId: string | undefined;
  onBrowseMode: (mode: TLibraryBrowseMode) => void;
  onOpenFolder: (folderPath: string) => void;
  onShowPlaylist: (playlistId: string) => void;
  onAddFolder: () => void;
  onRemoveRoot: (rootId: string) => void;
}

/**
 * THE SHELVES, AS A RAIL (Ivan, 2026-11-14: the "A + C" design).
 *
 * They were a row of chips over the shelf, which wrapped and crowded and
 * dropped its words at every narrower width. A rail names every shelf with
 * how much is on it, keeps the toolbar for finding and arranging, and has
 * room under Folders for the tree itself — so the Folders shelf is one view,
 * the tree, opening in place like Explorer's navigation pane.
 *
 * Then the reader's own shelf: Favourites and their playlists, each with its
 * count, a press away. Add folder and the folders being read close the rail.
 *
 * Folded - by its pin, or on a narrow card - the rail keeps its glyphs and
 * gives up its words (`studio-rail__word`, `StudioRail`), and every item
 * carries its name as a tooltip for then. A `nav` of plain buttons with `aria-current`, not a tablist: the
 * shelves are places, and a playlist inside them is one too.
 */
const LibraryShelfRail = ({
  browseMode,
  counts,
  roots,
  playlists,
  openFolderPath,
  folderRevealCount,
  onGoToPlaying,
  openPlaylistId,
  onBrowseMode,
  onOpenFolder,
  onShowPlaylist,
  onAddFolder,
  onRemoveRoot,
}: ILibraryShelfRailProps) => {
  const { t, locale } = useTranslation();
  const countOf = (mode: (typeof SHELVES)[number]['mode']) => {
    // Folders has no single number worth saying: every song is in one.
    if (mode === 'folder') {
      return undefined;
    }
    return counts[mode];
  };
  const isPlaylistShelf = browseMode === 'playlist';
  // A playlist's menu from its name here, as from its tile: play, Up next,
  // rename, delete. The name it is about is raised while it is open.
  const playlistMenu = usePlaylistTileMenu();

  /**
   * The rail's own scroll, kept across a tab switch and a restart like the
   * shelf's (`useLibraryPlace`): a tree opened deep and scrolled to its
   * folder came back at the top of the shelves. Owed until the rail is tall
   * enough to hold it, which a tree's branches make it only as each answers
   * - and a branch growing re-renders the branch, never the rail, so the
   * rail's rows are watched for their size instead.
   */
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { remember, settle } = useLibraryPlace({
    surface: 'rail',
    resetKey: '',
    elementRef: scrollRef,
    onPlaced: () => undefined,
  });
  const playlistCount = playlists.length;
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(settle);
    Array.from(element.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [browseMode, playlistCount, roots, settle]);

  return (
    <nav className="library-rail" aria-label={t('library.browse.aria')}>
      {/* No "Library" over the shelves: the rail's head says it, beside its
          pin (`StudioRail`), as every page with a rail names itself. */}
      <div
        className="library-rail__scroll"
        ref={scrollRef}
        onScroll={(event) => remember(event.currentTarget)}
      >
        {SHELVES.map(({ mode, icon, label }) => {
          const isActive = browseMode === mode;
          const count = countOf(mode);
          const shelfButton = (
            <button
              type="button"
              className={`library-rail__item${isActive ? ' is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              title={t(label)}
              onClick={() => onBrowseMode(mode)}
            >
              <MenuIcon name={icon} className="library-rail__icon" />
              <span className="library-rail__label studio-rail__word">
                {t(label)}
              </span>
              {count !== undefined && (
                <small className="library-rail__count studio-rail__word">
                  {formatCount(count, locale)}
                </small>
              )}
            </button>
          );
          return (
            <div key={mode} className="library-rail__shelf">
              {mode === 'folder' ? (
                // The way back to what is playing sits where the other
                // shelves say their count, which Folders has none of, so it
                // takes no room and moves nothing as a song loads (Ivan,
                // 2026-12-15: "if folders was opened it needs to show it and
                // what is currently playing").
                <div className="library-rail__row">
                  {shelfButton}
                  {onGoToPlaying && (
                    <button
                      type="button"
                      className="library-rail__locate studio-rail__word"
                      aria-label={t('library.tree.goToPlaying')}
                      title={t('library.tree.goToPlaying')}
                      onClick={onGoToPlaying}
                    >
                      <MenuIcon name="locate" />
                    </button>
                  )}
                </div>
              ) : (
                shelfButton
              )}
              {/* The tree, under its shelf and only while that shelf is the
                  one open: on Albums it would be a second list of places
                  competing with the one being read. */}
              {mode === 'folder' && isActive && roots.length > 0 && (
                <LibraryFolderTree
                  roots={roots}
                  openFolderPath={openFolderPath}
                  revealCount={folderRevealCount}
                  onOpenFolder={onOpenFolder}
                />
              )}
            </div>
          );
        })}
        {/* The heading is the way to every playlist at once — the shelf of
            them, where a new one is made — so it is a press of its own, lit
            while that shelf is open with none chosen. */}
        <button
          type="button"
          className={`library-rail__heading library-rail__heading--link${
            isPlaylistShelf && openPlaylistId === undefined ? ' is-active' : ''
          }`}
          aria-current={
            isPlaylistShelf && openPlaylistId === undefined ? 'page' : undefined
          }
          title={t('library.rail.allPlaylists')}
          onClick={() => onBrowseMode('playlist')}
        >
          <MenuIcon name="viewGrid" className="library-rail__heading-icon" />
          <span className="studio-rail__word">
            {t('library.browse.playlist')}
          </span>
        </button>
        {sortPlaylists(playlists).map((playlist) => {
          const isActive = isPlaylistShelf && openPlaylistId === playlist.id;
          const isFavourites = playlist.id === FAVORITES_PLAYLIST_ID;
          const name = isFavourites
            ? t('library.playlist.favorites')
            : playlist.name;
          return (
            <button
              key={playlist.id}
              type="button"
              className={`library-rail__item${isActive ? ' is-active' : ''}${
                playlistMenu.openId === playlist.id ? ' is-open' : ''
              }`}
              aria-current={isActive ? 'page' : undefined}
              title={name}
              onClick={() => onShowPlaylist(playlist.id)}
              onContextMenu={(event) => {
                event.preventDefault();
                playlistMenu.open(event.currentTarget, playlist.id);
              }}
            >
              <MenuIcon
                name={isFavourites ? 'star' : 'playlist'}
                className="library-rail__icon"
              />
              <span className="library-rail__label studio-rail__word">
                {name}
              </span>
              <small className="library-rail__count studio-rail__word">
                {formatCount(playlist.trackIds.length, locale)}
              </small>
            </button>
          );
        })}
      </div>
      {playlistMenu.menu}
      <LibraryRootsMenu
        roots={roots}
        onAddFolder={onAddFolder}
        onRemoveRoot={onRemoveRoot}
      />
    </nav>
  );
};

export default LibraryShelfRail;
