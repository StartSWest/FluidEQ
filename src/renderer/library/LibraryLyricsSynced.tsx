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

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ILyricsLine,
  type ILyricsWord,
  reachedIndex,
} from '../../common/library/lyrics';
import { useTranslation } from '../utils/I18nContext';
import { prefersReducedMotion } from '../utils/bandReveal';
import { useLibraryPlayer } from './player/LibraryPlayerContext';
import { useSungWord } from './useSungWord';
import type { ILyricsShownLine } from './useLyricsTranslation';

type TLineState = 'past' | 'active' | 'next';

/**
 * Where the line being sung is held, as a share of the list's height from
 * its top: the upper third, so most of what is shown is what comes next —
 * the part a listener singing along reads ahead into. The stylesheet's room
 * above the first line and below the last (`_libraryLyrics.scss`) is sized
 * from the same share, so either end can reach it.
 */
const HOLD_AT = 0.32;

/** Keys that scroll a list by themselves, which the reader means as "let
 * me look around". */
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

/** The active line's words, lit up to the one being sung. */
const SungWords = ({
  words,
  positionMs,
  isPlaying,
}: {
  words: readonly ILyricsWord[];
  positionMs: number;
  isPlaying: boolean;
}) => {
  const sung = useSungWord(words, positionMs, isPlaying);
  return (
    <>
      {words.map((word, index) => (
        <span
          // Words keep their file order and never move: the index is the word.
          // eslint-disable-next-line react/no-array-index-key -- see above
          key={index}
          className={`library-lyrics__word${index <= sung ? ' is-sung' : ''}`}
        >
          {word.text}
        </span>
      ))}
    </>
  );
};

/** A line's words: lit one by one where they are timed and the line is the
 * one being sung, its plain text otherwise. */
const LineWords = ({
  words,
  text,
  positionMs,
  isPlaying,
}: {
  words: readonly ILyricsWord[] | undefined;
  text: string;
  positionMs: number | undefined;
  isPlaying: boolean;
}) =>
  words !== undefined && positionMs !== undefined ? (
    <SungWords words={words} positionMs={positionMs} isPlaying={isPlaying} />
  ) : (
    text
  );

/**
 * One line. Only the active one hears the clock (`positionMs`), so a reading
 * re-renders the line being sung and the two whose state changed, never the
 * whole song.
 */
const LyricsRow = memo(
  ({
    line,
    index,
    state,
    positionMs,
    isPlaying,
    onSeek,
    shown,
    shownLanguage,
  }: {
    line: ILyricsLine;
    index: number;
    state: TLineState;
    positionMs: number | undefined;
    isPlaying: boolean;
    onSeek: (line: ILyricsLine) => void;
    /** The line in the language the reader chose: shown in its place, with
     * the original's words small under it. */
    shown?: ILyricsShownLine;
    shownLanguage?: string;
  }) => {
    const stateClass = state === 'next' ? '' : ` is-${state}`;
    if (line.text === '') {
      // The space between two stanzas, as the file leaves it: room, no mark.
      return (
        <li
          className="library-lyrics__stanza"
          data-line={index}
          aria-hidden="true"
        />
      );
    }
    return (
      <li data-line={index}>
        <button
          type="button"
          className={`library-lyrics__line${stateClass}`}
          aria-current={state === 'active' ? 'true' : undefined}
          onClick={() => onSeek(line)}
        >
          {shown === undefined ? (
            <LineWords
              words={line.words}
              text={line.text}
              positionMs={positionMs}
              isPlaying={isPlaying}
            />
          ) : (
            <>
              <span lang={shownLanguage}>
                <LineWords
                  words={shown.words}
                  text={shown.text}
                  positionMs={positionMs}
                  isPlaying={isPlaying}
                />
              </span>
              {/* The reference, never lit: what is sung is the row above. */}
              <span className="library-lyrics__original">{line.text}</span>
            </>
          )}
        </button>
      </li>
    );
  },
);

/**
 * Timed lyrics, following the song: the line being sung lit and held in the
 * upper third of the pane (`HOLD_AT`), the ones sung dimmed, a press on any line playing from
 * it. Scrolling by hand lets go of the song until the reader asks for it back
 * or presses a line. Everything moves on the player's own clock — a reading
 * moves the line, a painted frame moves the word — and never on a timer.
 *
 * The view is given that clock and what a press on a line does, so 2.6's
 * What's New draws the same lines on a made-up song
 * (`featureTour/live26/LibraryLive.tsx`); the Library's own wears the
 * player's (`LibraryLyricsSynced`, below).
 */
