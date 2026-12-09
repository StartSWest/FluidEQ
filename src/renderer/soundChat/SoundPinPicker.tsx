/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  type KeyboardEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import type { ILibraryTrack } from '../../common/library/types';
import type { ISongIdentity } from '../../common/songIdentity';
import {
  mentionAtEnd,
  pinKindsFor,
  withoutMention,
  type ISoundPin,
  type TSoundPinKind,
} from '../../common/soundChat/soundPins';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { pinSoundReference } from './soundChatStore';
import { readPresets } from './soundReads';

/**
 * The picker of pinned references, over the sound chat's box: open on an
 * `@` typed at the end of the message, or from the Pin key. First what kind
 * of thing - a song of the Library, what is playing, a preset, a genre, an
 * artist, a sound - then which: a list where FluidEQ has one (the Library
 * with what is playing on top, the presets, the genres it has notes for),
 * and a name of the member's own where nothing lists it.
 */

const KINDS: Record<
  TSoundPinKind,
  { icon: MenuIconName; label: TranslationKey; hint: TranslationKey }
> = {
  library: {
    icon: 'song',
    label: 'soundChat.pin.library',
    hint: 'soundChat.pin.libraryHint',
  },
  playing: {
    icon: 'play',
    label: 'soundChat.pin.playing',
    hint: 'soundChat.pin.playingHint',
  },
  output: {
    icon: 'volume',
    label: 'soundChat.pin.output',
    hint: 'soundChat.pin.outputHint',
  },
  preset: {
    icon: 'eqBars',
    label: 'soundChat.pin.preset',
    hint: 'soundChat.pin.presetHint',
  },
  genre: {
    icon: 'genre',
    label: 'soundChat.pin.genre',
    hint: 'soundChat.pin.genreHint',
  },
  artist: {
    icon: 'artist',
    label: 'soundChat.pin.artist',
    hint: 'soundChat.pin.artistHint',
  },
  sound: {
    icon: 'sparkle',
    label: 'soundChat.pin.sound',
    hint: 'soundChat.pin.soundHint',
  },
};

export const SOUND_PIN_ICONS: Record<TSoundPinKind, MenuIconName> = {
  library: KINDS.library.icon,
  playing: KINDS.playing.icon,
  output: KINDS.output.icon,
  preset: KINDS.preset.icon,
  genre: KINDS.genre.icon,
  artist: KINDS.artist.icon,
  sound: KINDS.sound.icon,
};

/** The kinds with a list or a name to give; the other two are pinned as they are. */
type TListedKind = Exclude<TSoundPinKind, 'playing' | 'output'>;

const SEARCH: Record<TListedKind, TranslationKey> = {
  library: 'soundChat.pin.searchLibrary',
  preset: 'soundChat.pin.searchPreset',
  genre: 'soundChat.pin.searchGenre',
  artist: 'soundChat.pin.searchArtist',
  sound: 'soundChat.pin.searchSound',
};

/** A row of the picker: what it shows, and the pin it makes. */
interface IRow {
  key: string;
  icon: MenuIconName;
  title: string;
  hint?: string;
  pin: ISoundPin;
}

export interface ISoundPinPickerHandle {
  /** A key from the box while the kinds are listed; true when it was taken. */
  key(event: KeyboardEvent<HTMLTextAreaElement>): boolean;
  /** The Pin key: the kinds, with nothing typed. */
  open(): void;
}

const songName = (track: Pick<ILibraryTrack, 'title' | 'artist'>): string =>
  track.artist ? `${track.title} — ${track.artist}` : track.title;

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/**
 * The pin of what is playing. A song playing from the Library is a file:
 * pinned as that file, it is measured whole and stays the reference when the
 * next song starts (Ivan, 2026-12-09: "I reference song A ... then the lib
 * started to play next song B"). What another program plays has no file
 * here, and is pinned by its name.
 */
