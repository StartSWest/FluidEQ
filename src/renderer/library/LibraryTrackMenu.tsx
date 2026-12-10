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

import { useEffect, useState } from 'react';
import { ILibraryTrack } from '../../common/library/types';
import { FAVORITES_PLAYLIST_ID } from '../../common/library/playlists';
import AnchoredMenu from '../widgets/AnchoredMenu';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { usePlaylists } from './PlaylistContext';
import LibraryPlaylistPicker from './LibraryPlaylistPicker';
import LibrarySoundMenu from './LibrarySoundMenu';
import LibrarySmartRow from './LibrarySmartRow';
import LibraryTuneRow from './LibraryTuneRow';
import { canSendTrackToKaraoke, trackAsKaraokeFile } from './libraryToKaraoke';
import { sendFilesToKaraoke } from './karaokeHandoff';
import { countText } from './libraryFormat';

interface ILibraryTrackMenuProps {
  anchor: HTMLElement | null;
  isOpen: boolean;
  /**
   * Everything the menu acts on, by id, in the order the caller's list has
   * them.
   *
   * One song from a row, several from a lit selection, a whole record from a
   * drill-in header. The count is the only difference, so it is the only
   * thing this takes: a set-of-one is not a special case, it is the ordinary
   * one. Empty draws nothing.
   */
  trackIds: readonly string[];
  /**
   * The song itself, when the menu is about exactly one and the caller has
   * it — what sending to Karaoke needs to know about the file. A set never
   * has one: that item is for a single song.
   */
  track?: ILibraryTrack;
  /** The playlist being read, when one is open. Adds the one item that only
   * makes sense there, and never appears anywhere else. */
  openPlaylistId?: string;
  /** Play what the menu is about from its first song, or from one drawn at
   * random with the player's shuffle on: a folder's menu in the Folders
   * tree, which has no header of its own with those buttons. */
  onPlay?: () => void;
  /** What the count is of, named before it: a folder's "Avril Lavigne (the
   * best damn thing) · 13 songs". */
  heading?: string;
  /**
   * How many songs the subject holds when `trackIds` stops short of it: a
   * folder past what one menu acts on. The heading and the edit item say
   * this, and filing — Up Next, Favourites, a playlist — is not offered,
   * because it would file the first of them and say it filed the folder.
   */
  songCount?: number;
  onShuffle?: () => void;
  /** Put this song after what is playing. Optional the way the view's other
   * outward callbacks are: a caller with no player attached has no queue to
   * append to, and the item is then not drawn at all. */
  onQueueTracks?: (trackIds: readonly string[]) => void;
  /** Show this file in Explorer. Absent where the place it is opened from
   * already has its own Show in Explorer (the record's header). */
  onReveal?: (trackId: string) => void;
  /**
   * A whole record that lives in one folder (`recordFolder` in the detail
   * header): Show in Explorer opens that folder. Absent where the songs are
   * spread over several folders, which have no one place to show.
   */
  onRevealFolder?: () => void;
  /**
   * Edit the tags of what the menu is about: one song in the side panel,
   * several (or a whole record) on the editor page. Absent where nothing can
   * be edited — a video, a menu with no Library above it.
   */
  onEditTags?: (trackIds: readonly string[]) => void;
  /** The item's words where "Edit tags…" is not the whole story: the record
   * header's "Edit album tags…". */
  editTagsLabel?: string;
  /** A record's "Change cover…": its editor page, where the cover leads. */
  onChangeCover?: () => void;
  /** "Fix tags automatically…": the proposed changes, to tick and edit. */
  onFixTags?: (trackIds: readonly string[]) => void;
  /** The record header's "Fix this album…". */
  fixTagsLabel?: string;
  /**
   * The album the menu is about, when it is a whole album's (the record
   * header): its Sound page sets the album's sound rather than each song's.
   */
  album?: { key: string; title: string; artist: string };
  onClose: () => void;
}

