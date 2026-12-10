/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import log from 'electron-log/renderer';
import { type ISongIdentity, libraryTrackIdentity } from 'common/songIdentity';
import type { TSavedSound, ISongSound } from 'common/songSound';
import type { ISongSoundParts } from 'common/songSoundEvents';
import type { IEqLink } from 'common/savedEq';
import { searchMatcher } from 'common/searchText';
import { pickCovers } from 'common/songSoundChoices';
import MenuIcon from '../icons/MenuIcon';
import TextInput from '../widgets/TextInput';
import { useTranslation } from '../utils/I18nContext';
import { useSongSoundIndex } from '../audio/songSoundIndex';
import {
  setSongSoundParts,
  songSoundPicked,
  useLiveSongSound,
  useSongSoundParts,
} from '../audio/songSoundSession';
import { SAVED_GROUP } from '../dsp/presetPickEntries';
import useDspChainEntries from '../dsp/useDspChainEntries';
import { pickLibrarySongSounds, setAlbumSound } from '../utils/songSoundApi';
import { countText } from './libraryFormat';
import { eqNameOf, savedSoundName } from './librarySoundTag';
import AutoEqMiniCurve from '../eq/autoEq/AutoEqMiniCurve';
import LibrarySoundPartOff from './LibrarySoundPartOff';
import {
  recordPresetGaps,
  type IRecordOf,
  type IRecordPreset,
} from '../../common/recordPresets';
import { keepRackFor } from '../audio/songSoundOwnRack';
import {
  recordPresetOf,
  removeRecordPreset,
  useRecordPresetsVersion,
} from '../dsp/recordPresets';
import LibrarySmartRow from './LibrarySmartRow';
import LibraryTuneRow from './LibraryTuneRow';

/** Which playing songs a kept pick reaches (`pickCovers`). */
type TPickReach = (playing: ISongIdentity) => boolean;

/** A pick kept for a part that is off, while the menu says so. */
interface IPartOff {
  part: keyof ISongSoundParts;
  /** Settles once main has kept it. */
  kept: Promise<TPickReach>;
  line: string;
}

/** What the menu gives a sound to: Library songs, or a whole album. */
export type TLibrarySoundSubject =
  | { kind: 'songs'; trackIds: readonly string[] }
  | {
      kind: 'album';
      album: { key: string; title: string; artist: string };
      trackIds: readonly string[];
    };

const report = (error: unknown) =>
  log.error('A sound could not be kept for the Library', error);

/**
 * Library songs as songs: their identities, read from the Library itself, so
 * what is kept for each carries its own name and alias, as a save while it
 * plays does.
 */
const identitiesOf = async (trackIds: readonly string[]) => {
  const tracks = await window.electron.ipcRenderer.queryLibrary({
    type: 'tracks',
    ids: [...trackIds],
  });
  return tracks.flatMap((track) => {
    const identity = libraryTrackIdentity(track);
    return identity ? [identity] : [];
  });
};

/**
 * A sound picked in the Library (Ivan, 2026-11-19: "I should be able to pick
 * the sound preset from the lib too, apart from attaching presets to albums
 * and sounds"): for one song, a selection or a whole album — the same choices
 * for each. "Choose a preset…" keeps the preset alone, played with the
 * listener's own Tone and EQ; "Use what's playing now" keeps the whole sound.
 * The listener's saved EQs stand first in that list, above the presets, with
 * one search for both (the mockup Ivan approved, 2026-11-20): a song given one
 * follows it, and plays it whole whatever the listener's EQ is that day.
 * A song picked here is the song's own, exactly as a save while it plays
 * makes, and beats its album's.
 *
 * A page of the menu it opens from (`LibraryTrackMenu`, the album's own
 * picker), as Add to playlist is: the menu has no submenus (`AnchoredMenu`).
 */
