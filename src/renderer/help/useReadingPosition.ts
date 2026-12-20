/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * What follows the reading position, set up once for as long as the guide is
 * open: the scroll listener and the observer, and the sections the observer
 * is watching.
 */
interface IReadingWatch {
  ask: () => void;
  resize: ResizeObserver;
  watched: Set<Element>;
}

/** Every chapter's title, and nothing a figure draws. */
const CHAPTER_HEADINGS = '.help-guide__chapter-heading > h2[id]';

/**
 * The id of the chapter being read in the guide's `article`: the last whose
 * title has crossed the reading line near the article's top, or the last
 * chapter once the article is scrolled to its end. `chapters` is what the
 * article draws, so its sections are watched again when they change.
 */
export default function useReadingPosition(
  article: RefObject<HTMLElement | null>,
  chapters: unknown,
): string | undefined {
  const watch = useRef<IReadingWatch | undefined>(undefined);
  const [chapter, setChapter] = useState<string>();

  // Set up once. It used to be torn down and built again on every key typed
  // in the search, which had nothing new to listen to; what a search changes
  // is the highlighted text, while each language's sections stay in place.
  useEffect(() => {
    const viewport = article.current;
    if (!viewport) {
      return undefined;
    }
    const update = () => {
      // Read afresh after a locale or capture changes the reading area. The
      // chapters' own headings only: a drawn panel has headings of its own
      // (a dialog's title), and one standing below the reading line was the
      // chapter being read, which no entry of the contents is.
      const headings = Array.from(viewport.querySelectorAll(CHAPTER_HEADINGS));
      // Track the heading crossing the reading area, rather than the biggest
      // visible section: long screenshots would otherwise select too early.
      const readingLine =
        viewport.getBoundingClientRect().top +
        Math.min(120, viewport.clientHeight * 0.2);
      let current = headings[0];
      headings.forEach((heading) => {
        if (heading.getBoundingClientRect().top <= readingLine) {
          current = heading;
        }
      });
      if (
        viewport.scrollHeight > viewport.clientHeight &&
        viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1
      ) {
        current = headings[headings.length - 1];
      }
      setChapter(current?.id);
    };
    // Once a frame at most: it reads where every heading stands, which lays
    // the guide out, and a wheel asks several times between two frames. Read
    // as the guide opens, it laid the whole guide out inside the opening.
    let asked: number | undefined;
    const ask = () => {
      asked ??= requestAnimationFrame(() => {
        asked = undefined;
        update();
      });
    };
    viewport.addEventListener('scroll', ask, { passive: true });
    const resize = new ResizeObserver(ask);
    resize.observe(viewport);
    watch.current = { ask, resize, watched: new Set() };
    return () => {
      watch.current = undefined;
      viewport.removeEventListener('scroll', ask);
      resize.disconnect();
      if (asked !== undefined) {
        cancelAnimationFrame(asked);
      }
    };
  }, [article]);

  // Watch this language's sections for captures changing their height.
  // Search only marks their text, so it never replaces the watched sections.
  useEffect(() => {
    const viewport = article.current;
    const watching = watch.current;
    if (!viewport || !watching) {
      return;
    }
    const drawn = new Set(Array.from(viewport.children));
    watching.watched.forEach((section) => {
      if (!drawn.has(section)) {
        watching.resize.unobserve(section);
        watching.watched.delete(section);
      }
    });
    drawn.forEach((section) => {
      if (!watching.watched.has(section)) {
        watching.resize.observe(section);
        watching.watched.add(section);
      }
    });
    watching.ask();
  }, [article, chapters]);

  return chapter;
}
