/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import type { ILibraryDeckItem } from './libraryDeck';
import { usePlaylistDeck } from './playlistDeck';
import useContextMenuDismiss from '../widgets/useContextMenuDismiss';

/** The queue row a right click landed on, and what the menu hangs off. */
export interface IQueueMenuTarget {
  anchor: HTMLElement;
  item: ILibraryDeckItem;
  /** Still to come, so it can be taken out (`QueueDeck`'s `canMove`). */
  isAhead: boolean;
}

/**
 * A song of the amp's Up next, right-clicked (Ivan, 2026-12-06: "right click
 * on sounds ... in the amp up next need to open options ... and to show in
 * explorer, don't go crazy with options, just some basic ones in the amp
 * UI"): play it, star it, show its file, take it out. The Library's own menu
 * and the full list stay in the Library, where its playlists and tag editor
 * are; the amp has neither, and this is its menu in that menu's own look.
 */
const PlayerQueueMenu = ({
  target,
  onPlay,
  onRemove,
  onClose,
}: {
  target: IQueueMenuTarget | undefined;
  onPlay: (position: number) => void;
  onRemove: (position: number) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const playlists = usePlaylistDeck();
  useContextMenuDismiss(target !== undefined, onClose);
  if (!target) {
    return null;
  }
  const { item, isAhead } = target;
  const isFavorite = playlists?.isFavorite(item.trackId) === true;
  const run = (action: () => void) => () => {
    action();
    onClose();
  };
  return (
    <AnchoredMenu
      anchor={target.anchor}
      isOpen
      className="library-list__menu"
      ariaLabel={t('library.trackActions')}
    >
      <button type="button" onClick={run(() => onPlay(item.position))}>
        <MenuIcon name="play" className="library-list__menu-icon" />
        <span>{t('library.play')}</span>
      </button>
      {playlists && (
        <>
          <div className="library-list__menu-rule" role="none" />
          <button
            type="button"
            onClick={run(() => playlists.toggleFavorite(item.trackId))}
          >
            <MenuIcon
              name="star"
              className={`library-list__menu-icon${
                isFavorite ? ' library-list__menu-icon--on' : ''
              }`}
            />
            <span>
              {t(
                isFavorite
                  ? 'library.playlist.removeFromFavorites'
                  : 'library.playlist.addToFavorites',
              )}
            </span>
          </button>
        </>
      )}
      <div className="library-list__menu-rule" role="none" />
      <button
        type="button"
        onClick={run(() => {
          window.electron.ipcRenderer
            .revealLibraryTrack(item.trackId)
            .catch(() => undefined);
        })}
      >
        <MenuIcon name="external" className="library-list__menu-icon" />
        <span>{t('library.reveal')}</span>
      </button>
      {/* What has played is a record of what happened, and the song playing
          is stopped from the transport: only what is to come comes out. */}
      {isAhead && (
        <button type="button" onClick={run(() => onRemove(item.position))}>
          <MenuIcon name="clear" className="library-list__menu-icon" />
          <span>{t('library.queue.remove')}</span>
        </button>
      )}
    </AnchoredMenu>
  );
};

export default PlayerQueueMenu;
