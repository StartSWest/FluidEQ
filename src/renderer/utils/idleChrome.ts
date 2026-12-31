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

/**
 * Whether the pointer has been still long enough for the chrome to get out of
 * the way.
 *
 * Full screen only, and only because of what full screen is: a picture with a
 * spectrum over it, watched rather than worked on. Every video player on earth
 * fades its controls out when nothing is happening, and the reason is the same
 * here — a row of labels and a creature in the corner are the only things left
 * between the drawing and the edge of the screen.
 *
 * One store rather than a timer per component. The controls live in the graph
 * and the creature lives beside it, and the two disagreeing by a few hundred
 * milliseconds would be one fading while the other did not, which is worse than
 * either behaviour on its own.
 *
 * ONE STATE FOR THE WHOLE FRAME (Ivan, 2026-11-17: "whether I move up or
 * down, always all together, so both panels open"). Over a full-screen
 * picture the header, the page's options row under it and the transport
 * come out together from either edge and go together. The header and the
 * transport had an edge each for a day (2026-11-16), and the row, which
 * answered the clock alone, came out with either — so going up or down
 * showed two of the three and never the same two.
 *
 * The same shape as the other small stores here: a module-level value, a set of
 * listeners, and a `useSyncExternalStore` hook so anything reading it
 * re-renders when it moves.
 */

import { useSyncExternalStore } from 'react';

/**
 * How long the pointer has to be still.
 *
 * Three seconds (Ivan, 2026-11-16: "the header and the bottom bar have to
 * hide after, I don't know, 3 seconds"). It was five; two was long enough to
 * reach a control after revealing it, and short enough to be startling.
 */
export const CHROME_IDLE_MS = 3000;

/**
 * And in a pane, once the pointer has left the options row (Ivan, 2026-12-26,
 * of the bar at the graph's foot: "this bar needs to hide faster").
 *
 * There the row lies over a picture somebody is working beside, not watching,
 * and three seconds of stillness never came: every move of the pointer, over
 * the bands or the panel, began them again, so the bar stood over the graph
 * for as long as the mouse was in use. So in a pane a move away from the row
 * begins nothing: the row goes this long after the pointer was last on it, and
 * never while it is on it (Ivan, 2026-12-27: "one second after I leave the
 * bar"; it was 0.6, which left little time to slip off an arrow and back).
 * A key keeps the three seconds: stepping through the looks with Space is read
 * on this bar.
 */
export const PANE_IDLE_MS = 1000;

/**
 * What counts as being here.
 *
 * Pointer movement is the obvious one. Keys matter as well: every one of these
 * controls has a shortcut, so somebody driving the graph entirely from the
 * keyboard is not idle however still the mouse is — and the chrome fading out
 * mid-keystroke would take the labels away exactly when the shortcut changed
 * what they say.
 */
// Presses only count inside the controls. A press on the drawing must reach
// its explicit show/hide toggle without first changing the state it toggles.
const ACTIVITY_EVENTS = [
  'pointermove',
  'keydown',
  'wheel',
  'pointerdown',
  'focusin',
  'focusout',
];

// Every page's options row (`ViewBar`), and the menus portalled out of one:
// the graph's look list, and every anchored menu (the Karaoke's text size and
// microphone, a film's captions, the look picker's Auto). Each holds the row
// up while it is in use.
const TOP_CHROME_SELECTOR = '.view-bar, .graph-look-menu, [data-anchored-menu]';
const topChromeOf = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target.closest(TOP_CHROME_SELECTOR) : null;
const isTopChrome = (target: EventTarget | null): boolean =>
  topChromeOf(target) !== null;
// THE ROW THE POINTER IS ON, NOT WHAT IS UNDER IT THERE. Remembered as the
// element under the pointer, it was forgotten the moment that element was
// replaced (a step to another look puts a new picture under the arrow just
// pressed), and a pointer that has not moved sends nothing to say it is still
// there, so the bar went from under it (Ivan, 2026-12-27). The row outlives
// what it holds; a menu that closes takes itself out of the page and lets go
// that way.
let topPointerRow: Element | null = null;
// The keyboard's place counts as using the row only while the keyboard is
// what is being used: a button keeps the focus after a click, and as a hold
// that kept the row up after every press on it, until a press somewhere else
// took the focus away.
let isKeyboardInput = false;
const isUsingTopChrome = () =>
  !!topPointerRow?.isConnected ||
  (isKeyboardInput && isTopChrome(document.activeElement));

