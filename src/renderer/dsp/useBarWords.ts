/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * How much taller than one row the bar may stand before it counts as two:
 * between the one row it is and the two a wrap makes.
 */
const WRAPPED = 1.5;

/**
 * Whether the whole chain's bar has the room to say its actions' words.
 *
 * Ivan, 2026-11-19: "for the header bar if there is room we show the text too
 * not just the icons". A width chosen in advance cannot say when there is
 * room: the words are a third longer in German and Russian than in English,
 * so a breakpoint that fitted English broke the German bar onto two lines at
 * a 1820px window, and one that fitted German hid the English words at the
 * widths Ivan works at. So the bar is asked. It shows the words; when the
 * line wraps with them, the width it wrapped at is remembered and the glyphs
 * stand alone; once the line is wider than that, the words are tried again.
 * The remembered width only rises until the words fit, so a resize settles
 * in a step or two and never flips back and forth. Each change of `words`
 * (the language) forgets it, and the words are tried afresh.
 *
 * Decided by the line's own size reports (`ResizeObserver`), never by a
 * timer: the observer speaks after layout, when the wrap is there to see.
 *
 * NEVER PAINTED WRAPPED (Ivan, 2026-12-20: "first shows the full text and
 * looks like it shows 2 lines then it contracts ... shows only when is fully
 * as it should display"). The line was drawn with its words, and the answer
 * was a state set from the observer, which React renders in a later task:
 * one frame of a bar two rows tall on every page opened, every stage's head
 * with it. Now the line is asked before the first paint and after every
 * change of its own answer (a layout effect), and an answer the observer
 * brings is committed inside the observer, which runs after the frame's
 * layout and before its paint (`useStageBox.ts` does the same). Words tried
 * again on a wider line that still break are taken back in that same pass.
 *
 * ONE ROW BEFORE TWO (Ivan, 2026-12-20, a picture of the chain's bar on a
 * Mac's own screen, its switches on a row of their own under the glyphs:
 * "fix the dsp one line dude"). The words given up were not always enough: a
 * small screen's type is kept at its size while the room shrinks
 * (`screenText.ts`), and the bar stood 20px short with glyphs alone. So a
 * bar may name more than one thing to give up, in order (`steps`): the
 * words, then whatever its sheet drops at `tight` (the chain's bar, its
 * caption), then at `icons` the words its switches still say (Ivan,
 * 2026-12-23, that bar on two lines in a narrow window: "should be responsive
 * and put icons, not wrap ... unless there is nothing left to do"). A stage's
 * head has steps of its own and reads `given` (`ProcessorCard`). Each step is
 * tried and taken back the way the words are, by the width that step last
 * broke at.
 *
 * `wraps` says whether the observed element's line has broken; by default,
 * an element standing more than half a row taller than its `min-height`.
 * A stage's head (`ProcessorCard`) passes its own: its sentence always
 * stands on a second line under the controls.
 */
const wrapsPastMinHeight = (element: HTMLElement): boolean =>
  element.offsetHeight >
  parseFloat(getComputedStyle(element).minHeight) * WRAPPED;

const useBarWords = (
  words: unknown,
  wraps: (element: HTMLElement) => boolean = wrapsPastMinHeight,
  /** How many things the bar gives up, one at a time: its words, then more. */
  steps = 1,
) => {
  // How many of its steps the bar has taken: 0 says everything.
  const [given, setGiven] = useState(0);
  const taken = useRef(0);
  // The width each step was last taken at: the bar broke there without it,
  // measured once the step is drawn (see `arriving`).
  const tooNarrowAt = useRef<number[]>([]);
  // A step just taken and not yet drawn: the width it lands at is recorded
  // after its render, never the width the bar had before it.
  const arriving = useRef(false);
  // The step the document shows: until it is the one asked for, the line
  // measures the bar as it was, and nothing is decided from it.
  const drawn = useRef(0);
  const line = useRef<HTMLElement | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const triedWords = useRef(words);

  /** What the line as it stands calls for; nothing when it is right. */
  const verdict = useCallback(
    (element: HTMLElement): number | undefined => {
      const width = element.clientWidth;
      const now = taken.current;
      if (now !== drawn.current) {
        return undefined;
      }
      if (now < steps && wraps(element)) {
        arriving.current = true;
        return now + 1;
      }
      return now > 0 && width > (tooNarrowAt.current[now - 1] ?? 0)
        ? now - 1
        : undefined;
    },
    [wraps, steps],
  );

  /** The verdict, handed to React: rendered before this frame is painted. */
  const settle = useCallback(
    (element: HTMLElement) => {
      const next = verdict(element);
      if (next !== undefined) {
        taken.current = next;
        setGiven(next);
      }
    },
    [verdict],
  );

  const lineRef = useCallback(
    (element: HTMLElement | null) => {
      observer.current?.disconnect();
      observer.current = null;
      line.current = element;
      if (!element) {
        return;
      }
      // A line that arrives after the first render is asked as it arrives.
      settle(element);
      // Whether the observer is still being told what to watch. A report
      // that comes back from inside `observe` itself (no browser's does; a
      // stand-in's may) is inside the commit that brought the line, where
      // React cannot be made to flush and has no need to: what is set there
      // is rendered before the paint anyway.
      let attaching = true;
      const watching = new ResizeObserver(() => {
        if (attaching) {
          settle(element);
          return;
        }
        // Committed here, between this frame's layout and its paint. Each
        // answer is asked again as it lands (the layout effect below), so
        // one call settles however many steps the new width moves.
        flushSync(() => settle(element));
      });
      watching.observe(element);
      attaching = false;
      observer.current = watching;
    },
    [settle],
  );

  // Before the first paint, and again after each answer: what was just given
  // back may break the line it was tried on, and what was just given up may
  // not have been enough. New words, new widths: forget where the old ones
  // wrapped and try these.
  useLayoutEffect(() => {
    if (triedWords.current !== words) {
      triedWords.current = words;
      tooNarrowAt.current = [];
    }
    // The step just taken is drawn now: the width it stands at is where the
    // one before it broke, in the same state the width will be read in when
    // it is asked whether to step back. Read before the step was drawn, the
    // two widths came from two different bars: at a 1600px window the chain's
    // bar stood wider with its caption gone than the width it broke at with
    // it, stepped back, broke, stepped again, and React stopped the page
    // (maximum update depth; Fluid Admin's Studio bench, 2026-12-20).
    // `given === taken.current`: this commit draws the step. The one that
    // attaches the line runs this effect too, with the step only asked for.
    drawn.current = given;
    if (
      arriving.current &&
      line.current &&
      given === taken.current &&
      taken.current > 0
    ) {
      arriving.current = false;
      const step = taken.current - 1;
      tooNarrowAt.current[step] = Math.max(
        tooNarrowAt.current[step] ?? 0,
        line.current.clientWidth,
      );
    }
    if (line.current) {
      settle(line.current);
    }
  }, [words, given, settle]);

  return {
    lineRef,
    /** How many steps are taken, for a bar whose steps are its own. */
    given,
    showWords: given === 0,
    tight: given >= 2,
    icons: given >= 3,
  };
};

export default useBarWords;
