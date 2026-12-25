/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TKnobDesign } from '../../utils/knobDesign';
import KnobDrawing, { knobClassOf } from '../../widgets/KnobDrawing';
import '../../styles/Knob.scss';
import '../../styles/ControlsArt.scss';

/** A dial's rest and its two ends, as a bipolar dial marks them. */
const DETENTS = [0, 50, 100] as const;

interface IKnobArtProps {
  design: TKnobDesign;
  /** Where the dial stands, 0 to 100. */
  progress: number;
}

/**
 * A dial as the window's menu shows the one worn (`WornLooksSection`): the
 * app's own knob or a Store pack's (`KnobDrawing`), standing on a value grown from its middle
 * as a gain's is. A picture, not a control: the wrapper is the knob's, so
 * the drawing's own answer to the pointer shows, and nothing here can be
 * turned.
 */
const KnobArt = ({ design, progress }: IKnobArtProps) => (
  <span className={`knob ${knobClassOf(design)} knob-art`} aria-hidden="true">
    <KnobDrawing
      design={design}
      progress={progress}
      arcStart={Math.min(progress, 50)}
      arcLength={Math.abs(progress - 50)}
      showsArc
      detents={DETENTS}
    />
  </span>
);

export default KnobArt;