// Where the pointer last was, for the one question asked of it (below).
let pointerAt: { x: number; y: number } | null = null;

/**
 * The row under the pointer's place now, asked in the moment before it goes.
 * The pointer's own events cannot always say: a move onto a faded row is aimed
 * at the picture behind it, a faded row taking no presses, and a key, or a
 * menu closing, brings the row under a pointer that sends nothing at all (Ivan,
 * 2026-12-27: "while I am over it, it must not hide").
 */
const rowUnderPointer = (): Element | null =>
  pointerAt
    ? topChromeOf(document.elementFromPoint(pointerAt.x, pointerAt.y))
    : null;

let isIdle = false;
let isWatching = false;
let idleFrame: number | undefined;

/**
 * Something on screen needs the chrome to stay put.
 *
 * The look designer is the case this exists for: it is a panel opened from the
 * toolbar, sitting beside it, and every control in it is judged against the
 * drawing behind. Letting the strip fade while that is open takes away the
 * controls the panel was opened from, and does it at the exact moment somebody
 * has stopped moving the mouse to look at what they just changed.
 *
 * A hold rather than a dismissal in reverse: those two are decisions about what
 * the user wants, and this is a statement that the question does not apply
 * right now.
 *
 * By name, so that two things holding it at once (the designer, and the look
 * picker opened beside it) each let go of their own hold and no other's.
 */
const holders = new Set<string>();

const isKeptUp = () => holders.size > 0;

const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const setIdle = (next: boolean) => {
  if (next === isIdle) {
    return;
  }
  isIdle = next;
  emit();
};

const clearTimer = () => {
  if (idleFrame !== undefined) {
    window.cancelAnimationFrame(idleFrame);
    idleFrame = undefined;
  }
};

const startIdleClock = (stillFor = CHROME_IDLE_MS) => {
  clearTimer();
  let lastActiveAt = performance.now();
  const tick = (now: number) => {
    // A menu can unmount without a pointermove or blur. Check the real target
    // on animation frames so that closing it releases the hold automatically.
    if (isKeptUp() || isUsingTopChrome() || isUsingSideChrome()) {
      lastActiveAt = now;
    }
    if (now - lastActiveAt >= stillFor) {
      // Never from under the pointer: held from here as if it had moved there.
      topPointerRow = rowUnderPointer();
      if (!topPointerRow) {
        idleFrame = undefined;
        // The side tabs otherwise have no way back down: they follow the
        // pointer, and a pointer that has left for a second monitor sends no
        // more moves. Five still seconds is what takes the rest of the chrome
        // away, and a handle left glowing at the edge of an unattended picture
        // is the one thing it must not leave behind. Any movement in the band
        // brings it straight back.
        setNearSide(false);
        setIdle(true);
        return;
      }
      lastActiveAt = now;
    }
    idleFrame = window.requestAnimationFrame(tick);
  };
  idleFrame = window.requestAnimationFrame(tick);
};

/**
 * The strips of screen the chrome lives in.
 *
 * Movement brings it back only here, and only the clock takes it away again:
 * five still seconds. Anywhere else on the screen it is somebody
 * watching, singing, or resting a hand on a mouse -- and a bar that came back
 * for any of those was a bar that never stayed away. Reaching for it, on the
 * other hand, means going to where it is: the foot of the window for the
 * transport, the head of it for the graph's own toolbar.
 *
 * The top toolbar keeps a generous approach band because it is itself at the
 * top edge. The transport is different: panels that end above it can contain
 * real controls near the foot of the window, and a 120px detector made merely
 * reaching those controls summon the bar. Ten pixels is still crossed by an
 * approach to the edge without stealing the last part of those panels.
 */
