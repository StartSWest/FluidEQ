/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import CoverFlow, { type ICoverFlowItem } from './CoverFlow';

/**
 * A parade of what is new: its words, and its pieces in a cover flow beside
 * them, on the window's own card (Featured's for a member, each shelf's and
 * the Scenes gallery's; Ivan, 2026-12-17: "show me destacados on each page").
 * The front piece opens its page.
 *
 * Its size is the flow's from the first frame: with no pieces yet the stage
 * stands empty at its own height, so nothing moves when they come.
 */
export default function ParadeBand({
  titleId,
  eyebrow,
  title,
  body,
  items,
  onOpen,
  keys,
}: {
  /** The id the title is given, which names the band for screen readers. */
  titleId: string;
  /** What the pieces are, over the title; "New" on every parade but the most liked. */
  eyebrow?: string;
  title: string;
  body: string;
  items: ICoverFlowItem[];
  onOpen: (id: string) => void;
  /** The ways on from it, under its words; none on a shelf. */
  keys?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section
      className="themes-band themes-band--flow themes-band--parade"
      aria-labelledby={titleId}
    >
      <div className="themes-band__words">
        <span className="themes-band__eyebrow">
          {eyebrow ?? t('lookStore.new')}
        </span>
        <h3 id={titleId} className="themes-band__title">
          {title}
        </h3>
        <p className="themes-band__body">{body}</p>
        {keys !== undefined && <div className="themes-band__keys">{keys}</div>}
      </div>
      <CoverFlow
        items={items}
        onOpen={onOpen}
        previousLabel={t('lookStore.parade.previous')}
        nextLabel={t('lookStore.parade.next')}
      />
    </section>
  );
}
