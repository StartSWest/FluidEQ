/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The title bar's wave ends in the app's own corners (Ivan, 2026-09-26: "add
 * our border radius to the top wave wrapper too"), with still no fill and no
 * rim of its own (2026-09-25). The corners are the box's own radius with its
 * overflow hidden, which Chromium takes off a composited canvas as it draws
 * it; a clip path did the same with the canvas drawn apart and masked on
 * every frame (2026-12-23, the same corners to the pixel). jsdom lays nothing
 * out, so the rules are held as text; how they look was checked in the served
 * window.
 *
 * The node environment, because Sass resolves its browser build under jsdom's
 * export conditions and that one cannot read files.
 */

import { compile } from 'sass';
import path from 'path';

const STYLES_DIR = path.join(__dirname, '..', '..', '..', 'renderer', 'styles');

const { css } = compile(path.join(STYLES_DIR, 'WaveformVisualizer.scss'), {
  loadPaths: [STYLES_DIR],
  quietDeps: true,
});

/** The body of the first rule whose selector is exactly `selector`. */
const bodyOf = (selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) {
    return '';
  }
  const open = css.indexOf('{', at);
  return css.slice(open + 1, css.indexOf('}', open));
};

describe('the title bar wave', () => {
  it('clips its drawing to the app corners', () => {
    const stage = bodyOf('.waveform-visualizer__stage');
    expect(stage).toContain(
      'border-radius: min(8px, var(--theme-corner, 8px))',
    );
    expect(stage).toContain('overflow: hidden');
    expect(stage).not.toContain('clip-path');
  });

  it('keeps its corners and draws no edge and no fill', () => {
    // Flat (Ivan, 2026-11-16, the meter styles' mockup): the cards' edge it
    // wore from 2026-09-26 went with the rest of the box. The pixel stays,
    // transparent, so nothing inside moves and the focus ring has somewhere
    // to draw.
    const pane = bodyOf('.waveform-visualizer');
    expect(pane).toContain('border-radius: min(8px, var(--theme-corner, 8px))');
    expect(pane).toContain('background: transparent');
    expect(pane).toContain('border: 1px solid transparent');
  });
});
