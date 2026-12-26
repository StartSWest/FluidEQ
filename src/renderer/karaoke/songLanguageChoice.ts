/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which language a song's words are shown in, chosen once for the song and
 * kept: the Karaoke stage and the Library's Lyrics tab read the same choice
 * by the song's key (`common/karaoke/songTranslations.ts`), so a song put on
 * Spanish in one shows its Spanish in the other, and again the next time it
 * plays. Nothing kept means the song as recorded.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { storedKaraokeSongId } from './karaokeSongMoves';

const STORAGE_KEY = 'fluideq.karaoke.songLanguage.v1';

/** Songs remembered: every song somebody sings in another language, not a
 * whole library. The oldest choice goes first. */
const KEPT = 200;

type TChoices = [songKey: string, language: string][];

const listeners = new Set<() => void>();

const parse = (text: string | null): TChoices => {
  try {
    const parsed: unknown = JSON.parse(text ?? '[]');
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.flatMap((entry: unknown): TChoices => {
      if (!Array.isArray(entry) || entry.length !== 2) {
        return [];
      }
      const [songKey, language] = entry as unknown[];
      return typeof songKey === 'string' &&
        songKey.length > 0 &&
        songKey.length <= 2_048 &&
        typeof language === 'string' &&
        language.length > 0 &&
        language.length <= 64
        ? [[songKey, language]]
        : [];
    });
  } catch {
    return [];
  }
};

const readStorage = (): TChoices => {
  try {
    return parse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

/** Read once, then kept in step by every write here and by other windows'. */
let choices: TChoices = readStorage();

const notify = () => listeners.forEach((listener) => listener());

// Another window wrote the list: read it again, so both agree. Listened to
// only while somebody is showing a song's words.
const onStorage = (event: StorageEvent) => {
  if (event.key === STORAGE_KEY) {
    choices = parse(event.newValue);
    notify();
  }
};

const subscribe = (listener: () => void) => {
  if (!listeners.size) {
    window.addEventListener('storage', onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener('storage', onStorage);
    }
  };
};

/** The key the song's choice stands under, or its own where it has none. */
const storedKey = (songKey: string): string =>
  storedKaraokeSongId(songKey, (id) => choices.some(([key]) => key === id));

/** The language kept for the song, or undefined for the song as recorded. */
export const songLanguageChoiceOf = (songKey: string): string | undefined => {
  const stored = storedKey(songKey);
  return choices.find(([key]) => key === stored)?.[1];
};

/** Keeps the choice, newest last; undefined goes back to as recorded. */
export const chooseSongLanguage = (
  songKey: string,
  language: string | undefined,
): void => {
  const stored = storedKey(songKey);
  const kept = choices.filter(([key]) => key !== stored);
  if (language !== undefined) {
    kept.push([stored, language]);
  }
  choices = kept.slice(-KEPT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
  } catch {
    // Without storage the choice lasts as long as the window does.
  }
  notify();
};

/**
 * The song's kept language and the way to change it. A language the song no
 * longer carries is the caller's to treat as the original: the choice is
 * kept regardless, so a language removed and pasted back comes back chosen.
 */
/** A song's file was written by the tag editor: its language follows it. */
export const moveSongLanguage = (from: string, to: string): void => {
  const language = songLanguageChoiceOf(from);
  if (language !== undefined && songLanguageChoiceOf(to) === undefined) {
    chooseSongLanguage(from, undefined);
    chooseSongLanguage(to, language);
  }
};

export const useSongLanguageChoice = (
  songKey: string | undefined,
): [string | undefined, (language: string | undefined) => void] => {
  const snapshot = useCallback(
    () => (songKey === undefined ? undefined : songLanguageChoiceOf(songKey)),
    [songKey],
  );
  const language = useSyncExternalStore(subscribe, snapshot);
  const choose = useCallback(
    (next: string | undefined) => {
      if (songKey !== undefined) {
        chooseSongLanguage(songKey, next);
      }
    },
    [songKey],
  );
  return [language, choose];
};
