/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';

/** Where the line comes to rest: more of the dressed window than of theirs. */
const LINE_AT = 44;
/** Never quite to an edge, where the line and its grip could not be caught. */
const ENDS = { min: 8, max: 92 };

/**
 * TWO WINDOWS, ONE OVER THE OTHER, AND A SLANTED LINE BETWEEN THEM. As it
 * opens the line crosses the window they have and stops part of the way, so
 * what is seen first is their own window being dressed; then it is theirs to
 * move, with the mouse or the arrows.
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
    <div className="dress-curtain" style={{ '--at': at } as CSSProperties}>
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
      <span className="dress-curtain__tag" aria-hidden="true">
        {underLabel}
      </span>
      <span
        className="dress-curtain__tag dress-curtain__tag--over"
        aria-hidden="true"
      >
        {overLabel}
      </span>
      {/* Laid over the whole picture: a press anywhere along it brings the
          line there, a drag carries it, and the arrows move it. */}
      <input
        type="range"
        min={ENDS.min}
        max={ENDS.max}
        step={0.5}
        value={at}
        aria-label={t('dress.over.compare')}
        onChange={(event) => setAt(Number(event.target.value))}
      />
    </div>
  );
}
