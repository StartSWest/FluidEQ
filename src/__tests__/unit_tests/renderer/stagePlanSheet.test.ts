/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a DSP skin's arrangement must hold against the page's own sheet
 * (`_dspPlan.scss`), each found by looking on 2026-12-22 with every other
 * check green: a trim came out oval, its page giving it the width of its name,
 * and a name on a small plate of its own was written in the panel's ink,
 * black on black.
 *
 * The node environment, because Sass cannot read files under jsdom's.
 */

import { compile } from 'sass';
import path from 'path';

const STYLES_DIR = path.join(__dirname, '..', '..', '..', 'renderer', 'styles');
const { css } = compile(path.join(STYLES_DIR, 'Dsp.scss'), {
  loadPaths: [STYLES_DIR],
  quietDeps: true,
});

/** The declarations of the first arranged rule whose selector ends so. */
const planned = (end: string, also = '') =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(
    ([, selector]) =>
      selector.includes('[data-plan]') &&
      selector.includes(also) &&
      selector.trim().endsWith(end),
  )?.[2] ?? '';

describe('A stage a skin arranges', () => {
  it('holds a dial to its face on both sides, whatever its place is', () => {
    const face = planned('.labelled-knob .knob:not(.knob--track)');
    expect(face).toContain('max-width: var(--face)');
    expect(face).toContain('height: var(--face)');
  });

  it('writes a name on a tab in the tab’s ink', () => {
    expect(
      planned(':is(.dsp-band-title, .dsp-dynamics-band__name)', 'tab'),
    ).toContain('color: var(--stage-head-ink)');
  });
});
