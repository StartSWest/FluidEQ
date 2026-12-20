/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, useState, type ReactNode } from 'react';
import useChatPopover from '../studio/chat/useChatPopover';
import AnchoredMenu from '../widgets/AnchoredMenu';
import '../styles/SceneReviewMark.scss';

interface IReviewPeekProps {
  /** What the button says: "See why", "See the suggestion", a tag. */
  label: ReactNode;
  /** The button's look: the Studio's link after its sentence by default,
   * a row's tag in the maker's lists. */
  buttonClassName?: string;
  /** The panel's name to a screen reader. */
  panelLabel: string;
  /** What the panel says, in `scene-review-mark__body`'s parts. */
  children: ReactNode;
}

/**
 * A link after the Studio's sentence about the review, and the review's own
 * words behind it (Ivan, 2026-11-11: "they hover and see the reason"): on a
 * hover, on keyboard focus and on a press, the press keeping it open so the
 * words can be read at leisure and selected. What it says is the caller's:
 * a refusal's reason (`SceneReviewWhy`) or an approval's suggestion
 * (`SceneReviewSuggestion` in the Studio, `ReviewSuggestion` on a row).
 */
export default function ReviewPeek({
  label,
  panelLabel,
  buttonClassName = 'link-button studio-line__why',
  children,
}: IReviewPeekProps) {
  const pinned = useChatPopover();
  const [peeking, setPeeking] = useState(false);
  const panelId = useId();
  const isOpen = pinned.isOpen || peeking;
  return (
    <>
      <button
        ref={pinned.setAnchor}
        type="button"
        className={buttonClassName}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onPointerEnter={() => setPeeking(true)}
        onPointerLeave={() => setPeeking(false)}
        onFocus={() => setPeeking(true)}
        onBlur={() => setPeeking(false)}
        onClick={pinned.toggle}
      >
        {label}
      </button>
      <AnchoredMenu
        anchor={pinned.anchor}
        isOpen={isOpen}
        role="dialog"
        className="scene-review-mark__panel"
        ariaLabel={panelLabel}
        align="left"
      >
        <div id={panelId} className="scene-review-mark__body">
          {children}
        </div>
      </AnchoredMenu>
    </>
  );
}