const LibrarySoundMenu = ({
  subject,
  onBack,
  onClose,
}: {
  subject: TLibrarySoundSubject;
  /** Back to the page the caller was showing, where there is one. */
  onBack?: () => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const [isChoosing, setIsChoosing] = useState(false);
  const [search, setSearch] = useState('');
  const [partOff, setPartOff] = useState<IPartOff>();
  const parts = useSongSoundParts();
  const soundIndex = useSongSoundIndex();
  const { songs, albums, eqs } = soundIndex;
  const live = useLiveSongSound();
  const { entries, groupLabel } = useDspChainEntries('music');
  const nameOf = (sound: { presetId: string; eqId?: string }) =>
    savedSoundName(
      { presetId: sound.presetId, eqName: eqNameOf(soundIndex, sound.eqId) },
      t,
    );

  const { trackIds } = subject;
  // The record's own preset, tuned for it and kept with it: first in its
  // own list and in no other (`recordPresets.ts`; Ivan, 2026-12-10: "it
  // needs to show in the list as first the preset saved on disc next to the
  // song").
  useRecordPresetsVersion();
  let own: IRecordPreset | undefined;
  if (subject.kind === 'album') {
    own = recordPresetOf('album', subject.album.key);
  } else if (trackIds.length === 1) {
    own = recordPresetOf('song', trackIds[0]);
  }
  const ownGaps = own && recordPresetGaps(own);
  const isOne = subject.kind === 'songs' && trackIds.length === 1;
  const ownCount = trackIds.filter((id) => songs.has(id)).length;
  const album =
    subject.kind === 'album' ? albums.get(subject.album.key) : undefined;
  const single = isOne ? songs.get(trackIds[0]) : undefined;

  /** The album's sound set, or taken away (`null`), once main has kept it:
   * which playing songs the pick reaches. */
  const setAlbumOf = async (
    sound: TSavedSound | IEqLink | null,
  ): Promise<TPickReach> => {
    if (subject.kind !== 'album') {
      return () => false;
    }
    const { key, title, artist } = subject.album;
    await setAlbumSound(key, title, artist, sound);
    return (playing) => pickCovers(playing, { albumKey: key });
  };
  const setSongsOf = async (
    sound: TSavedSound | IEqLink | null,
  ): Promise<TPickReach> => {
    const identities = await identitiesOf(trackIds);
    await pickLibrarySongSounds(identities, sound);
    const keys = identities.map((identity) => identity.key);
    return (playing) => pickCovers(playing, { keys });
  };

  // Kept, and then, where the pick reaches the song that plays, played at
  // once over whatever it plays now (`songSoundPicked`). A sound kept for a
  // part that is switched off cannot play, so the menu stays to say so and
  // offer the switch instead of closing on a pick that seemed to do nothing.
  const keep = (sound: TSavedSound | IEqLink | null) => {
    const part: keyof ISongSoundParts =
      subject.kind === 'album' && sound !== null ? 'albums' : 'songs';
    const kept = part === 'albums' ? setAlbumOf(sound) : setSongsOf(sound);
    kept.then(songSoundPicked).catch(report);
    if (sound === null || parts[part]) {
      onClose();
      return;
    }
    setPartOff({ part, kept, line: keptLine(sound) });
  };
  const keptLine = (sound: TSavedSound | IEqLink): string => {
    const preset =
      'eqId' in sound
        ? (eqNameOf(soundIndex, sound.eqId) ?? t('songSound.noPresetName'))
        : nameOf(sound);
    if (subject.kind === 'album') {
      return t('library.sound.keptAlbum', { preset });
    }
    return isOne
      ? t('library.sound.keptSong', { preset })
      : t('library.sound.keptSongs', {
          preset,
          count: countText(t, 'library.trackCount', trackIds.length),
        });
  };

  // What is playing, kept whole: over a rack changed by hand, which names
  // no preset, the rack is kept as the record's own first, or the sound
  // would carry its Tone and bands and no filters (`songSoundOwnRack.ts`).
  // One song or an album; a selection of several has no one record.
  const keepHeard = async (heard: ISongSound) => {
    let record: IRecordOf | undefined;
    if (subject.kind === 'album') {
      const { key, title, artist } = subject.album;
      record = {
        kind: 'album',
        key,
        name: artist ? `${title} — ${artist}` : title,
        ...(trackIds[0] ? { trackId: trackIds[0] } : {}),
      };
    } else if (isOne) {
      const [identity] = await identitiesOf(trackIds);
      record = identity && {
        kind: 'song',
        key: trackIds[0],
        name: identity.artist
          ? `${identity.title} — ${identity.artist}`
          : identity.title,
      };
    }
    keep(record ? (await keepRackFor(record, heard)).sound : heard);
  };

  if (partOff) {
    return (
      <LibrarySoundPartOff
        part={partOff.part}
        kept={partOff.line}
        onTurnOn={() => {
          onClose();
          setSongSoundParts({ ...parts, [partOff.part]: true });
          // Played as a pick once main has it, before this press or after:
          // the switch's own look-up is not one, and would keep a change made
          // over the playing song.
          partOff.kept.then(songSoundPicked).catch(report);
        }}
        onClose={onClose}
      />
    );
  }

  if (isChoosing) {
    // The app's one smart search (`common/searchText.ts`): punctuation and
    // spaces folded, so "jpop" finds J-pop (Ivan, 2026-12-08).
    const isFound = searchMatcher(search);
    // The listener's own presets first, under None (Ivan, 2026-12-10:
    // "show yours list first"): a preset tuned for this album is the one
    // looked for here, and it stood under every favourite and classic.
    const found = entries.filter((entry) => isFound(entry.name));
    const rank = (group: string) => ['', SAVED_GROUP].indexOf(group) + 1 || 3;
    const shown = [1, 2, 3].flatMap((place) =>
      found.filter((entry) => rank(entry.group) === place),
    );
    const shownEqs = [...eqs]
      .filter((eq) => isFound(eq.name))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    let lastGroup: string | undefined;
    return (
      <>
        <button
          type="button"
          className="library-list__menu-back"
          onClick={() => setIsChoosing(false)}
        >
          <MenuIcon name="back" className="library-list__menu-icon" />
          <span>{t('library.sound.choose')}</span>
        </button>
        <div className="library-list__menu-field">
          <TextInput
            value={search}
            ariaLabel={t('library.sound.search')}
            placeholder={t('library.sound.search')}
            isDisabled={false}
            errorMessage=""
            handleChange={setSearch}
            handleSubmit={setSearch}
            handleEscape={() => setSearch('')}
          />
        </div>
        <div className="library-sound-menu__list">
          {own && isFound(own.name) && (
            <div role="none">
              <p className="library-list__menu-subject">
                {t(
                  subject.kind === 'album'
                    ? 'library.sound.ownAlbum'
                    : 'library.sound.ownSong',
                )}
              </p>
              <button type="button" onClick={() => keep({ presetId: own.id })}>
                <MenuIcon name="sparkle" className="library-list__menu-icon" />
                <span>{own.name}</span>
              </button>
              {ownGaps && ownGaps.gone.length > 0 && (
                <p className="library-sound-menu__current" role="note">
                  {t('library.sound.ownGone', {
                    count: String(ownGaps.gone.length),
                  })}
                </p>
              )}
              {ownGaps && ownGaps.added.length > 0 && (
                <p className="library-sound-menu__current" role="note">
                  {t('library.sound.ownAdded', {
                    count: String(ownGaps.added.length),
                  })}
                </p>
              )}
              {/* Gone from FluidEQ's folder and from beside the music, and
                  with it the record's sound where that sound is this one:
                  a sound naming a preset that is gone plays nothing. */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const wasPlayed =
                    (subject.kind === 'album' ? album : single)?.presetId ===
                    own.id;
                  const forgotten = wasPlayed
                    ? (subject.kind === 'album'
                        ? setAlbumOf(null)
                        : setSongsOf(null)
                      ).then(songSoundPicked)
                    : Promise.resolve();
                  forgotten
                    .then(() => removeRecordPreset(own.id))
                    .catch(report);
                }}
              >
                <MenuIcon name="trash" className="library-list__menu-icon" />
                <span>{t('library.sound.ownDelete')}</span>
              </button>
            </div>
          )}
          {shownEqs.length > 0 && (
            <p className="library-list__menu-subject">
              {t('autoEq.eqs.title')}
            </p>
          )}
          {shownEqs.map((eq) => (
            <div key={eq.id} role="none">
              <button type="button" onClick={() => keep({ eqId: eq.id })}>
                <AutoEqMiniCurve
                  filters={eq.sound.filters}
                  width={40}
                  height={16}
                  className="library-sound-menu__curve"
                />
                <span>{eq.name}</span>
              </button>
            </div>
          ))}
          {shown.map((entry) => {
            const isFirst = lastGroup === undefined;
            let heading =
              entry.group !== lastGroup ? groupLabel(entry.group) : '';
            // Under the saved EQs, the presets start under a heading of their
            // own even where their first group has none (None's), or None
            // reads as one more saved EQ.
            if (isFirst && heading === '' && shownEqs.length > 0) {
              heading = t('dsp.presets');
            }
            lastGroup = entry.group;
            return (
              <div key={`${entry.group}:${entry.id}`} role="none">
                {heading && (
                  <p className="library-list__menu-subject">{heading}</p>
                )}
                <button
                  type="button"
                  onClick={() => keep({ presetId: entry.id })}
                >
                  <span
                    className="library-sound-menu__glyph"
                    aria-hidden="true"
                  >
                    {entry.icon}
                  </span>
                  <span>{entry.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  let current: string;
  if (subject.kind === 'album') {
    current = album
      ? t('library.sound.albumIs', { preset: nameOf(album) })
      : t('library.sound.albumNone');
  } else if (single) {
    current = t('library.sound.ownIs', { preset: nameOf(single) });
  } else if (isOne) {
    current = t('library.sound.noOwn');
  } else {
    current = t('library.sound.someOwn', {
      count: ownCount,
      total: countText(t, 'library.trackCount', trackIds.length),
    });
  }

  return (
    <>
      {onBack ? (
        <button
          type="button"
          className="library-list__menu-back"
          onClick={onBack}
        >
          <MenuIcon name="back" className="library-list__menu-icon" />
          <span>
            {t(
              subject.kind === 'album'
                ? 'library.sound.albumTitle'
                : 'library.sound.title',
            )}
          </span>
        </button>
      ) : (
        <p className="library-list__menu-subject">
          {t(
            subject.kind === 'album'
              ? 'library.sound.albumTitle'
              : 'library.sound.title',
          )}
        </p>
      )}
      <p className="library-sound-menu__current">{current}</p>
      <button
        type="button"
        aria-haspopup="menu"
        onClick={() => setIsChoosing(true)}
      >
        <MenuIcon name="eqBars" className="library-list__menu-icon" />
        <span>{t('library.sound.choose')}</span>
        <span className="library-list__menu-more" aria-hidden="true">
          ›
        </span>
      </button>
      <button
        type="button"
        disabled={!live}
        onClick={() => live && keepHeard(live).catch(report)}
      >
        <MenuIcon name="waveform" className="library-list__menu-icon" />
        <span>{t('library.sound.usePlaying')}</span>
        <span className="library-list__menu-key" aria-hidden="true">
          {t('library.sound.usePlayingHint')}
        </span>
      </button>
      <div className="library-list__menu-rule" role="none" />
      <button
        type="button"
        disabled={ownCount === 0}
        onClick={() => keep(null)}
      >
        <MenuIcon name="clear" className="library-list__menu-icon" />
        <span>
          {subject.kind === 'album' || !isOne
            ? t('library.sound.forgetTheirs')
            : t('library.sound.forgetOwn')}
        </span>
        {ownCount > 0 && !isOne && (
          <span className="library-list__menu-key" aria-hidden="true">
            {countText(t, 'library.trackCount', ownCount)}
          </span>
        )}
      </button>
      {/* In an album's own menu in its header; the right-click menu has it
          on its first level (`LibraryTuneRow`). */}
      {subject.kind === 'album' && (
        <>
          <div className="library-list__menu-rule" role="none" />
          <LibrarySmartRow record={subject.album} onClose={onClose} />
          <LibraryTuneRow record={subject.album} onClose={onClose} />
        </>
      )}
      {subject.kind === 'album' && (
        <button
          type="button"
          disabled={!album}
          onClick={() => {
            onClose();
            setAlbumOf(null).then(songSoundPicked).catch(report);
          }}
        >
          <MenuIcon name="trash" className="library-list__menu-icon" />
          <span>{t('library.sound.noAlbumSound')}</span>
        </button>
      )}
    </>
  );
};

export default LibrarySoundMenu;
