/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type ReactNode, useCallback, useState } from 'react';
import PlaylistMenu, { type IPlaylistMenuTarget } from './PlaylistMenu';

/**
 * A playlist's menu from wherever it is listed — a tile, a row, the shelf
 * rail, the amp's Playlists — as `useAlbumTileMenu` is an album's: the host
 * calls `open` from its own context-menu handler, draws `menu`, and marks the
 * entry `openId` names, so the one the menu is about stays lit under it.
 */
const usePlaylistTileMenu = (): {
  open: (anchor: HTMLElement, playlistId: string) => void;
  openId: string | undefined;
  menu: ReactNode;
} => {
  const [target, setTarget] = useState<IPlaylistMenuTarget>();
  const close = useCallback(() => setTarget(undefined), []);
  const open = useCallback(
    (anchor: HTMLElement, playlistId: string) =>
      setTarget({ anchor, playlistId }),
    [],
  );
  return {
    open,
    openId: target?.playlistId,
    menu: <PlaylistMenu target={target} onClose={close} />,
  };
};

export default usePlaylistTileMenu;