const TOP_WAKE_EDGE_PX = 120;
//
// Full screen keeps the same ten pixels. It had ninety, on the theory that
// nothing ends above the transport there; the Karaoke's line-by-line score
// does, and reaching a line to practise it brought the bar up and pushed the
// rows away from the pointer (Ivan, 2026-11-16: "the bottom has too much
// detection area, I cannot reach the karaoke's lines").
export const BOTTOM_WAKE_EDGE_PX = 10;

/**
 * Panels shortened by the floating transport become part of its interaction
 * region after it opens.
 *
 * Without that continuity, moving from the bottom edge into the newly lifted
 * panel leaves the transport's physical strip, hides the bar, and moves the
 * control under the pointer again. These are the three surfaces whose lower
 * controls participate in that layout.
 */
//
// Not the Karaoke's playlist or pitch strip any more: they fill most of a
// full-screen stage, and a pointer left resting on either after a move held
// the header and the bar up for good (Ivan, 2026-11-16: "Karaoke is not
// working, I don't move the mouse").
const BOTTOM_CHROME_HOLD_SELECTOR = '.now-playing-bar, .look-designer';

const isInBottomChromeSurface = (event: PointerEvent): boolean =>
  event.target instanceof Element &&
  event.target.closest(BOTTOM_CHROME_HOLD_SELECTOR) !== null;

const isInBottomZone = (event: PointerEvent): boolean =>
  event.clientY >= window.innerHeight - BOTTOM_WAKE_EDGE_PX;

/**
 * The header's edge over a full-screen picture: the window's last few
 * pixels, as the transport's is outside it. The 120px band belongs to the
 * graph's strip in a pane; in full screen it covered the Karaoke playlist's
 * head, so reaching its fold opened the header, which pushed the list down
 * and the button out from under the pointer (Ivan, 2026-11-16: "when you go
 * down to the playlist I want to reach its collapse without the header
 * opening").
 */
//
// Four pixels, not ten: every page's row stands 7-11px under the window's top
// in full screen with the header away, so the last of a reach for its
// buttons — full screen's way out among them — landed in a ten-pixel edge,
// brought the header, and the header pushed the row and the button down out
// from under the pointer (Ivan, 2026-11-16: "the exit full screen button is
// still not easy to click"). The top of a full-screen window is the screen's,
// where the pointer stops, so the edge is as easy to find at four.
const FULL_SCREEN_TOP_WAKE_EDGE_PX = 4;

const isAppFullScreen = (): boolean =>
  document.querySelector('.app-workspace.is-app-full') !== null;

const topWakeEdge = (): number =>
  isAppFullScreen() ? FULL_SCREEN_TOP_WAKE_EDGE_PX : TOP_WAKE_EDGE_PX;

const isInTopZone = (event: PointerEvent): boolean =>
  event.clientY <= topWakeEdge();

const isInWakeZone = (event: PointerEvent): boolean =>
  isInBottomZone(event) || isInTopZone(event);

/**
 * How near the faded graph toolbar the pointer brings it back, in pixels.
 * About a finger's width of approach, so reaching for a control finds the
 * strip already there.
 */
const TOOLBAR_APPROACH_PX = 24;

/**
 * Whether the pointer is over where the graph's toolbar sits, wherever the
 * graph is. The top band above only finds the strip when the graph fills the
 * window; in its pane the strip lies halfway down, so hovering exactly where
 * the controls had been brought nothing back — and while faded the strip is
 * transparent to the pointer, so the target test in `isTopChrome` cannot see
 * it either. Measured on a move, while the chrome is away and for the moment
 * it takes to go.
 */
// Every page's row of options fades with the chrome (`ViewBar`), and each
// is found the same way.
//
// Not in full screen. There the row, the header and the transport come and go
// as one (Ivan, 2026-11-17: "whether I move up or down, always all together"),
// so finding the faded row would bring the header and the transport too — and
// the row stands under the window's top where the Karaoke playlist's fold
// does, which is why the full-screen top edge is four pixels at all. The top
// of a full-screen window is where the pointer stops, so the edge is found
// without it.
const FADING_STRIPS = '.view-bar';

