/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  type RefObject,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { readStoredFlag, writeStored } from './graphStorage';

/**
 * Whether the sound panel on the right — the output, its profiles, the second
 * output, the driver — is folded to its rail (Ivan, 2026-09-27: "make right
 * side pane collapsible nicely with animation … when studio opens it auto
 * collapses and when studio closes it restores back").
 *
 * Two answers kept apart: what the member chose, remembered across launches,
 * and a hold the Studio puts on it while its bench is on screen. The Studio
 * wants the width for the stage, not the member's preference changed: it
 * folds the panel when it opens and gives back exactly what was there when
 * it closes. Unfolding it by hand while the Studio holds it is the member's
 * say for that visit, and the hold's end still puts back what they had
 * before the Studio opened, which is the only state they chose on purpose.
 */

const STORAGE_KEY = 'fluideq.soundPaneFolded';

let chosen = readStoredFlag(STORAGE_KEY);
/** Set while the Studio holds the panel: the member's choice to go back to. */
let beforeHold: boolean | undefined;
let folded = chosen;
/**
 * Whether the last fold came from a page, not from the member's hand: a
 * holder taking the panel or giving it back as its page comes or goes. That
 * one is not slid. The page changing is already the movement, and a slide
 * on top of it showed the panel moving over the new page and then the page
 * laid out again once the slide ended (Ivan, 2026-12-14: "when the side
 * pane ... is collapsed and I open the EQ page ... it shows, then the page
 * gets stretched after it shows"). The fold button still slides.
 */
let isFoldFromPage = false;

const listeners = new Set<() => void>();
const publish = (next: boolean) => {
  if (next === folded) {
    return;
  }
  folded = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The fold button: remembered, unless the Studio holds the panel. */
export const setSoundPaneFolded = (next: boolean) => {
  isFoldFromPage = false;
  if (beforeHold === undefined) {
    chosen = next;
    writeStored(STORAGE_KEY, String(next));
  }
  publish(next);
};

/**
 * Who holds the panel folded: the Studio's bench, and Tune with AI's pane
 * on the DSP page or the Library, each of which stands where the panel
 * would. Each by its
 * own name, so one letting go does not unfold the panel under the other:
 * the Studio's bench reports itself gone whenever it leaves the screen, and
 * that used to be the only holder there was.
 */
type TSoundPaneHolder = 'studio' | 'sound-chat';
const holders = new Set<TSoundPaneHolder>();

const hold = (who: TSoundPaneHolder) => {
  if (holders.size === 0) {
    beforeHold = chosen;
  }
  holders.add(who);
  isFoldFromPage = true;
  publish(true);
};

const release = (who: TSoundPaneHolder) => {
  if (!holders.delete(who) || holders.size > 0 || beforeHold === undefined) {
    return;
  }
  const back = beforeHold;
  beforeHold = undefined;
  isFoldFromPage = true;
  publish(back);
};

/** The Studio's bench came on screen: fold, remembering what was there. */
export const holdSoundPaneForStudio = () => hold('studio');

/** The Studio's bench went away: put back what the member had. */
export const releaseSoundPaneFromStudio = () => release('studio');

/** Tune with AI's pane opened beside its page: the panel folds for it. */
export const holdSoundPaneForSoundChat = () => hold('sound-chat');

/** Tune with AI's pane closed, or its page was left: the panel is back. */
export const releaseSoundPaneFromSoundChat = () => release('sound-chat');

export const useSoundPaneFolded = (): boolean =>
  useSyncExternalStore(subscribe, () => folded);

/**
 * Asks for the panel on screen, for something that stands in it: the EQ mode
 * card pinned into it is revealed with the panel folded or shut (Ivan,
 * 2026-10-06: "it needs to open the side menu if closed"). The shell answers
 * (`subscribeSoundPaneRequests`), because only the shell knows whether the
 * panel unfolds beside the page or opens over it.
 */
const paneRequests = new Set<() => void>();

export const requestSoundPane = () => {
  paneRequests.forEach((show) => show());
};

export const subscribeSoundPaneRequests = (show: () => void) => {
  paneRequests.add(show);
  return () => {
    paneRequests.delete(show);
  };
};

/** The panel's own slide, as the browser runs it: its transform's transition. */
const slidesOf = (panel: HTMLElement | null): Animation[] =>
  panel
    ?.getAnimations?.()
    .filter(
      (animation) =>
        'transitionProperty' in animation &&
        animation.transitionProperty === 'transform',
    ) ?? [];

/**
 * Whether the panel is sliding: from the moment it is told to show or hide
 * until its slide has finished, as the browser reports it — never a guess at
 * how long a slide takes.
 *
 * The column it folds from is held narrow for that long, and the panel keeps
 * a floor under it, so the page is laid out once per fold: at the start of a
 * fold, which the panel covers as it slides away, and at the end of an
 * unfold, under the panel that has slid in. The column used to ease its own
 * width, and every frame of the fold laid the page out again at a new width —
 * the graph, the bands and every pane (Ivan, 2026-09-27: "when the side pane
 * expand and collapse it is fast and not making ui to recalculate on each
 * frame").
 */
export const useSoundPaneSlide = (
  panel: RefObject<HTMLElement | null>,
  isShown: boolean,
  /**
   * Where the panel stands: over the page (a drawer) or beside it (a
   * column). A change of place is not a fold: leaving full screen the panel
   * is simply where the windowed layout keeps it, at once, as the left
   * panel is (Ivan, 2026-11-16: "when I leave full screen the left panel
   * appears at once, I like it; do the same for the right").
   */
  isOverPage: boolean,
): boolean => {
  const [seen, setSeen] = useState({ isShown, isOverPage });
  const [isSliding, setSliding] = useState(false);
  // Set in the render that changes it, so the column is never laid out at
  // its new width for one frame before the slide is known to have begun.
  if (seen.isShown !== isShown || seen.isOverPage !== isOverPage) {
    setSeen({ isShown, isOverPage });
    // Beside the page, a fold a page made is put in place at once
    // (`isFoldFromPage`); over it, the drawer opens and shuts by hand only.
    setSliding(
      seen.isOverPage === isOverPage && (isOverPage || !isFoldFromPage),
    );
  }
  useLayoutEffect(() => {
    if (!isSliding) {
      return undefined;
    }
    // After the class change and before the paint: asking for the panel's
    // animations resolves its style, so the slide just started is among them.
    const slides = slidesOf(panel.current);
    if (slides.length === 0) {
      // No slide to wait on — reduced motion, or nothing moved.
      setSliding(false);
      return undefined;
    }
    let isCurrent = true;
    Promise.all(slides.map((slide) => slide.finished)).then(
      () => {
        if (isCurrent) {
          setSliding(false);
        }
        return undefined;
      },
      // Cancelled by the next fold, which waits on its own slide.
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [isSliding, isShown, panel]);
  return isSliding;
};

/** For tests: back to the stored choice, with no hold. */
export const resetSoundPaneForTesting = () => {
  chosen = readStoredFlag(STORAGE_KEY);
  beforeHold = undefined;
  holders.clear();
  folded = chosen;
  isFoldFromPage = false;
};
