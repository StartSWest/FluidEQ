/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What floats wears a worn theme's frame (Ivan, 2026-12-16, the main menu
 * open under Bauhaus, a soft rounded card over a window of square panes:
 * "we need all menus and dropdowns and modals to also follow the same
 * border style as the themes"). The menus, the tips, the dialogs and the
 * notices take the panes' corner, rim and plate ground from properties a
 * worn frame sets, and the window's own where it sets none. jsdom paints
 * nothing: the rules as compiled are what is held.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const rulesOf = (sheet: string) => styleRules(compileStylesheet(sheet));
const valueOf = (rules: IRule[], selector: string, property: string) =>
  rules
    .filter((rule) => rule.selectors.includes(selector))
    .map((rule) => rule.declarations.get(property))
    .filter(Boolean);

describe('the frame a theme gives what floats', () => {
  // What a theme hangs on the window comes with this sheet, before its own
  // rules (`@use`), and is held by `dialogOrnaments.test.tsx`.
  const hung = rulesOf('ThemeOrnaments.scss');
  const whole = rulesOf('ThemeFloats.scss');
  const floats = whole.slice(hung.length);

  it('comes after what a theme hangs on the window, which it carries whole', () => {
    expect(hung.length).toBeGreaterThan(0);
    expect(whole.slice(0, hung.length).map((rule) => rule.selectors)).toEqual(
      hung.map((rule) => rule.selectors),
    );
  });

  it('is set only under a worn frame: with no theme nothing changes', () => {
    expect(floats.length).toBeGreaterThan(0);
    floats.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector.startsWith(':root[data-theme-frame]')).toBe(true),
      ),
    );
  });

  it('names the frame’s own tokens, so a theme that leaves one out leaves the surface’s own', () => {
    const root = ':root[data-theme-frame]';
    expect(valueOf(floats, root, '--float-radius')).toEqual([
      'var(--frame-radius)',
    ]);
    expect(valueOf(floats, root, '--float-edge')).toEqual(['var(--pane-rim)']);
    expect(valueOf(floats, root, '--float-bevel')).toEqual([
      'var(--pane-rim-inner)',
    ]);
    // The plate's ground, opaque: its own colour last.
    const ground = valueOf(floats, root, '--float-ground')[0] ?? '';
    expect(ground).toContain('var(--plate-skin');
    expect(ground.trim().endsWith('var(--plate-base)')).toBe(true);
    // A menu's or a dialog's face, with the theme's fittings where it has
    // them; a tip's ground has none.
    expect(valueOf(floats, root, '--float-face')).toEqual([
      'var(--float-ground)',
    ]);
    const fitted =
      valueOf(floats, `${root}[data-frame-fitting]`, '--float-face')[0] ?? '';
    expect(fitted.match(/var\(--frame-fitting\)/g)).toHaveLength(4);
    expect(fitted.trim().endsWith('var(--float-ground)')).toBe(true);
  });
});

// Blueprint's Auto EQ menu had its tape at the top alone: the row held on its
// bottom edge stood over both lower corners in the window's plain floor
// (Ivan, 2026-12-25).
describe('a row held on a floating panel’s bottom edge', () => {
  /** Each layer's place, its corner kept: what a face draws at its foot. */
  const lower = (face: string) =>
    face.match(/(?:left|right) \S+ bottom|(?:0|100%) 100%/g) ?? [];

  it('stands in Auto EQ’s menu on the panel’s own foot', () => {
    const [foot] = valueOf(
      rulesOf('EqAutoPanel.scss'),
      '.eq-auto-panel__foot',
      'background',
    );
    expect(foot).toMatch(/^var\(--float-foot, /);
  });

  it.each(['ThemeFloats.scss', 'ThemeSheet.scss', 'SheetDraughtsman.scss'])(
    'has the lower corners of every face %s gives, and its ground',
    (sheet) => {
      const faces = rulesOf(sheet).filter((rule) =>
        rule.declarations.has('--float-face'),
      );
      expect(faces.length).toBeGreaterThan(0);
      faces.forEach((rule) => {
        const face = rule.declarations.get('--float-face') ?? '';
        const foot = rule.declarations.get('--float-foot') ?? '';
        expect(foot.trim().endsWith('var(--float-ground)')).toBe(true);
        expect(lower(foot)).toEqual(lower(face));
      });
    },
  );

  it('finds the corners where a theme draws them', () => {
    const drawn = rulesOf('SheetDraughtsman.scss').map((rule) =>
      lower(rule.declarations.get('--float-foot') ?? ''),
    );
    expect(drawn.some((corners) => corners.length === 2)).toBe(true);
  });
});

describe('the surfaces that float, reading it', () => {
  it('the main menu: its corner, edge, face and inner line, each falling back to its own', () => {
    const app = rulesOf('App.scss');
    const menu = '.workspace-header__menu';
    expect(valueOf(app, menu, 'border-radius')).toContain(
      'var(--float-radius, min(8px, var(--theme-corner, 8px)))',
    );
    expect(valueOf(app, menu, 'border')[0]).toMatch(
      /^1px solid var\(--float-edge, var\(--menu-edge, /,
    );
    expect(valueOf(app, menu, 'background')[0]).toMatch(/^var\(--float-face, /);
    expect(valueOf(app, menu, 'box-shadow')[0]).toMatch(
      /^var\(--float-bevel, /,
    );
  });

  it('every menu and dialog by role, whatever builds it', () => {
    const rainbow = rulesOf('Rainbow.scss');
    const byRole = rainbow.filter((rule) =>
      rule.selectors.some((selector) => selector.startsWith('html body :is(')),
    );
    const borders = byRole
      .map((rule) => rule.declarations.get('border'))
      .filter(Boolean);
    const corners = byRole
      .map((rule) => rule.declarations.get('border-radius'))
      .filter(Boolean);
    expect(borders.length).toBeGreaterThanOrEqual(2);
    borders.forEach((border) => expect(border).toContain('var(--float-edge, '));
    expect(corners.length).toBeGreaterThanOrEqual(2);
    corners.forEach((corner) =>
      expect(corner).toMatch(/^var\(--float-radius, /),
    );
  });

  it('a dialog: the theme’s corner, edge, face and inner line', () => {
    const frame = rulesOf('DialogFrame.scss');
    const dialog = '.dialog-frame';
    expect(valueOf(frame, dialog, 'border-radius')).toContain(
      'var(--float-radius, min(12px, var(--theme-corner, 12px)))',
    );
    expect(valueOf(frame, dialog, 'border')[0]).toMatch(
      /^1px solid var\(--float-edge, /,
    );
    expect(valueOf(frame, dialog, 'background')[0]).toMatch(
      /^var\(--float-face, /,
    );
    expect(valueOf(frame, dialog, 'box-shadow')[0]).toMatch(
      /^var\(--float-bevel, /,
    );
  });

  it('a tip: the theme’s edge and ground, and never a corner rounder than its own', () => {
    const tips = rulesOf('Tooltip.scss').filter((rule) =>
      (rule.declarations.get('border-radius') ?? '').startsWith('min('),
    );
    expect(tips.length).toBeGreaterThan(0);
    tips.forEach((rule) => {
      expect(rule.declarations.get('border-radius')).toMatch(
        /^min\(min\(\d+px, var\(--theme-corner, \d+px\)\), var\(--float-radius, min\(\d+px, var\(--theme-corner, \d+px\)\)\)\)$/,
      );
      expect(rule.declarations.get('background')).toMatch(
        /^var\(--float-ground, /,
      );
    });
  });
});
