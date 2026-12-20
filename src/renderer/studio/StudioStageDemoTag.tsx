/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';

/**
 * "Playing to the demo song", first on the stage's plate while nothing plays
 * and the scene moves to the song nobody hears (`StudioStageSound`): the
 * music's glyph with the Gallery's live light on its corner. Nothing shown
 * while music plays, which is what the scene then moves to.
 *
 * A tag, not a button: the press that used to stand here swapped the music
 * for Calm, which was a desktop background's way to move, and went with them
 * (Ivan, 2026-12-04). On a small stage the words fold away with the plate's
 * others and the glyph stays; the whole of them is its tooltip.
 *
 * The tag is its own live region and stays mounted while empty, so the words
 * are announced when they arrive: a region that appears already holding them
 * is not. Empty, it takes no room on the plate (`StudioStage.scss`).
 */
export default function StudioStageDemoTag({ demo }: { demo: boolean }) {
  const { t } = useTranslation();
  const label = t('studio.stage.demoSong');
  return (
    <span
      className="studio-stage-demo"
      title={demo ? label : undefined}
      aria-live="polite"
    >
      {demo && (
        <>
          <span className="studio-stage-demo__live">
            <Glyph name="music" />
            <span className="studio-stage__demo-dot" aria-hidden="true" />
          </span>
          <span className="studio-stage-demo__label">{label}</span>
        </>
      )}
    </span>
  );
}
