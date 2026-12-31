/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';

/**
 * Where the line comes to rest: past the far edge, the dressed window whole.
 * It rested part of the way, and could not be taken past 8%, so the column at
 * the left, where a theme shows most of itself, was never seen dressed.
 */
const LINE_AT = 0;
/**
 * The line leans, so at an edge its middle alone is out: over the last of the
 * way to it, it also goes the rest of its lean, and no corner of the other
 * window is left. Between the two it stays under the pointer.
 */
const NEAR = 8;
const beyondOf = (at: number) => {
  if (at < NEAR) {
    return (at - NEAR) / NEAR;
  }
  return at > 100 - NEAR ? (at - 100 + NEAR) / NEAR : 0;
};
/** Room for a window's own name: with less of it in view, its name goes. */
const NAMED = 14;

/**
 * TWO WINDOWS, ONE OVER THE OTHER, AND A SLANTED LINE BETWEEN THEM. As it
 * opens the line crosses the window they have from side to side, so what is
 * seen is their own window being dressed, whole; then the line is theirs to
 * bring back, with the mouse or the arrows. At an end half of its grip stays
 * in, which is what there is to catch.
 *
 * Only `transform` moves: the box that arrives is leaned and moved, and what it
 * holds is leaned and moved back by as much (`_themeSweep.scss` has why).
 */
export default function Curtain({
  under,
  underLabel,
  overLabel,
  children,
}: {
  /** The window as it is, or was. */
  under: string;
  underLabel: string;
  overLabel: string;
  /** The dressed one. */
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [at, setAt] = useState(LINE_AT);
  return (
    <div
      className="dress-curtain"
      style={{ '--at': at, '--beyond': beyondOf(at) } as CSSProperties}
    >
      <img
        className="worn-picture__whole is-window"
        src={under}
        alt={underLabel}
        draggable={false}
      />
      <div className="dress-curtain__edge">
        <div className="dress-curtain__still">{children}</div>
      </div>
      <span className="dress-curtain__line" aria-hidden="true" />
      <span className="dress-curtain__grip" aria-hidden="true">
        <svg viewBox="0 0 26 14">
          <path d="M7.5 1 1.5 7l6 6M18.5 1l6 6-6 6" />
        </svg>
      </span>
      <span
        className={`dress-curtain__tag${at < NAMED ? ' is-away' : ''}`}
        aria-hidden="true"
      >
        {underLabel}
      </span>
      <span
        className={`dress-curtain__tag dress-curtain__tag--over${
          at > 100 - NAMED ? ' is-away' : ''
        }`}
        aria-hidden="true"
      >
        {overLabel}
      </span>
      {/* Laid over the whole picture: a press anywhere along it brings the
          line there, a drag carries it, and the arrows move it. */}
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={at}
        aria-label={t('dress.over.compare')}
        onChange={(event) => setAt(Number(event.target.value))}
      />
    </div>
  );
}
