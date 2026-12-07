/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { MAX_PLAYLIST_NAME_LENGTH } from '../../common/library/playlists';
import MenuIcon from '../icons/MenuIcon';
import { usePlaylistDeck } from '../player/playlistDeck';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import TextInput from '../widgets/TextInput';
import useContextMenuDismiss from '../widgets/useContextMenuDismiss';

/** The playlist a right click landed on, and what the menu hangs off. */
export interface IPlaylistMenuTarget {
  anchor: HTMLElement;
  playlistId: string;
}

type TPage = 'actions' | 'rename' | 'delete';

/**
 * A playlist, right-clicked, in the amp's Playlists and wherever the Library
 * lists them (Ivan, 2026-12-06: "on playlist we need options to rename and so
 * on, both apps"): play it, put it in Up next, rename it, delete it. Rename
 * and delete were only on the open playlist's own header, so neither could be
 * reached from a list, and the amp had no way at all.
 *
 * The playlists' published deck (`playlistDeck.ts`) carries every action, so
 * the amp — outside the Library's providers — and the Library itself open the
 * same menu. Renaming and the delete question are pages of the menu, as the
 * playlist picker's "New playlist" is: no dialog over the list that says
 * which playlist this is. Favourites is neither renamed nor deleted, and
 * offers neither.
 */
const PlaylistMenu = ({
  target,
  onClose,
}: {
  target: IPlaylistMenuTarget | undefined;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const deck = usePlaylistDeck();
  const [page, setPage] = useState<TPage>('actions');
  const [draft, setDraft] = useState('');
  const fieldRef = useRef<HTMLDivElement>(null);
  // Every opening starts on the actions: the menu is not remounted between
  // two right clicks, and a half-typed name belongs to the one it was for.
  const [shownFor, setShownFor] = useState(target);
  if (shownFor !== target) {
    setShownFor(target);
    setPage('actions');
  }
  useContextMenuDismiss(target !== undefined, onClose);

  // The name field takes the keys the moment its page is up: the press was
  // "Rename", and a second press into the field is a step nobody asked for.
  useEffect(() => {
    if (page === 'rename') {
      fieldRef.current?.querySelector('input')?.select();
    }
  }, [page]);

  const playlist = deck?.playlists.find(
    (item) => item.id === target?.playlistId,
  );
  if (!target || !deck || !playlist) {
    return null;
  }
  const name = playlist.isFavorites
    ? t('library.playlist.favorites')
    : playlist.name;
  const isEmpty = playlist.count === 0;
  const run = (action: () => void) => () => {
    action();
    onClose();
  };
  const submitName = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      deck.rename(playlist.id, trimmed);
      onClose();
    }
  };

  const body = () => {
    if (page === 'rename') {
      return (
        <>
          <button
            type="button"
            className="library-list__menu-back"
            onClick={() => setPage('actions')}
          >
            <MenuIcon name="back" className="library-list__menu-icon" />
            <span>{t('library.playlist.rename')}</span>
          </button>
          <div ref={fieldRef} className="library-list__menu-field">
            <TextInput
              value={draft}
              ariaLabel={t('library.playlist.newName')}
              placeholder={t('library.playlist.newName')}
              isDisabled={false}
              errorMessage=""
              formatInput={(value) => value.slice(0, MAX_PLAYLIST_NAME_LENGTH)}
              handleChange={setDraft}
              handleSubmit={submitName}
              handleEscape={() => setPage('actions')}
            />
            <button
              type="button"
              className="button small"
              disabled={draft.trim().length === 0}
              onClick={() => submitName(draft)}
            >
              {t('library.playlist.rename')}
            </button>
          </div>
        </>
      );
    }
    if (page === 'delete') {
      return (
        <>
          <button
            type="button"
            className="library-list__menu-back"
            onClick={() => setPage('actions')}
          >
            <MenuIcon name="back" className="library-list__menu-icon" />
            <span>{t('library.playlist.delete')}</span>
          </button>
          <p className="library-list__menu-question">
            {t('library.playlist.deleteConfirm', { name })}
          </p>
          {/* The decline wears the quiet style and stands first; the
              irreversible press is the danger one. */}
          <div className="library-list__menu-field library-list__menu-field--end">
            <button
              type="button"
              className="button small subtle"
              onClick={() => setPage('actions')}
            >
              {t('library.playlist.keep')}
            </button>
            <button
              type="button"
              className="button small danger"
              onClick={run(() => deck.remove(playlist.id))}
            >
              {t('library.playlist.delete')}
            </button>
          </div>
        </>
      );
    }
    return (
      <>
        <p className="library-list__menu-subject" title={name}>
          {name}
        </p>
        <button
          type="button"
          disabled={isEmpty}
          title={isEmpty ? t('library.playlist.empty') : undefined}
          onClick={run(() => deck.play(playlist.id))}
        >
          <MenuIcon name="play" className="library-list__menu-icon" />
          <span>{t('library.play')}</span>
        </button>
        <button
          type="button"
          disabled={isEmpty}
          onClick={run(() => deck.queue(playlist.id))}
        >
          <MenuIcon name="queueAdd" className="library-list__menu-icon" />
          <span>{t('library.queueAdd')}</span>
        </button>
        {!playlist.isFavorites && (
          <>
            <div className="library-list__menu-rule" role="none" />
            <button
              type="button"
              onClick={() => {
                setDraft(playlist.name);
                setPage('rename');
              }}
            >
              <MenuIcon name="pencil" className="library-list__menu-icon" />
              <span>{t('library.playlist.rename')}</span>
            </button>
            <button type="button" onClick={() => setPage('delete')}>
              <MenuIcon name="trash" className="library-list__menu-icon" />
              <span>{t('library.playlist.delete')}</span>
            </button>
          </>
        )}
      </>
    );
  };

  return (
    <AnchoredMenu
      anchor={target.anchor}
      isOpen
      className="library-list__menu"
      ariaLabel={t('library.playlist.actions')}
    >
      {body()}
    </AnchoredMenu>
  );
};

export default PlaylistMenu;
