/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song's translations as the window knows them, by the song's key
 * (`common/karaoke/songTranslations.ts`).
 *
 * Read from the Maker's draft the first time a surface asks for a song, and
 * replaced by the Maker itself each time it saves the draft
 * (`publishKaraokeMakerTranslations`), so a language added in the Maker is on
 * the stage and in the Library's Lyrics tab without the song being opened
 * again — and without the draft being read back from disk on every save of a
 * slider drag.
 */
import { useCallback, useSyncExternalStore } from 'react';
import {
  IKaraokeSongTranslations,
  karaokeMakerDraftIdOf,
  karaokeSongKeyOfId,
  karaokeSongTranslationsOf,
} from '../../common/karaoke/songTranslations';
import type { IKaraokeMakerProject } from '../../common/karaoke/makerProject';

interface IEntry {
  /** Undefined while the draft is being read, and for a song with none. */
  translations?: IKaraokeSongTranslations;
  /** Bumped by every publish, so a read that started before one is dropped
   * rather than putting the older draft back over it. */
  generation: number;
}

const entries = new Map<string, IEntry>();
const listeners = new Map<string, Set<() => void>>();

/** Songs remembered with nobody looking: more than a session moves between. */
const KEPT_UNWATCHED = 64;

const notify = (songKey: string) => {
  listeners.get(songKey)?.forEach((listener) => listener());
};

const forgetUnwatched = () => {
  if (entries.size <= KEPT_UNWATCHED) {
    return;
  }
  const unwatched = [...entries.keys()].filter(
    (key) => !listeners.get(key)?.size,
  );
  unwatched
    .slice(0, entries.size - KEPT_UNWATCHED)
    .forEach((key) => entries.delete(key));
};

const set = (
  songKey: string,
  translations: IKaraokeSongTranslations | undefined,
  generation: number,
) => {
  entries.set(songKey, {
    // A draft with no other language is the same answer as no draft.
    translations: translations?.sheets.length ? translations : undefined,
    generation,
  });
  forgetUnwatched();
  notify(songKey);
};

const read = (songKey: string) => {
  const generation = 0;
  entries.set(songKey, { generation });
  // Through a promise from the start, so a bridge without the call (a test's)
  // answers "no translations" like a song with no draft, not by throwing
  // inside React's commit.
  Promise.resolve()
    .then(() =>
      window.electron.ipcRenderer.loadKaraokeMakerDraft(
        karaokeMakerDraftIdOf(songKey),
      ),
    )
    .then((project) =>
      project ? karaokeSongTranslationsOf(project) : undefined,
    )
    // An unreadable draft shows the song as it is: in its own words.
    .catch(() => undefined)
    .then((translations) => {
      if (entries.get(songKey)?.generation === generation) {
        set(songKey, translations, generation);
      }
      return undefined;
    })
    .catch(() => undefined);
};

/**
 * The Maker's newest draft, as it saves it: the song's translations change
 * here and everywhere they are shown. Only for a song that has, or had,
 * another language — a draft with none that nobody has asked about is no
 * news to anyone.
 */
export const publishKaraokeMakerTranslations = (
  project: IKaraokeMakerProject,
): void => {
  const songKey = karaokeSongKeyOfId(project.id);
  const previous = entries.get(songKey);
  if (!project.lyrics.translations?.length && previous === undefined) {
    return;
  }
  set(
    songKey,
    karaokeSongTranslationsOf(project),
    (previous?.generation ?? 0) + 1,
  );
};

/**
 * The song's translations, or undefined while they are read and for a song
 * that has none. A surface with no song asks with `undefined`.
 */
export const useKaraokeSongTranslations = (
  songKey: string | undefined,
): IKaraokeSongTranslations | undefined => {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (songKey === undefined) {
        return () => undefined;
      }
      const forKey = listeners.get(songKey) ?? new Set();
      forKey.add(listener);
      listeners.set(songKey, forKey);
      if (!entries.has(songKey)) {
        read(songKey);
      }
      return () => {
        forKey.delete(listener);
        if (!forKey.size) {
          listeners.delete(songKey);
        }
      };
    },
    [songKey],
  );
  const snapshot = useCallback(
    () =>
      songKey === undefined ? undefined : entries.get(songKey)?.translations,
    [songKey],
  );
  return useSyncExternalStore(subscribe, snapshot);
};