const isOverToolbar = (event: PointerEvent): boolean =>
  !isAppFullScreen() &&
  Array.from(document.querySelectorAll(FADING_STRIPS)).some((strip) =>
    isOverStrip(strip, event),
  );

const isOverStrip = (strip: Element, event: PointerEvent): boolean =>
  Array.from(strip.children).some((control) => {
    const box = control.getBoundingClientRect();
    return (
      box.width > 0 &&
      event.clientX >= box.left - TOOLBAR_APPROACH_PX &&
      event.clientX <= box.right + TOOLBAR_APPROACH_PX &&
      event.clientY >= box.top - TOOLBAR_APPROACH_PX &&
      event.clientY <= box.bottom + TOOLBAR_APPROACH_PX
    );
  });

/**
 * The side edges, where the drawer tabs live.
 *
 * A separate flag from the two horizontal strips, and it follows the pointer
 * rather than the clock. The header and the transport are read while you work
 * — a level, a title, a position — so once summoned they stay for five still
 * seconds. A drawer tab says one thing, "there is a panel this way", and it is
 * answered by pressing it: leaving the edge without pressing means the answer
 * was no, and a handle left glowing over the picture after that is chrome the
 * mode exists to remove.
 *
 * Sixty-four pixels, of which the tab itself occupies thirty. That leaves half
 * the band as approach — enough to be crossed on the way to the edge, narrow
 * enough that dragging the lowest band of the curve, which lives at the left of
 * the plot, does not keep summoning it.
 */
export const SIDE_WAKE_EDGE_PX = 64;

/**
 * Surfaces that hold the tabs out regardless of where the pointer is.
 *
 * An open drawer moves its tab inward to ride on the panel's edge (see
 * `.side-bar-toggle.is-open`), which is nowhere near the band that revealed
 * it. Without this, the tab you just pressed — the one that also closes the
 * panel — faded out from under the pointer still resting on it.
 */
const SIDE_CHROME_SELECTOR =
  '.side-bar-toggle, .is-app-full > .side-bar, .is-app-full > .right-content';

// The tab or panel itself, never what is under the pointer in it, for the
// reason the row above is remembered and not its contents.
const sideChromeOf = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target.closest(SIDE_CHROME_SELECTOR) : null;

const isInSideWakeZone = (event: PointerEvent): boolean =>
  event.clientX <= SIDE_WAKE_EDGE_PX ||
  event.clientX >= window.innerWidth - SIDE_WAKE_EDGE_PX ||
  sideChromeOf(event.target) !== null;

/**
 * The tab or panel the pointer is actually resting on, if any.
 *
 * The clock below clears the tabs after the same five still seconds as the
 * rest of the chrome, and this is the exception to that: a handle underneath
 * a stationary pointer is one being aimed at, and taking it away leaves the
 * next press landing on the picture instead. Held the same way the toolbar
 * holds itself open while a menu of its own is being read.
 */
let sidePointerTarget: Element | null = null;
const isUsingSideChrome = () => !!sidePointerTarget?.isConnected;

let isNearSide = false;
const sideListeners = new Set<() => void>();

const setNearSide = (next: boolean) => {
  if (next === isNearSide) {
    return;
  }
  isNearSide = next;
  sideListeners.forEach((listener) => listener());
};

const subscribeNearSide = (listener: () => void) => {
  sideListeners.add(listener);
  return () => {
    sideListeners.delete(listener);
  };
};

/** True while the pointer is at a side edge, or on the chrome that edge opens. */
export const useIsPointerNearSideChrome = () =>
  useSyncExternalStore(
    subscribeNearSide,
    () => isNearSide,
    () => false,
  );

/** How long what has just happened keeps the chrome out. */
const stillnessFor = (event: Event | undefined): number =>
  isAppFullScreen() || event?.type === 'keydown'
    ? CHROME_IDLE_MS
    : PANE_IDLE_MS;

