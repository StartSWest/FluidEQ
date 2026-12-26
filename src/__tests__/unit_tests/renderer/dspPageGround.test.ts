/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The DSP page stands on what every other page stands on (Ivan, 2026-12-16,
 * Synthwave and Paper studio: "is not the theme is dsp page bg", "some themes
 * not good that bg color is not right"). Two faults painted it apart:
 * - the plate under the rack's page had no face, and with its card cleared
 *   for the plate the window's raw ground showed - Synthwave's grid, Paper
 *   studio's flat tan - where Gaming Lab's and Mic's cards lay the section's
 *   face;
 * - two rules of the DSP controls' theme were written after a list of three
 *   selectors, so they joined only the last, and the first two matched the
 *   rack and the Gaming and Mic stages themselves: under a capsule theme on
 *   a light window the whole rack filled with the accent.
 * And a bypassed stage was dimmed twice, its picture at 0.45 of 0.45.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const themeFrame = styleRules(compileStylesheet('ThemeFrame.scss'));
const app = styleRules(compileStylesheet('App.scss'));
const controls = styleRules(compileStylesheet('ThemeDspControls.scss'));
const screens = styleRules(compileStylesheet('_dspStageScreens.scss'));

describe('the DSP page’s ground under a theme', () => {
  it('lays the face the other pages’ cards lay, not the raw ground', () => {
    const rack = themeFrame.find(
      (rule) =>
        rule.declarations.has('background') &&
        rule.selectors.some(
          (selector) =>
            selector.includes('workspace-tab-panel--dsp') &&
            selector.endsWith('::before'),
        ),
    );
    const pages = app.find(
      (rule) =>
        rule.declarations.has('background') &&
        rule.selectors.includes('.workspace-tab-panel--games'),
    );
    // Positive controls: both faces are found, and the pages' is a colour.
    expect(rack).toBeDefined();
    expect(pages).toBeDefined();
    const face = pages?.declarations.get('background') ?? '';
    expect(face).not.toMatch(/^(none|transparent)$/);
    expect(rack?.declarations.get('background')).toBe(face);
    // A theme whose cards stand whole blends its material into both alike.
    const blend = pages?.declarations.get('background-blend-mode');
    expect(blend).toBeDefined();
    expect(rack?.declarations.get('background-blend-mode')).toBe(blend);
  });
});

describe('the DSP controls’ theme', () => {
  // The places it dresses (`$here`, `$inside` in the sheet): a rule may
  // dress what is in them, never fill one of them itself.
  const CONTAINERS = [
    ':is(.dsp-studio, .gaming-lab .dsp-stage, .mic-page .dsp-stage)',
    ':is(.dsp-studio, .gaming-lab, .mic-page) .dsp-stage > .dsp-card',
  ];
  const fillsAContainer = (
    selector: string,
    declarations: Map<string, string>,
  ) =>
    CONTAINERS.some((container) => selector.endsWith(container)) &&
    (declarations.has('background') || declarations.has('background-color'));

  it('fills none of the places it dresses, only what is in them', () => {
    const offenders = controls.flatMap((rule) =>
      rule.selectors.filter((selector) =>
        fillsAContainer(selector, rule.declarations),
      ),
    );
    expect(offenders).toEqual([]);
  });

  it('finds what it should (the control)', () => {
    // The sheet does dress what is inside the places, with backgrounds.
    expect(
      controls.some((rule) =>
        rule.selectors.some(
          (selector) =>
            selector.includes(CONTAINERS[0]) &&
            selector.includes('.dsp-phase-mode.is-selected') &&
            rule.declarations.has('background'),
        ),
      ),
    ).toBe(true);
    // And the check catches the slip it was written for.
    expect(
      fillsAContainer(
        `:root[data-frame-tabs="capsule"] ${CONTAINERS[0]}`,
        new Map([['background', 'var(--accent)']]),
      ),
    ).toBe(true);
  });
});

describe('a bypassed stage', () => {
  it('is dimmed once: its switched-off picture is not dimmed again inside it', () => {
    const undim = screens.find(
      (rule) =>
        rule.declarations.get('opacity') === '1' &&
        rule.selectors.some(
          (selector) =>
            selector.includes('.dsp-stage.is-disabled') &&
            selector.includes('.is-off > *'),
        ),
    );
    // The control: the picture's own dim is still there for a stage that is
    // only off, not bypassed with the chain.
    const dim = screens.find(
      (rule) =>
        rule.declarations.has('opacity') &&
        rule.declarations.get('opacity') !== '1' &&
        rule.selectors.some((selector) => selector.endsWith('.is-off > *')),
    );
    expect(undim).toBeDefined();
    expect(dim).toBeDefined();
  });
});
