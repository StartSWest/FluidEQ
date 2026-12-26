/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme's open tab lends the keys that are lit. Christmas lights its tab
 * with a little white over the red bar, and as the face of Play and Update that
 * wash read as a key that cannot be pressed (Ivan, 2026-12-22: "the primary
 * button looking disabled"); Bauhaus's coral carried white words at 3:1.
 */

import type { IThemeFrame } from 'common/lookPackFrame';
import { themeFrameCss } from 'renderer/store/lookPackFrameCss';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const css = (tabs: IThemeFrame['tabs'], fill: string) =>
  themeFrameCss({ tabs, dark: { tabs: { fill } } }, {});

describe('the face of a lit key', () => {
  it('is the open tab’s fill when that is a colour, with words that read', () => {
    const coral = css({ mark: 'capsule' }, '#dc6359');
    expect(coral).toContain('--frame-lit-fill: #dc6359');
    expect(coral).toContain('--frame-lit-ink: #141414');
    expect(css({ mark: 'capsule' }, '#7a1410')).toContain(
      '--frame-lit-ink: #ffffff',
    );
  });

  it('is not a see-through wash, which stays the tab’s alone', () => {
    const wash = css({ mark: 'key' }, '#ffffff2e');
    expect(wash).toContain('--frame-tabs-fill: #ffffff2e');
    expect(wash).not.toContain('--frame-lit-fill');
  });

  it('is the accent for a theme that asks for it', () => {
    const asked = css({ mark: 'key', lit: 'accent' }, '#dc6359');
    expect(asked).toContain('--frame-tabs-fill');
    expect(asked).not.toContain('--frame-lit-fill');
  });

  it('is what the dress reads for the suggested button, never the tab’s', () => {
    const faces = styleRules(compileStylesheet('ThemeControls.scss')).flatMap(
      (rule) => rule.declarations.get('--dress-lit-face') ?? [],
    );
    expect(faces.length).toBeGreaterThan(0);
    faces.forEach((face) => {
      expect(face).toContain('--frame-lit-fill');
      expect(face).not.toContain('--frame-tabs-fill');
    });
  });
});