export const LibraryLyricsSyncedView = ({
  lines: allLines,
  positionMs,
  isPlaying,
  onPlayFrom,
  shownOf,
  shownLanguage,
}: {
  lines: readonly ILyricsLine[];
  positionMs: number;
  isPlaying: boolean;
  /** A press on a line: play the song from its time. */
  onPlayFrom: (timeMs: number) => void;
  /** Each line in the language the reader chose, by the line itself. */
  shownOf?: ReadonlyMap<ILyricsLine, ILyricsShownLine>;
  shownLanguage?: string;
}) => {
  // The words and their times, and the stanzas as the file parts them -
  // never a row of dots, which drew pauses between lines sung straight
  // through (Ivan, 2026-11-15: "only the lyrics, with the times they come",
  // "show the same spaces between stanzas the original lyric has", "one for
  // each space, never double"). An empty timed line is one space; a run of
  // them is still one, and none stands before the first words or after the
  // last.
  const lines = useMemo(() => {
    let lastWords = allLines.length - 1;
    while (lastWords >= 0 && allLines[lastWords].text === '') {
      lastWords -= 1;
    }
    return allLines.filter(
      (line, at) =>
        line.text !== '' ||
        (at > 0 && at < lastWords && allLines[at - 1].text !== ''),
    );
  }, [allLines]);
  const { t } = useTranslation();
  // Through a stanza's space the line sung last stays lit until the next
  // begins: the space is never the song's place.
  const reached = reachedIndex(lines, positionMs);
  const active =
    reached > 0 && lines[reached].text === '' ? reached - 1 : reached;
  const listRef = useRef<HTMLOListElement>(null);
  const [isFollowing, setIsFollowing] = useState(true);
  /** The first placement jumps; after it, the line glides to its place. */
  const hasPlacedRef = useRef(false);
  const activeRef = useRef(active);
  activeRef.current = active;

  const place = useCallback((isInstant: boolean) => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(
      `[data-line="${Math.max(0, activeRef.current)}"]`,
    );
    if (!list || !row || list.clientHeight === 0) {
      return;
    }
    const top = row.offsetTop - list.clientHeight * HOLD_AT;
    list.scrollTo({
      top: Math.max(0, top),
      behavior:
        isInstant || !hasPlacedRef.current || prefersReducedMotion()
          ? 'auto'
          : 'smooth',
    });
    hasPlacedRef.current = true;
  }, []);

  useEffect(() => {
    if (isFollowing) {
      place(false);
    }
  }, [active, isFollowing, place]);

  // A pane opened, widened or narrowed re-wraps every line: the line being
  // sung goes straight back to its place while the song is followed.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !isFollowing) {
      return undefined;
    }
    const observer = new ResizeObserver(() => place(true));
    observer.observe(list);
    return () => observer.disconnect();
  }, [isFollowing, place]);

  // The reader's own scrolling — the wheel, a finger, the scroll bar, the
  // keys of a focused list — lets go of the song. Listened to on the element
  // and passive: a scroll the window does itself fires none of these.
  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return undefined;
    }
    const letGo = () => setIsFollowing(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key) && event.target === list) {
        letGo();
      }
    };
    // A press on the list itself and not on a line is its scroll bar.
    const onPointerDown = (event: PointerEvent) => {
      if (event.target === list) {
        letGo();
      }
    };
    list.addEventListener('wheel', letGo, { passive: true });
    list.addEventListener('touchmove', letGo, { passive: true });
    list.addEventListener('keydown', onKeyDown);
    list.addEventListener('pointerdown', onPointerDown);
    return () => {
      list.removeEventListener('wheel', letGo);
      list.removeEventListener('touchmove', letGo);
      list.removeEventListener('keydown', onKeyDown);
      list.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  // A press plays from that line and follows the song again.
  const handleSeek = useCallback(
    (line: ILyricsLine) => {
      onPlayFrom(line.timeMs);
      setIsFollowing(true);
    },
    [onPlayFrom],
  );

  return (
    // The lines and the button back to the song, in one box: the button
    // floats from this box's foot, above the tab's own foot whatever its
    // height (`_libraryLyrics.scss`).
    <div className="library-lyrics__stage">
      <ol
        ref={listRef}
        className="library-lyrics__lines"
        aria-label={t('library.lyrics.listLabel')}
        // A focusable list scrolls from the keyboard, as any scroll area.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
        tabIndex={0}
      >
        {lines.map((line, index) => {
          let state: TLineState = 'next';
          if (index === active) {
            state = 'active';
          } else if (index < active) {
            state = 'past';
          }
          return (
            <LyricsRow
              // Lines keep their order for the life of the answer.
              // eslint-disable-next-line react/no-array-index-key -- see above
              key={index}
              line={line}
              index={index}
              state={state}
              positionMs={state === 'active' ? positionMs : undefined}
              isPlaying={isPlaying}
              onSeek={handleSeek}
              shown={shownOf?.get(line)}
              shownLanguage={shownLanguage}
            />
          );
        })}
      </ol>
      {!isFollowing && (
        <button
          type="button"
          className="button small subtle library-lyrics__follow"
          onClick={() => setIsFollowing(true)}
        >
          {t('library.lyrics.follow')}
        </button>
      )}
    </div>
  );
};

/** The Library's: the lines on its own player's clock, each with its line in
 * the language chosen for the song where the Karaoke Maker gave it others
 * (`useLyricsTranslation`). */
const LibraryLyricsSynced = ({
  lines,
  shownOf,
  shownLanguage,
}: {
  lines: readonly ILyricsLine[];
  shownOf?: ReadonlyMap<ILyricsLine, ILyricsShownLine>;
  shownLanguage?: string;
}) => {
  const { positionMs, isPlaying, seek, toggle } = useLibraryPlayer();
  // A press plays the song from that line, paused or stopped as it may be:
  // the jump alone left a paused song sitting silent at the new line, which
  // read as the press doing nothing (Ivan, 2026-11-15). Play is the bar's
  // own (`toggle`), after the jump, so it starts where the line is.
  const playFrom = useCallback(
    (timeMs: number) => {
      seek(timeMs);
      if (!isPlaying) {
        toggle();
      }
    },
    [isPlaying, seek, toggle],
  );
  return (
    <LibraryLyricsSyncedView
      lines={lines}
      positionMs={positionMs}
      isPlaying={isPlaying}
      onPlayFrom={playFrom}
      shownOf={shownOf}
      shownLanguage={shownLanguage}
    />
  );
};

export default LibraryLyricsSynced;
