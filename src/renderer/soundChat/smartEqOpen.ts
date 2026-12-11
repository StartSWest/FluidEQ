/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { OPEN_SOUND_CHAT_EVENT } from './soundChatOpen';
import { openSoundChat } from './soundChatStore';
import {
  askSmartEqFor,
  setSmartMode,
  type ISmartSubject,
} from './smartEqStore';
import { isTuneDustDrawn } from './tuneDust';

/**
 * Smart EQ asked for from anywhere - a song's or an album's menu in the
 * Library, the Auto EQ panel on the EQ page, the DSP page's own key: its
 * pane is Tune with AI's, beside the DSP page or the Library, on its Smart
 * EQ side, and the shell is asked for the page the same way
 * (`soundChatOpen.ts`).
 */

/** The pane out beside its page, on Smart EQ. */
export const openSmartEq = (): void => {
  setSmartMode('smart');
  openSoundChat();
  window.dispatchEvent(new Event(OPEN_SOUND_CHAT_EVENT));
};

/** A preset asked for a record: the pane out, and the measuring begun. */
export const smartEqFor = (subject: ISmartSubject): void => {
  openSmartEq();
  askSmartEqFor(subject);
};

/**
 * A preset asked for from the page the EQ graph is on (Auto EQ's panel):
 * with the graph out, the measuring is watched there - its points gather
 * on the plot (`tuneDust.ts`) - and the pane comes out with the draft.
 * With no graph to watch, the pane at once, as from anywhere else.
 */
export const smartEqFromGraph = (subject: ISmartSubject): void => {
  if (isTuneDustDrawn()) {
    askSmartEqFor(subject, true);
  } else {
    smartEqFor(subject);
  }
};

const named = (title: string, artist: string | undefined): string =>
  artist ? `${title} — ${artist}` : title;

export const smartSubjectOfSong = (track: {
  id: string;
  title: string;
  artist?: string;
}): ISmartSubject => ({
  reference: { kind: 'song', id: track.id },
  name: named(track.title, track.artist),
});

export const smartSubjectOfAlbum = (album: {
  key: string;
  title: string;
  artist: string;
}): ISmartSubject => ({
  reference: { kind: 'album', key: album.key },
  name: named(album.title, album.artist || undefined),
});

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/**
 * The song that is playing, where it is one of the Library's: its file is
 * what is measured, whatever plays by the time the measuring gets to it.
 * Nothing for a song another program plays, which FluidEQ has no file of.
 */
export const smartSubjectOfPlaying = (
  identity:
    | { source?: string; key: string; title: string; artist?: string }
    | undefined,
): ISmartSubject | undefined =>
  identity?.source === 'library' && identity.key.startsWith(LIBRARY_KEY)
    ? smartSubjectOfSong({
        id: identity.key.slice(LIBRARY_KEY.length),
        title: identity.title,
        ...(identity.artist ? { artist: identity.artist } : {}),
      })
    : undefined;