const handleActivity = (event?: Event) => {
  // Before every early return below: the side tabs answer the pointer's
  // position and nothing else, so they must be updated on a move that the
  // horizontal chrome ignores — including a move made while the chrome is
  // already idle, which is the state they are meant to appear out of.
  if (event?.type === 'pointermove') {
    const { clientX, clientY } = event as PointerEvent;
    pointerAt = { x: clientX, y: clientY };
    sidePointerTarget = sideChromeOf(event.target);
    setNearSide(isInSideWakeZone(event as PointerEvent));
  }
  if (event?.type === 'keydown') {
    isKeyboardInput = true;
  } else if (event?.type === 'pointerdown' || event?.type === 'pointermove') {
    isKeyboardInput = false;
  }
  if (event?.type === 'pointerdown' && !isTopChrome(event.target)) {
    return;
  }
  const wasOnRow = topPointerRow !== null;
  if (event?.type === 'pointermove' || event?.type === 'pointerdown') {
    topPointerRow = topChromeOf(event.target);
  }
  // Using a page's options row keeps the row, and whatever else is out,
  // where it is. The row is only out with the rest of the chrome, so nothing
  // arrives here that was not already on screen, and a pointer on one of the
  // row's controls is never at the top edge, however close the row stands to
  // it, so reaching a button never moves it.
  if (isUsingTopChrome()) {
    setIdle(false);
    startIdleClock(stillnessFor(event));
    return;
  }
  let isInBottomSurface = false;
  let bottomSurfaceHoldsOpen = false;
  if (event?.type === 'pointermove') {
    const move = event as PointerEvent;
    isInBottomSurface = isInBottomChromeSurface(move);
    // A protected editor surface may HOLD a bar that is already out, but it
    // must never reveal one itself. Treating the whole panel as a wake zone
    // made a pointer in the middle of the screen summon the transport —
    // exactly the opposite of the ten-pixel wake target. Full screen only,
    // where the bar floats: docked under a pane it pushes nothing, and a hand
    // resting on it there would keep the graph's strip up for good.
    bottomSurfaceHoldsOpen = isInBottomSurface && !isIdle && isAppFullScreen();
  }
  // Keys and the wheel are deliberate by nature and wake it at once. The
  // pointer has to be where the chrome is — see `isInWakeZone`.
  if (
    isIdle &&
    event?.type === 'pointermove' &&
    !isInWakeZone(event as PointerEvent) &&
    !isOverToolbar(event as PointerEvent)
  ) {
    // A side edge reached while the chrome is already away is the ordinary
    // way to summon a drawer tab, and it must not bring the two bars back
    // with it. It does need the clock, though: with nothing running, a
    // pointer that reached the edge and then left the display altogether
    // sends no further moves, and the handle stays lit over an unattended
    // picture for good. Resting ON the tab holds it — see `sidePointerTarget`.
    if (isNearSide) {
      startIdleClock();
    }
    return;
  }
  // Once revealed, the bar and every panel it pushes behave as one continuous
  // target. No idle clock runs while the pointer is inside that target. A
  // surface reached while the bar was hidden is ordinary mid-screen movement
  // and has already returned through the wake-zone guard above.
  if (bottomSurfaceHoldsOpen) {
    setIdle(false);
    clearTimer();
    return;
  }
  // MOVING THE POINTER WAKES IT, HOWEVER IT WENT AWAY.
  //
  // A dismissal used to return here, so a toolbar put away by a click on the
  // drawing stayed away until another click asked for it back. But a click on
  // the plot is also how you drag a band, so the controls vanished during
  // ordinary editing and then ignored every attempt to bring them back by
  // reaching for them. A toolbar that cannot be summoned by moving towards it
  // reads as broken, whatever the reason — so there is no dismissed state
  // left to consult here, only the clock.
  //
  // Held open: present, and no clock running to take it away again.
  if (isKeptUp()) {
    setIdle(false);
    clearTimer();
    return;
  }
  // In a pane, a move somewhere else is somebody getting on with the page: the
  // clock that began as the pointer left the row runs on. It begins there, a
  // second long, even where a key had left a longer one running.
  if (
    event?.type === 'pointermove' &&
    !isIdle &&
    idleFrame !== undefined &&
    !isAppFullScreen() &&
    !isInWakeZone(event as PointerEvent) &&
    !isOverToolbar(event as PointerEvent)
  ) {
    if (wasOnRow) {
      startIdleClock(PANE_IDLE_MS);
    }
    return;
  }
  setIdle(false);
  startIdleClock(stillnessFor(event));
};

