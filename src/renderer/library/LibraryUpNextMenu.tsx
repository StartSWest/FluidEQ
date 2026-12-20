/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef } from 'react';
import type { ILibraryTrack } from '../../common/library/types';
import useContextMenuDismiss from '../widgets/useContextMenuDismiss';
import LibraryTrackMenu from './LibraryTrackMenu';
import { useListTagEditing, useListTagFixing } from './tags/useListTagEditing';
import type { ILibraryList } from './useLibraryList';

/** The Up next row a right click landed on, and what the menu hangs off. */
export interface IUpNextMenuTarget {
  anchor: HTMLElement;
  track: ILibraryTrack;
  position: number;
}

/**
 * A song of Up next, right-clicked: the Library's own song menu, the one its
 * rows and its ⋯ open (Ivan, 2026-12-06: "in the lib we have the right click
 * already so show same options ... in up next list too in full app"). Play
 * stands first, and plays the song from its place in the queue as the row's
 * own press does; adding to Up next is left out, the song being in it.
 */
const LibraryUpNextMenu = ({
  target,
  onPlay,
  onClose,
}: {
  target: IUpNextMenuTarget | undefined;
  onPlay: (position: number) => void;
  onClose: () => void;
}) => {
  // Up next is no list of the Library's: the tag editor walks the one song.
  const noList = useRef<ILibraryList | undefined>(undefined);
  const editTags = useListTagEditing(noList);
  const fixTags = useListTagFixing();
  useContextMenuDismiss(target !== undefined, onClose);
  if (!target) {
    return null;
  }
  const { track } = target;
  const isVideo = track.kind === 'video';
  return (
    <LibraryTrackMenu
      anchor={target.anchor}
      isOpen
      trackIds={[track.id]}
      track={track}
      onPlay={() => onPlay(target.position)}
      onReveal={(trackId) => {
        window.electron.ipcRenderer
          .revealLibraryTrack(trackId)
          .catch(() => undefined);
        onClose();
      }}
      // Songs only: a video has no tags this editor writes.
      onEditTags={isVideo ? undefined : editTags}
      onFixTags={isVideo ? undefined : fixTags}
      onClose={onClose}
    />
  );
};

export default LibraryUpNextMenu;
