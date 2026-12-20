/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { runsOnLinux } from './platform';

/**
 * THE ON-SCREEN KEYBOARD FOR EVERY TEXT FIELD, ON LINUX. Windows and macOS
 * bring theirs up when a finger lands in a field. GNOME does it only for a
 * window that speaks Wayland's text-input, which FluidEQ's XWayland window
 * does not, so here the window says so itself: a field focused by a finger
 * or a pen asks for the keyboard, and leaving the field puts it away
 * (`main/linux/linuxTouchKeyboard.ts` carries it to Shell).
 *
 * Once for the whole window, on the events themselves, so no field has to
 * know about it and none is forgotten: the Store's search, a preset's name,
 * the chat, a dialog's field.
 */

/** The `<input>` types a keyboard writes in. */
const TYPED = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
]);

/** Whether `target` is somewhere typing goes. */
export const takesText = (target: unknown): target is HTMLElement => {
  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled;
  }
  if (target instanceof HTMLInputElement) {
    return TYPED.has(target.type) && !target.readOnly && !target.disabled;
  }
  return target instanceof HTMLElement && target.isContentEditable === true;
};

type TAsk = (shown: boolean) => void;

const askMain: TAsk = (shown) => {
  // Every optional link is deliberate: tests stub the bridge with a handful
  // of methods.
  window.electron?.ipcRenderer
    ?.setTouchKeyboard?.(shown)
    ?.catch(() => undefined);
};

/**
 * Follows the window's focus and asks for the keyboard. Returns what takes
 * the listeners off again. `ask` is the bridge's; the tests pass their own.
 */
export const followTouchKeyboard = (
  target: Window = window,
  ask: TAsk = askMain,
): (() => void) => {
  // What the last press was made with. A field focused from the keys or a
  // mouse has a keyboard in front of it already.
  let byHand = false;
  let shown = false;
  const show = (next: boolean) => {
    if (next !== shown) {
      shown = next;
      ask(next);
    }
  };
  const onDown = (event: PointerEvent) => {
    byHand = event.pointerType !== 'mouse';
  };
  const onFocusIn = (event: FocusEvent) => {
    show(byHand && takesText(event.target));
  };
  const onFocusOut = (event: FocusEvent) => {
    if (!takesText(event.relatedTarget)) {
      show(false);
    }
  };
  // A finger on the field the caret is already in: the keyboard was put
  // away with its own key, and nothing changed focus to bring it back.
  // Asked again whatever was asked last, since Shell closed it, not us.
  const onUp = (event: PointerEvent) => {
    const field = target.document.activeElement;
    if (
      event.pointerType !== 'mouse' &&
      takesText(field) &&
      event.target instanceof Node &&
      field.contains(event.target)
    ) {
      shown = true;
      ask(true);
    }
  };
  // Another window in front has its own say over the keyboard.
  const onBlur = () => show(false);
  const options = { capture: true, passive: true } as const;
  target.addEventListener('pointerdown', onDown, options);
  target.addEventListener('pointerup', onUp, options);
  target.addEventListener('focusin', onFocusIn);
  target.addEventListener('focusout', onFocusOut);
  target.addEventListener('blur', onBlur);
  return () => {
    target.removeEventListener('pointerdown', onDown, options);
    target.removeEventListener('pointerup', onUp, options);
    target.removeEventListener('focusin', onFocusIn);
    target.removeEventListener('focusout', onFocusOut);
    target.removeEventListener('blur', onBlur);
  };
};

/** Linux alone: everywhere else the system does this by itself. */
const installTouchKeyboard = () => {
  if (runsOnLinux()) {
    followTouchKeyboard();
  }
};

export default installTouchKeyboard;