const pinOfPlaying = (identity: ISongIdentity): ISoundPin => {
  const name = songName(identity);
  return identity.source === 'library' && identity.key.startsWith(LIBRARY_KEY)
    ? { kind: 'library', name, id: identity.key.slice(LIBRARY_KEY.length) }
    : { kind: 'playing', name };
};

interface ISoundPinPickerProps {
  ref: Ref<ISoundPinPickerHandle>;
  draft: string;
  onDraft(text: string): void;
  /** The box gets the caret back once a pin is made or the picker shut. */
  onDone(): void;
}

export default function SoundPinPicker({
  ref,
  draft,
  onDraft,
  onDone,
}: ISoundPinPickerProps) {
  const { t } = useTranslation();
  const { identity } = useNowPlayingIdentity();
  const playing = identity ? songName(identity) : undefined;
  const playingPin = identity ? pinOfPlaying(identity) : undefined;
  /** The kind chosen, whose list is open; none while kinds are listed. */
  const [kind, setKind] = useState<TListedKind>();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  /** Opened from the Pin key, with no `@` in the box. */
  const [asked, setAsked] = useState(false);
  /** The words the box held when Escape shut the picker: shut until they change. */
  const [shutOn, setShutOn] = useState<string>();
  const [songs, setSongs] = useState<ILibraryTrack[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const word = mentionAtEnd(draft);
  const listing =
    kind === undefined && (asked || (word !== undefined && draft !== shutOn));
  const kinds = listing ? pinKindsFor(word ?? '') : [];

  // The Library's answer to what is typed, the latest asked only.
  useEffect(() => {
    const asking = query.trim();
    if (kind !== 'library' || !asking) {
      setSongs([]);
      return undefined;
    }
    let isLatest = true;
    window.electron?.ipcRenderer
      .queryLibrary?.({
        type: 'page',
        query: { shelf: 'tracks', scope: {}, search: asking, direction: 'asc' },
        offset: 0,
        limit: 8,
      })
      .then((page) => {
        if (isLatest) {
          setSongs(
            page.items.flatMap((item) =>
              item.kind === 'track' && item.track.kind === 'audio'
                ? [item.track]
                : [],
            ),
          );
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isLatest = false;
    };
  }, [kind, query]);

  useEffect(() => {
    if (kind !== undefined) {
      input.current?.focus();
    }
  }, [kind]);

  const shut = () => {
    setKind(undefined);
    setQuery('');
    setActive(0);
    setAsked(false);
  };

  const pin = (made: ISoundPin) => {
    pinSoundReference(made);
    if (kind === undefined && word !== undefined) {
      onDraft(withoutMention(draft));
    }
    shut();
    onDone();
  };

  const choose = (chosen: TSoundPinKind) => {
    if (chosen === 'playing') {
      if (playingPin) {
        pin(playingPin);
      }
      return;
    }
    if (chosen === 'output') {
      pin({ kind: 'output', name: t('soundChat.pin.output') });
      return;
    }
    if (word !== undefined) {
      onDraft(withoutMention(draft));
    }
    setAsked(false);
    setActive(0);
    setQuery('');
    setKind(chosen);
  };

  useImperativeHandle(ref, () => ({
    open: () => {
      setShutOn(undefined);
      setActive(0);
      setAsked(true);
    },
    key: (event) => {
      if (!listing || kinds.length === 0) {
        return false;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActive((at) => (at + step + kinds.length) % kinds.length);
        return true;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        choose(kinds[Math.min(active, kinds.length - 1)]);
        return true;
      }
      if (event.key === 'Escape') {
        setShutOn(draft);
        setAsked(false);
        return true;
      }
      return false;
    },
  }));

  const typed = query.trim();
  const own = (made: TListedKind): IRow[] =>
    typed
      ? [
          {
            key: 'own',
            icon: KINDS[made].icon,
            title: t('soundChat.pin.use', { name: typed }),
            pin: { kind: made, name: typed },
          },
        ]
      : [];

  let rows: IRow[] = [];
  if (kind === 'library') {
    rows = [
      // What is playing first: the one song nobody should have to search for.
      ...(playing
        ? [
            {
              key: 'playing',
              icon: KINDS.playing.icon,
              title: playing,
              hint: t('soundChat.pin.playing'),
              pin: playingPin ?? { kind: 'playing' as const, name: playing },
            },
          ]
        : []),
      ...songs.map((track) => ({
        key: track.id,
        icon: KINDS.library.icon,
        title: track.title,
        ...(track.artist || track.album
          ? {
              hint: [track.artist, track.album].filter(Boolean).join(' · '),
            }
          : {}),
        pin: {
          kind: 'library' as const,
          name: songName(track),
          id: track.id,
        },
      })),
    ];
  } else if (kind === 'preset' || kind === 'genre') {
    const listed = readPresets(t)
      .presets.filter(
        (preset) =>
          (kind === 'preset' || 'hasNotes' in preset) &&
          preset.name.toLowerCase().includes(typed.toLowerCase()),
      )
      .slice(0, 40);
    rows = [
      ...listed.map((preset) => ({
        key: preset.id,
        icon: KINDS[kind].icon,
        title: preset.name,
        pin: { kind, name: preset.name },
      })),
      // A genre FluidEQ has no notes for is still a genre: named, it is
      // worked from what is known of it.
      ...(kind === 'genre' &&
      !listed.some(
        (preset) => preset.name.toLowerCase() === typed.toLowerCase(),
      )
        ? own('genre')
        : []),
    ];
  } else if (kind !== undefined) {
    rows = own(kind);
  }
  const at = Math.min(active, Math.max(rows.length - 1, 0));

  if (!listing && kind === undefined) {
    return null;
  }

  if (kind === undefined) {
    return (
      <div className="sound-pins__picker" role="listbox">
        {kinds.map((one, index) => {
          const idle = one === 'playing' && !playing;
          return (
            <button
              key={one}
              type="button"
              role="option"
              aria-selected={index === Math.min(active, kinds.length - 1)}
              className="sound-pins__row"
              disabled={idle}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(one)}
            >
              <MenuIcon name={KINDS[one].icon} />
              <span>
                <strong>{t(KINDS[one].label)}</strong>
                <small>
                  {one === 'playing' && playing
                    ? playing
                    : t(
                        idle ? 'soundChat.pin.nothingPlaying' : KINDS[one].hint,
                      )}
                </small>
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="sound-pins__picker">
      <div className="sound-pins__search">
        <MenuIcon name={KINDS[kind].icon} />
        <input
          ref={input}
          type="text"
          value={query}
          placeholder={t(SEARCH[kind])}
          aria-label={t(SEARCH[kind])}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              setActive(
                (now) => (now + step + rows.length) % Math.max(rows.length, 1),
              );
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (rows[at]) {
                pin(rows[at].pin);
              }
            } else if (event.key === 'Escape') {
              event.preventDefault();
              shut();
              onDone();
            } else if (event.key === 'Backspace' && query === '') {
              // Back to the kinds, as the `@` alone would list them.
              event.preventDefault();
              setKind(undefined);
              setAsked(true);
            }
          }}
        />
      </div>
      <div className="sound-pins__rows" role="listbox">
        {rows.map((row, index) => (
          <button
            key={row.key}
            type="button"
            role="option"
            aria-selected={index === at}
            className="sound-pins__row"
            onMouseEnter={() => setActive(index)}
            onClick={() => pin(row.pin)}
          >
            <MenuIcon name={row.icon} />
            <span>
              <strong>{row.title}</strong>
              {row.hint && <small>{row.hint}</small>}
            </span>
          </button>
        ))}
        {rows.length === 0 && (
          <p className="sound-pins__none">
            {t(
              kind === 'library' && typed
                ? 'soundChat.pin.none'
                : KINDS[kind].hint,
            )}
          </p>
        )}
      </div>
    </div>
  );
}
