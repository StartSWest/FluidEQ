/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef, useState } from 'react';
import {
  OutputCard,
  SoundPanelFrame,
} from '../../../help/live/soundPanelFigures';
import useTourFrames from '../useTourFrames';

/** How long the headset's own effects stay on, and then off. */
const SWITCH_SECONDS = 3.2;
/**
 * The spatial sound formats the headset is set to in turn, by Windows' own
 * identifiers: the card names each the way Windows does.
 */
const FORMATS = ['WindowsSonic', 'DolbyAtmosForHeadphones', 'DTSHeadphoneX'];

/**
 * The sound panel's Output card on a made-up headset (`OutputCard`, the
 * guide's own drawing of it): the headset's maker's effects switched off and
 * on again, their lights going out with the switch, and Windows' spatial
 * sound on it named format by format, as the card follows a change Windows
 * makes. Nothing in it asks Windows anything.
 */
export default function OutputLive() {
  const [phase, setPhase] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / SWITCH_SECONDS);
      setPhase((before) => (before === next ? before : next));
    },
    // Off, with the format Windows names second: the switch's own word.
    { fps: 4, still: SWITCH_SECONDS * 1.5 },
  );
  const format = FORMATS[Math.floor(phase / 2) % FORMATS.length];
  // The panel scrolled to the card's foot, as a listener reading its own
  // effects would have it: the whole card is taller than the slide's column
  // holds at a size its words can be read at.
  const panelRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const card = panel?.querySelector('.device-profiles');
    if (!panel || !card) {
      return;
    }
    // Read in the drawing's own pixels, whatever zoom the figure draws at.
    const box = panel.getBoundingClientRect();
    const scale = panel.offsetHeight > 0 ? box.height / panel.offsetHeight : 1;
    const foot = (card.getBoundingClientRect().bottom - box.top) / scale;
    panel.scrollTop = Math.max(0, panel.scrollTop + foot - panel.clientHeight);
  });
  return (
    <div ref={panelRef} className="tour-live27-output">
      <SoundPanelFrame>
        <OutputCard ownOn={phase % 2 === 0} spatial={format} />
      </SoundPanelFrame>
    </div>
  );
}
