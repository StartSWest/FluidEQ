/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The side bar fits every window it is made for, and a worn theme's panes
 * show no rounder corner than their frame and no scrollbar at rest (Ivan,
 * 2026-12-16: the Output meters "cut by the play bar"; "watch on themes for
 * scroller and overflows this cannot happen"; "that rounded corner ... should
 * be square"). Measured in the harness: with the play bar the strip came
 * 30-112px short under 900px of window, with every theme and with none, and
 * 37px short in the 928 of a 2K screen at 150% (2026-12-22).
 *
 * jsdom lays nothing out, so the sheets are held by their compiled shape:
 * the window-height steps, what each takes off, and the meter's floor equal
 * to what it holds.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const strip = styleRules(compileStylesheet('SideBarSmallScreen.scss'));
// The sheet's own rules: the colour tokens it reads bring the app's shared
// animations with them, whose steps are not rules of the window.
const theme = styleRules(compileStylesheet('ThemeScrollCorners.scss')).filter(
  (rule) => !rule.within.some((w) => w.includes('@keyframes')),
);

/** A 2K screen's height at 150%, a laptop's, and the shortest window's. */
const SCALED_2K = 960;
const LAPTOP = 900;
const SHORT = 760;

const px = (value: string | undefined) => Number.parseFloat(value ?? 'NaN');
const at = (height: number, selector: string) =>
  strip.filter(
    (rule) =>
      rule.within.some((w) => w.includes(`max-height: ${height}px`)) &&
      rule.selectors.some((s) => s.endsWith(selector)),
  );
// The last word, as the browser takes it: each step lays the laptop's set
// down first and then writes over part of it.
const value = (height: number, selector: string, name: string) =>
  at(height, selector)
    .map((rule) => rule.declarations.get(name))
    .filter((v) => v !== undefined)
    .pop();

// The meter's name and its reading, wrapped under it in the strip, on the
// short steps' tighter leading: measured.
const HEAD = 33;

describe('the side bar in a short window', () => {
  it('has a step under a 2K screen’s height at 150% and one under the shortest window', () => {
    // Positive control: the screen's own step is still there.
    expect(
      strip.some((rule) =>
        rule.selectors.some((s) => s.startsWith(':root[data-small-screen] ')),
      ),
    ).toBe(true);
    expect(at(SCALED_2K, '.side-bar__well').length).toBeGreaterThan(0);
    expect(at(SHORT, '.side-bar__power-button').length).toBeGreaterThan(0);
  });

  it('takes the first step in the 928 of a maximised 2K window at 150%, not in a Full HD one', () => {
    expect(SCALED_2K).toBeGreaterThanOrEqual(928);
    expect(SCALED_2K).toBeLessThan(1032);
  });

  it('outranks the small screen’s rules, which carry an attribute more', () => {
    [SCALED_2K, SHORT].forEach((height) =>
      at(height, '.side-bar__meter').forEach((rule) => {
        expect(rule.selectors).toContain(':root .side-bar__meter');
        expect(rule.selectors).toContain(
          ':root[data-small-screen] .side-bar__meter',
        );
      }),
    );
  });

  it('floors the meter at exactly what it holds, never under its scale', () => {
    [SCALED_2K, SHORT].forEach((height) => {
      const meter = px(value(height, '.side-bar__meter', 'min-height'));
      const gap = px(value(height, '.side-bar__meter', 'gap'));
      // Under 760 both steps hold, so the well's floor is the nearer
      // step's, or the laptop step's where the nearer sets none.
      const well = px(
        value(height, '.side-bar__well', 'min-height') ??
          value(SCALED_2K, '.side-bar__well', 'min-height'),
      );
      expect(meter).toBe(HEAD + gap + well);
      // 0, -6 and -12 stand a tenth of the well apart: under 110 they touch.
      expect(well).toBeGreaterThanOrEqual(110);
    });
  });

  it('takes the air before the controls, and keeps every control', () => {
    expect(px(value(SCALED_2K, '.side-bar__rule', 'margin'))).toBe(7);
    expect(px(value(LAPTOP, '.side-bar__rule', 'margin'))).toBe(3);
    // Long languages' names on two lines, on a tighter leading.
    expect(value(SCALED_2K, '.side-bar', 'line-height')).toBe('1.15');
    // The dials come down a step under the shortest height, and only there.
    expect(value(SCALED_2K, '.side-bar__preamp .knob', 'width')).toBe('64px');
    expect(value(SHORT, '.side-bar__preamp .knob', 'width')).toBe('48px');
    expect(value(SHORT, '.side-bar__punch .knob', 'width')).toBe('36px');
    strip.forEach((rule) =>
      expect([...rule.declarations.keys()]).not.toContain('display'),
    );
  });
});

describe('a worn theme’s corners and scrollbars', () => {
  it('waits on a worn frame for every rule', () => {
    expect(theme.length).toBeGreaterThan(2);
    theme.forEach((rule) =>
      rule.selectors.forEach((s) =>
        expect(s.startsWith(':root[data-theme-frame]')).toBe(true),
      ),
    );
  });

  it('keeps a card no rounder than its frame', () => {
    const card = theme.find((rule) =>
      rule.selectors.some((s) => s.endsWith('.sidebar-section')),
    );
    expect(card?.declarations.get('border-radius')).toMatch(
      /^min\(.*var\(--frame-radius/,
    );
  });

  it('shows no scrollbar at rest on the strip or the sound panel', () => {
    const rest = theme.find((rule) =>
      rule.selectors.some((s) =>
        s.endsWith('.right-content__scroll::-webkit-scrollbar-thumb'),
      ),
    );
    expect(rest?.declarations.get('background-color')).toBe('transparent');
    expect(
      rest?.selectors.some((s) =>
        s.endsWith('.app-workspace > .side-bar::-webkit-scrollbar-thumb'),
      ),
    ).toBe(true);
    // Its gutter is not touched, so nothing moves when the bar comes up.
    theme.forEach((rule) => {
      expect(rule.declarations.has('scrollbar-width')).toBe(false);
      expect(rule.declarations.has('scrollbar-gutter')).toBe(false);
    });
  });
});