/** Which face the menu is showing. Pages rather than a submenu: `AnchoredMenu`
 * is portalled to the body and has no notion of a nested one, and a hover
 * submenu hanging off a portalled menu is a positioning problem with no good
 * answer at the edge of the window. A page swap has no edge cases and is one
 * press either way. */
type TMenuPage = 'actions' | 'playlists' | 'sound';

/**
 * What a song row offers besides being played.
 *
 * Its own component because `LibraryListView` is already past a thousand
 * lines and this is the part that grows: the menu went from one item to five
 * and two of them have pages behind them.
 */
const LibraryTrackMenu = ({
  anchor,
  isOpen,
  trackIds,
  track,
  openPlaylistId,
  onPlay,
  heading,
  songCount,
  onShuffle,
  onQueueTracks,
  onReveal,
  onRevealFolder,
  onEditTags,
  editTagsLabel,
  onChangeCover,
  onFixTags,
  fixTagsLabel,
  album,
  onClose,
}: ILibraryTrackMenuProps) => {
  const { t } = useTranslation();
  const { isFavorite, addTracks, removeTracks } = usePlaylists();
  const [page, setPage] = useState<TMenuPage>('actions');
  // The karaoke handoff reads the whole file through main. Small for a song
  // and not instant for a long lossless one, and a menu item that sits there
  // looking unpressed for two seconds is the failure this state exists to
  // prevent.
  const [isSending, setIsSending] = useState(false);
  const [didSendFail, setDidSendFail] = useState(false);

  // Every open starts at the front page with no stale error from the last
  // row. Keyed on what is being acted on as well as on `isOpen`, because
  // right-clicking a second row while the first row's menu is up moves the
  // menu rather than closing it.
  const subject = trackIds.join('|');
  useEffect(() => {
    setPage('actions');
    setDidSendFail(false);
  }, [isOpen, subject]);

  const [single] = trackIds;
  if (single === undefined) {
    return null;
  }

  const isOne = trackIds.length === 1;
  const count = Math.max(songCount ?? 0, trackIds.length);
  const isPart = count > trackIds.length;
  // ALL of them, so the label says what the press will do. A record where
  // four of twelve are starred is not "in Favourites", and offering to remove
  // it would take away the eight that are not there while leaving the four
  // that are — the opposite of both readings.
  const areAllFavorited = trackIds.every((id) => isFavorite(id));
  // One song at a time. The handoff reads whole files through main, and
  // "send" on a fifty-track record would be fifty of those at once — a
  // different feature, and not one anybody asked for by pressing this.
  const sendable = isOne && track?.id === single ? track : undefined;
  const canSendToKaraoke =
    sendable !== undefined && canSendTrackToKaraoke(sendable);

  const sendToKaraoke = () => {
    if (sendable === undefined) {
      return;
    }
    setIsSending(true);
    setDidSendFail(false);
    trackAsKaraokeFile(sendable)
      .then((file) => {
        setIsSending(false);
        if (!file) {
          // Main declined it — unreadable, or past the size cap it applies to
          // playback too. Said here rather than swallowed: the alternative is
          // a press that closes the menu and changes nothing.
          setDidSendFail(true);
          return undefined;
        }
        sendFilesToKaraoke([file]);
        onClose();
        return undefined;
      })
      .catch(() => {
        setIsSending(false);
        setDidSendFail(true);
      });
  };

  const actionsPage = (
    <>
      {/* How many this menu is about, when it is about more than one. Without
          it a menu opened over a lit selection is indistinguishable from one
          opened over the row under the pointer, and the two do very different
          things to a library. */}
      {!isOne && (
        <p className="library-list__menu-subject">
          {heading
            ? `${heading} · ${countText(t, 'library.trackCount', count)}`
            : countText(t, 'library.trackCount', count)}
        </p>
      )}
      {/* FIRST, and above the two that file the song away.
          The row's own click plays this song now; this is the other answer to
          the same question — play it after what is already going. It was the
          one way into the queue that the row did not have: the drill-in
          header queues a whole album, folder or playlist and Cover Flow
          queues a cover, so a single song was the case with no control at
          all. */}
      {onPlay && (
        <button
          type="button"
          onClick={() => {
            onPlay();
            onClose();
          }}
        >
          <MenuIcon name="play" className="library-list__menu-icon" />
          <span>{t('library.play')}</span>
        </button>
      )}
      {onShuffle && (
        <button
          type="button"
          onClick={() => {
            onShuffle();
            onClose();
          }}
        >
          <MenuIcon name="shuffle" className="library-list__menu-icon" />
          <span>{t('library.shuffle')}</span>
        </button>
      )}
      {onQueueTracks && !isPart && (
        <button
          type="button"
          onClick={() => {
            onQueueTracks(trackIds);
            onClose();
          }}
        >
          <MenuIcon name="queueAdd" className="library-list__menu-icon" />
          <span>{t('library.queueAdd')}</span>
        </button>
      )}
      {/* THREE GROUPS, and the rules are what say so: what to play, where to
          keep it, where to send it. Presentational, so `role="none"` keeps
          them out of what a screen reader walks — the grouping is a reading
          aid for the eye, and a menu that announces two extra separators is
          slower to hear, not clearer. */}
      {/* Part of a folder files nothing, so the next group's own rule is
          the only one wanted between playing and editing. */}
      {!isPart && (onQueueTracks || onPlay || onShuffle) && (
        <div className="library-list__menu-rule" role="none" />
      )}
      {!isPart && (
        <>
          <button
            type="button"
            onClick={() => {
              // `addTracks` skips what is already there, so a part-starred record
              // adds its remainder rather than double-filing anything.
              if (areAllFavorited) {
                removeTracks(FAVORITES_PLAYLIST_ID, trackIds);
              } else {
                addTracks(FAVORITES_PLAYLIST_ID, trackIds);
              }
              onClose();
            }}
          >
            <MenuIcon
              name="star"
              className={`library-list__menu-icon${
                areAllFavorited ? ' library-list__menu-icon--on' : ''
              }`}
            />
            <span>
              {t(
                areAllFavorited
                  ? 'library.playlist.removeFromFavorites'
                  : 'library.playlist.addToFavorites',
              )}
            </span>
          </button>
          <button
            type="button"
            aria-haspopup="menu"
            onClick={() => setPage('playlists')}
          >
            <MenuIcon name="playlistAdd" className="library-list__menu-icon" />
            <span>{t('library.playlist.addTo')}</span>
            <span className="library-list__menu-more" aria-hidden="true">
              ›
            </span>
          </button>
          {/* Only inside a playlist. On the album shelf there is no "this
          playlist" for it to mean, and an item whose subject has to be
          guessed at is worse than one that is not there. */}
          {openPlaylistId !== undefined && (
            <button
              type="button"
              onClick={() => {
                removeTracks(openPlaylistId, trackIds);
                onClose();
              }}
            >
              <MenuIcon name="clear" className="library-list__menu-icon" />
              <span>{t('library.playlist.removeFrom')}</span>
            </button>
          )}
        </>
      )}
      {/* What it plays with (Auto EQ): a sound of its own for a song or a
          selection, or the album's sound for a whole album — the same
          choices for each (`LibrarySoundMenu`). Not for part of a folder,
          which would give a sound to its first songs and say the folder. */}
      {!isPart && (
        <>
          <div className="library-list__menu-rule" role="none" />
          <button
            type="button"
            aria-haspopup="menu"
            onClick={() => setPage('sound')}
          >
            <MenuIcon name="eqBars" className="library-list__menu-icon" />
            <span>
              {t(album ? 'library.sound.albumTitle' : 'library.sound.title')}
            </span>
            <span className="library-list__menu-more" aria-hidden="true">
              ›
            </span>
          </button>
          {(album || isOne) && (
            <>
              <LibrarySmartRow
                record={album ?? trackIds[0]}
                onClose={onClose}
              />
              <LibraryTuneRow record={album ?? trackIds[0]} onClose={onClose} />
            </>
          )}
        </>
      )}
      {/* The song's own words: its tags, edited in the side panel for one,
          on the editor page for a set. Ctrl+I opens the same from a row. */}
      {onEditTags && (
        <>
          <div className="library-list__menu-rule" role="none" />
          <button
            type="button"
            onClick={() => {
              onEditTags(trackIds);
              onClose();
            }}
          >
            <MenuIcon name="pencil" className="library-list__menu-icon" />
            <span>
              {editTagsLabel ??
                (isOne
                  ? t('library.tags.menu.edit')
                  : t('library.tags.menu.editMany', { count }))}
            </span>
            <span className="library-list__menu-key" aria-hidden="true">
              {t('library.tags.menu.shortcut')}
            </span>
          </button>
          {onFixTags && (
            <button
              type="button"
              onClick={() => {
                onFixTags(trackIds);
                onClose();
              }}
            >
              <MenuIcon name="checkAll" className="library-list__menu-icon" />
              <span>{fixTagsLabel ?? t('library.tags.menu.fix')}</span>
              <span className="library-list__menu-key" aria-hidden="true">
                {t('library.tags.menu.fixShortcut')}
              </span>
            </button>
          )}
          {onChangeCover && (
            <button
              type="button"
              onClick={() => {
                onChangeCover();
                onClose();
              }}
            >
              <MenuIcon name="image" className="library-list__menu-icon" />
              <span>{t('library.tags.menu.cover')}</span>
            </button>
          )}
        </>
      )}
      {/* Filing done; what follows leaves the library — and neither of them
          means anything for a set, so for a set there is nothing below the
          rule and the rule itself would be a line under the last item. */}
      {isOne && <div className="library-list__menu-rule" role="none" />}
      {/* Absent for video and for containers the Karaoke tab has no decoder
          for, rather than disabled: those are not songs it declined, they are
          songs it was never going to be offered. */}
      {canSendToKaraoke && (
        <button
          type="button"
          className={isSending ? 'is-busy' : undefined}
          disabled={isSending}
          onClick={sendToKaraoke}
          aria-busy={isSending}
        >
          {/* The glyph pulses rather than being swapped for a spinner: this
              app's `Spinner` is five balls across, which is furniture beside
              a 14px menu icon. The label carries the news; the pulse says it
              is still happening. */}
          <MenuIcon name="microphone" className="library-list__menu-icon" />
          <span>
            {t(isSending ? 'library.karaoke.sending' : 'library.karaoke.send')}
          </span>
        </button>
      )}
      {didSendFail && (
        <p className="library-list__menu-error" role="alert">
          {t('library.karaoke.failed')}
        </p>
      )}
      {/* One file has a place on disk. A selection spanning four folders does
          not, and picking one of them to open would be answering a question
          nobody asked. */}
      {isOne && onReveal && (
        <button type="button" onClick={() => onReveal(single)}>
          <MenuIcon name="external" className="library-list__menu-icon" />
          <span>{t('library.reveal')}</span>
        </button>
      )}
      {/* A record of many songs in one folder: that folder, the way a song
          shows its file (Ivan, 2026-11-14: "for album add also show in
          explorer same as we have for each song"). */}
      {!isOne && onRevealFolder && (
        <>
          <div className="library-list__menu-rule" role="none" />
          <button type="button" onClick={onRevealFolder}>
            <MenuIcon name="external" className="library-list__menu-icon" />
            <span>{t('library.reveal')}</span>
          </button>
        </>
      )}
    </>
  );

  return (
    <AnchoredMenu
      anchor={anchor}
      isOpen={isOpen}
      className="library-list__menu"
      ariaLabel={t('library.trackActions')}
    >
      {page === 'actions' && actionsPage}
      {page === 'playlists' && (
        <LibraryPlaylistPicker
          trackIds={trackIds}
          onBack={() => setPage('actions')}
          onClose={onClose}
        />
      )}
      {page === 'sound' && (
        <LibrarySoundMenu
          subject={
            album
              ? { kind: 'album', album, trackIds }
              : { kind: 'songs', trackIds }
          }
          onBack={() => setPage('actions')}
          onClose={onClose}
        />
      )}
    </AnchoredMenu>
  );
};

export default LibraryTrackMenu;
