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
 * THE FOLDERS TREE COMES BACK WHOLE (Ivan, 2026-12-15: "if folders was opened
 * it needs to show it").
 *
 * The tree is taken down with its shelf and with the tab, and each open
 * branch asks the store for its folders again as it mounts. Asked one level
 * after another, a tree three levels deep grew back in three waves, every
 * one pushing the playlists under it down the rail. So the last folders each
 * branch was told are kept here, drawn on the first frame and replaced the
 * moment the store answers again: what is on screen is never older than one
 * answer.
 *
 * Only what the tree has drawn, and never the library: a folder's name,
 * counts and whether it holds folders, for the branches somebody opened.
 * Bounded by folders held, not branches, since one branch can hold 500.
 */

import type { ILibraryFolderItem } from '../../common/library/query';

export interface ITreeBranch {
  folders: readonly ILibraryFolderItem[];
  /** How many folders the store holds under it, drawn or not. */
  total: number;
}

/**
 * Folders kept across every branch. 500 open folders (`KEPT_OPEN_FOLDERS`)
 * of about 20 each, a few MB at most; past it the branch drawn longest ago
 * goes, and only costs that branch one answer's wait.
 */
const MAX_HELD_FOLDERS = 20_000;

/** In the order last drawn: a Map keeps insertion order, the oldest first. */
const held = new Map<string, ITreeBranch>();
let heldFolders = 0;

/** The roots, kept under a key no folder path can be. */
export const ROOTS_BRANCH = '';

export const recallBranch = (parent: string): ITreeBranch | undefined =>
  held.get(parent);

export const rememberBranch = (parent: string, branch: ITreeBranch): void => {
  const before = held.get(parent);
  if (before !== undefined) {
    heldFolders -= before.folders.length;
    held.delete(parent);
  }
  held.set(parent, branch);
  heldFolders += branch.folders.length;
  // Oldest first, and never the one just drawn (it is last), however large.
  Array.from(held.entries()).some(([key, branch]) => {
    if (heldFolders <= MAX_HELD_FOLDERS || key === parent) {
      return true;
    }
    heldFolders -= branch.folders.length;
    held.delete(key);
    return false;
  });
};

/**
 * Everything let go. Only a test replaces the library under a window that
 * stays up; the app's own changes reach every branch as its next answer.
 */
export const forgetTreeBranches = (): void => {
  held.clear();
  heldFolders = 0;
};
