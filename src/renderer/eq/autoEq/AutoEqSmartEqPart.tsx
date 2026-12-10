/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import { albumKey } from 'common/library/grouping';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import { useNowPlayingIdentity } from '../../audio/nowPlayingIdentity';
import {
  smartEqFromGraph,
  smartSubjectOfAlbum,
  smartSubjectOfPlaying,
} from '../../soundChat/smartEqOpen';
import {
  OPEN_SOUND_CHAT_EVENT,
  songPinOf,
  tuneWithPin,
} from '../../soundChat/soundChatOpen';
import { openSoundChat } from '../../soundChat/soundChatStore';
import { setSmartMode } from '../../soundChat/smartEqStore';

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/**
 * Smart EQ as a part of Auto EQ's panel (Ivan's pick of 2026-12-10, row A of
 * the "Fila de Smart EQ" mockup): where Smart correction above it corrects
 * the curve alone, this makes the whole preset - curve and filters - for the
 * record that plays, and says which record that is before anything is
 * pressed. The loud key is the song; its album and Tune with AI stand beside
 * it as the quiet ones.
 *
 * The song is the Library's or nothing: FluidEQ measures the file, and has
 * none of a song another program plays. Then the keys that measure are off
 * and the line says what would turn them on. Tune with AI needs no file.
 */
const AutoEqSmartEqPart = ({ onLeave }: { onLeave: () => void }) => {
  const { t } = useTranslation();
  const { identity, isPlaying } = useNowPlayingIdentity();
  const song = isPlaying ? smartSubjectOfPlaying(identity) : undefined;
  const songId =
    song && identity ? identity.key.slice(LIBRARY_KEY.length) : undefined;

  const album = () => {
    if (!song || songId === undefined) {
      return;
    }
    onLeave();
    // The album's own name is the Library's to give: what plays is known
    // here by its song alone. A song with no album is measured as itself.
    window.electron.ipcRenderer
      .queryLibrary({ type: 'tracks', ids: [songId] })
      .then(([track]) =>
        smartEqFromGraph(
          track?.album
            ? smartSubjectOfAlbum({
                key: albumKey(track),
                title: track.album,
                artist: track.albumArtist ?? track.artist ?? '',
              })
            : song,
        ),
      )
      .catch((error: unknown) =>
        log.error('The album could not be read for Smart EQ', error),
      );
  };

  const withAi = () => {
    onLeave();
    // The pane opens on the side last used: this key asks for the chat.
    setSmartMode('ai');
    if (song && songId !== undefined && identity) {
      tuneWithPin(
        songPinOf({
          id: songId,
          title: identity.title,
          ...(identity.artist ? { artist: identity.artist } : {}),
        }),
      );
      return;
    }
    openSoundChat();
    window.dispatchEvent(new Event(OPEN_SOUND_CHAT_EVENT));
  };

  return (
    <section className="eq-auto-part" aria-labelledby="eq-auto-smarteq-title">
      <div className="eq-auto-part__head">
        <div className="eq-auto-part__words">
          <strong id="eq-auto-smarteq-title">{t('smartPreset.title')}</strong>
          <span>{t('smartPreset.auto.hint')}</span>
        </div>
      </div>
      <div className={`eq-auto-tune${song ? '' : ' is-empty'}`}>
        <p className="eq-auto-tune__what">
          {song && identity ? (
            <>
              <strong>{identity.title}</strong>
              {identity.artist && <span>{identity.artist}</span>}
            </>
          ) : (
            <span>{t('smartPreset.empty.playingNone')}</span>
          )}
        </p>
        <div className="eq-auto-tune__keys">
          <button
            type="button"
            className="button small"
            disabled={!song}
            onClick={() => {
              if (song) {
                onLeave();
                smartEqFromGraph(song);
              }
            }}
          >
            <MenuIcon name="smart" />
            {t('smartPreset.auto.make')}
          </button>
          <button
            type="button"
            className="button small subtle"
            disabled={!song || identity?.albumKey === undefined}
            onClick={album}
          >
            {t('smartPreset.auto.album')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={withAi}
          >
            <MenuIcon name="sparkle" />
            {t('soundChat.title')}
          </button>
        </div>
      </div>
    </section>
  );
};

export default AutoEqSmartEqPart;
