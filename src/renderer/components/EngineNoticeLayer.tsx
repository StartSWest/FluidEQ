/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import holdFocusReturn from '../utils/focusReturn';
import '../styles/DialogFrame.scss';

/**
 * What can be pressed in a notice: real buttons, and the app's own `Button`,
 * which is a `div` with the button role.
 */
const PRESSABLE =
  "button:not(:disabled), [role='button']:not([aria-disabled='true'])";

interface IEngineNoticeLayerProps {
  /** What Escape does: the notice's own way of putting it off. */
  onEscape: () => void;
  /** One `CompactFrame`, modal, with the notice's answers in its actions. */
  children: ReactNode;
}

/**
 * Where the engine's notices are drawn: over the whole window, top centre,
 * on the scrim every question dims the window with.
 *
 * They used to be cards in the notices' stack at the bottom right, beside
 * the news, and they could be read as news and left there: an output the
 * engine is not on, an engine missing, broken or out of date, each meaning
 * the EQ is not reaching the sound. Ivan, 2026-12-11: "those are important
 * modals... user can't miss them, otherwise the engine won't work if user
 * ignores them". So each one stops the window until it is answered or put
 * off, as the restart dialog does.
 *
 * A press on the scrim does nothing: putting the notice off is one of its
 * own buttons, or Escape, never a stray click beside it.
 */
export default function EngineNoticeLayer({
  onEscape,
  children,
}: IEngineNoticeLayerProps) {
  const layer = useRef<HTMLDivElement>(null);

  // Focus lands on the answer the notice recommends, the last loud button
  // (`CompactFrame` puts the quiet answers first), and goes back to where
  // it was once the notice is answered.
  useEffect(() => {
    const giveFocusBack = holdFocusReturn();
    const buttons = Array.from(
      layer.current?.querySelectorAll<HTMLElement>(
        `.compact-frame__actions :is(${PRESSABLE})`,
      ) ?? [],
    );
    const loud = buttons.filter(
      (button) => !button.classList.contains('subtle'),
    );
    (loud[loud.length - 1] ?? buttons[buttons.length - 1])?.focus();
    return giveFocusBack;
  }, []);

  // Escape puts the notice off only when it is what the key was for: on the
  // window, so it hears the key after every dialog's own listener on the
  // document, and a dialog that has answered it (they all preventDefault)
  // closes alone.
  useEffect(() => {
    const onEscapeKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      onEscape();
    };
    window.addEventListener('keydown', onEscapeKey);
    return () => window.removeEventListener('keydown', onEscapeKey);
  }, [onEscape]);

  useEffect(() => {
    // Tab goes round the notice's own answers, never to the page under the
    // scrim. Only while focus is in this notice (or nowhere): the restart
    // dialog and Equalizer APO's dialog open over it from its own buttons,
    // and their Tab is theirs.
    const onTabKey = (event: KeyboardEvent) => {
      const root = layer.current;
      const { activeElement } = document;
      if (
        event.key !== 'Tab' ||
        !root ||
        (activeElement !== document.body && !root.contains(activeElement))
      ) {
        return;
      }
      const buttons = Array.from(root.querySelectorAll<HTMLElement>(PRESSABLE));
      event.preventDefault();
      event.stopPropagation();
      if (!buttons.length) {
        return;
      }
      const current = buttons.findIndex((button) => button === activeElement);
      const step = event.shiftKey ? -1 : 1;
      buttons[(current + step + buttons.length) % buttons.length]?.focus();
    };
    document.addEventListener('keydown', onTabKey, true);
    return () => document.removeEventListener('keydown', onTabKey, true);
  }, []);

  return createPortal(
    <div ref={layer} className="engine-notice-layer" role="presentation">
      {children}
    </div>,
    document.body,
  );
}
