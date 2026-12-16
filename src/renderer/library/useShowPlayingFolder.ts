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
 * GO TO WHAT IS PLAYING, ON FOLDERS (Ivan, 2026-12-15: "if folders was opened
 * it needs to show it and what is currently playing").
 *
 * The folder of the song becomes the one stood in, drawn as its panel; the
 * tree opens the way down to it and brings it into view, and the song is
 * the row marked in it. Only when asked - the rail's sight on the Folders
 * row, or the bar at the foot of the window while Folders is the shelf - so
 * the reader is never pulled there by the song changing. The move is one of
 * the reader's places like any other: Back returns to where they stood.
 */

import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useState,
} from 'react';
import type { TLibraryBrowseMode } from '../../common/library/types';

type TSet<T> = Dispatch<SetStateAction<T>>;

interface IShowPlayingFolderDeps {
  browseMode: TLibraryBrowseMode;
  setBrowseMode: TSet<TLibraryBrowseMode>;
  drillInDrivenMode: RefObject<TLibraryBrowseMode | undefined>;
  setOpenFolderPath: TSet<string | undefined>;
  setOpenAlbumId: TSet<string | undefined>;
  setOpenArtistId: TSet<string | undefined>;
  setOpenGenreId: TSet<string | undefined>;
  setOpenPlaylistId: TSet<string | undefined>;
  setIsFolderOpened: TSet<boolean>;
  revealRow: (trackId: string) => void;
}

const useShowPlayingFolder = ({
  browseMode,
  setBrowseMode,
  drillInDrivenMode,
  setOpenFolderPath,
  setOpenAlbumId,
  setOpenArtistId,
  setOpenGenreId,
  setOpenPlaylistId,
  setIsFolderOpened,
  revealRow,
}: IShowPlayingFolderDeps) => {
  /** Asks the tree has had to bring its lit folder into view. */
  const [folderRevealCount, setFolderRevealCount] = useState(0);

  const showPlayingFolder = useCallback(
    (folderPath: string, trackId: string) => {
      if (browseMode !== 'folder') {
        // Settled here in the same pass, so the shelf change does not close
        // what this opens.
        drillInDrivenMode.current = 'folder';
        setBrowseMode('folder');
      }
      setOpenAlbumId(undefined);
      setOpenArtistId(undefined);
      setOpenGenreId(undefined);
      setOpenPlaylistId(undefined);
      setOpenFolderPath(folderPath);
      // Drawn as its panel under a search as well, as a folder opened from a
      // result is (`isResultFolderOpen`): the song is what was asked for.
      setIsFolderOpened(true);
      setFolderRevealCount((count) => count + 1);
      revealRow(trackId);
    },
    [
      browseMode,
      drillInDrivenMode,
      revealRow,
      setBrowseMode,
      setIsFolderOpened,
      setOpenAlbumId,
      setOpenArtistId,
      setOpenFolderPath,
      setOpenGenreId,
      setOpenPlaylistId,
    ],
  );

  return { folderRevealCount, showPlayingFolder };
};

export default useShowPlayingFolder;
