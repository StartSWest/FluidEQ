/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import LookDesigner from '../components/LookDesigner';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { LOOK_BAR_EXIT, LOOK_BAR_GAP, useLookBar } from './lookBar';
import useLookBarFrame, { LOOK_BAR_MIN_HEIGHT } from './lookBarFrame';

/**
 * A style's Edit look, one panel with the graph's bar as a scene's is
 * (`SceneLookMenu`; Ivan, 2026-12-11: "move the edit look pane for standard
 * viz to same pane as the viz so it shows in the bar instead of on that
 * corner and is wider too like the bar"). It stood in the graph card's right
 * corner, 252px wide, over the high end of the plot.
 *
 * It stays open while the plot is pressed, as it did in the corner: what it
 * changes is judged on the drawing, and a band may be moved meanwhile. Its ×,
 * its button and Escape shut it. It holds an unsaved draft, which goes with it.
 */
export default function StyleLookMenu({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const bar = useLookBar();
  const frame = useLookBarFrame(isOpen);
  if (!bar) {
    return null;
  }
  return (
    <AnchoredMenu
      anchor={bar.editor.anchor}
      isOpen={isOpen}
      className={`look-designer-menu ${bar.editor.className}`}
      // The designer inside is the dialog, with its own name.
      role="none"
      align="center"
      frame={frame}
      frameGap={LOOK_BAR_GAP}
      minFrameHeight={LOOK_BAR_MIN_HEIGHT}
      fitFrame
      onPlace={bar.editor.onPlace}
      exitName={LOOK_BAR_EXIT}
      style={bar.editor.style}
    >
      <LookDesigner onClose={onClose} />
    </AnchoredMenu>
  );
}