/**
 * Out of the window altogether, no move says the pointer has left the row, and
 * the row is still there to hold on to: a pointer flicked off the window from
 * the bar kept it up for good. A finger lifting is not a pointer gone, there
 * being nothing it could have hovered.
 */
const handlePointerGone = (event?: Event) => {
  if ((event as PointerEvent | undefined)?.pointerType === 'touch') {
    return;
  }
  topPointerRow = null;
  sidePointerTarget = null;
  pointerAt = null;
};

/**
 * Keep the chrome on screen regardless, while something needs it there.
 *
 * Releasing restarts the clock as though the pointer had just moved, so the
 * toolbar does not vanish the instant a panel is closed — the thing that was
 * holding it open going away is not the same as somebody walking off.
 */
export const setChromeHeld = (next: boolean, holder = 'panel') => {
  const wasHeld = isKeptUp();
  if (next) {
    holders.add(holder);
  } else {
    holders.delete(holder);
  }
  if (isKeptUp() === wasHeld) {
    return;
  }
  if (next) {
    // A hold outranks the clock: whatever faded out is needed on screen now.
    clearTimer();
    setIdle(false);
    return;
  }
  handleActivity();
};

/**
 * Put the chrome away now, if it is out.
 *
 * Bound to a click on the drawing. Waiting out the timer is the right answer
 * for a person who has simply stopped moving, and a strange thing to ask of
 * one who has just said what they want. It brings nothing back: the chrome
 * comes from the window's edges (Ivan, 2026-11-16: "don't make both open at
 * the same time on a click").
 *
 * Full screen only, as both callers say: in a pane a click on the plot is
 * editing, and the strip there is not the frame of a picture.
 */
export const toggleChromeNow = () => {
  if (!isWatching || isKeptUp() || isIdle || !isAppFullScreen()) {
    return;
  }
  clearTimer();
  setIdle(true);
};

/**
 * Bring hidden chrome back without giving the caller toggle semantics.
 *
 * The graph uses a click on its drawing as an explicit show/hide toggle. The
 * Karaoke stage has clickable lyrics and pitch controls, so a click there must
 * only reveal the floating actions and then continue to its original target.
 */
export const revealChromeNow = () => {
  if (!isWatching) {
    return;
  }
  handleActivity();
};

/**
 * Start or stop watching, from whichever component knows the mode.
 *
 * Stopping puts the chrome back rather than leaving it wherever the timer had
 * got to. Coming out of full screen with the controls still faded — and no
 * pointer movement yet to bring them back — is a workspace that looks broken
 * for as long as somebody sits still in it.
 */
export const watchChromeIdle = (next: boolean) => {
  if (next === isWatching) {
    return;
  }
  isWatching = next;

  if (next) {
    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true }),
    );
    document.documentElement.addEventListener(
      'pointerleave',
      handlePointerGone,
    );
    // Started as present, and on the clock. Entering the mode is itself a
    // gesture, and the chrome vanishing the instant it opens would look like it
    // had failed to draw.
    handleActivity();
    return;
  }

  ACTIVITY_EVENTS.forEach((event) =>
    window.removeEventListener(event, handleActivity),
  );
  document.documentElement.removeEventListener(
    'pointerleave',
    handlePointerGone,
  );
  clearTimer();
  setNearSide(false);
  // A dismissal belongs to the mode it was made in. Carrying it out would mean
  // the next time this mode opened, the toolbar was already hidden and no
  // amount of moving the mouse would explain why. A hold is dropped for the
  // same reason: whatever was asking for it is gone with the mode.
  holders.clear();
  isKeyboardInput = false;
  handlePointerGone();
  setIdle(false);
};

/** Whether the chrome should be out of the way. Always false when not watching. */
export const useIsChromeIdle = () =>
  useSyncExternalStore(
    subscribe,
    () => isIdle,
    () => false,
  );
