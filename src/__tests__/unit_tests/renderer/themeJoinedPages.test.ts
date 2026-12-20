/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Every page in a worn theme's centre pane meets its edges the way the others
 * do (Ivan, 2026-12-17, Cork board: "review all themes so on all page is
 * consistent for example online media has rounded borders, plus has top and
 * bottom gab, dsp page has diffrent 1px border gab vs the other pages"). The
 * pages were measured in all 40 themes; jsdom paints nothing, so the rules as
 * compiled are held here, each beside the case it must leave alone.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const own = (file: string) =>
  styleRules(compileStylesheet(file)).filter(
    (rule) => !rule.within.some((at) => at.includes('@keyframes')),
  );
const frame = own('ThemeFrame.scss');
const plate = own('DevicePlate.scss');
const app = own('App.scss');

const JOINED = ':root[data-theme-plate][data-frame-joined]';
const PAGE =
  '> .middle-content > :is(.workspace-tab-panel, .workspace-tab-panel--video)';

/** Each value `property` takes in the rules whose selector passes `test`. */
const values = (
  rules: IRule[],
  test: (selector: string) => boolean,
  property: string,
) =>
  rules
    .filter((rule) => rule.selectors.some(test))
    .map((rule) => rule.declarations.get(property))
    .filter(Boolean);

describe('the pages in a worn theme’s centre pane', () => {
  it('stand the Plus tab and the forum where the frame says, as every page’s card stands', () => {
    const panel = app.find(
      (rule) =>
        rule.selectors.length === 2 &&
        rule.selectors.includes('.workspace-tab-panel--community') &&
        rule.selectors.includes('.workspace-tab-panel--forum') &&
        rule.declarations.has('padding'),
    );
    expect(panel?.declarations.get('padding')).toBe(
      'var(--frame-top, 8px) 0 var(--frame-foot, 10px)',
    );
    // Control: the page cards stand on the same two lines, so a joined
    // theme, which sets both to 0, puts every page on the bars.
    expect(
      values(
        app,
        (selector) =>
          selector.endsWith('> .middle-content > .workspace-tab-panel--eq'),
        'margin-top',
      ),
    ).toContain('var(--frame-top, 8px)');
  });

  it('gives Online Media’s card up to the pane as every page gives its own', () => {
    const offPlate = (selector: string) =>
      selector.startsWith(':root[data-theme-plate]:not(.is-scene-column)') &&
      selector.endsWith(PAGE);
    expect(values(frame, offPlate, 'border-color')).toEqual(['transparent']);
    expect(values(frame, offPlate, 'border-radius')).toHaveLength(3);
    // Control: the Media page's own card keeps its edge and corners with no
    // theme (`App.scss`), which is what the rule above takes off.
    expect(
      values(
        app,
        (selector) => selector.includes('.workspace-tab-panel--video'),
        'border-radius',
      ).length,
    ).toBeGreaterThan(0);
  });

  it('lays a joined theme’s pages under the edge they give up, so no strip of ground is left', () => {
    const clipOf = (prefix: string) =>
      values(
        frame,
        (selector) => selector.startsWith(prefix) && selector.endsWith(PAGE),
        'background-clip',
      );
    expect(clipOf(JOINED)).toEqual(['border-box']);
    // Control: islands keep the page inside its edge, where the pane's rim
    // is drawn.
    expect(clipOf(':root[data-theme-plate]:not(.is-scene-column)')).toEqual([
      'padding-box',
    ]);
  });

  it('draws a joined theme’s one seam as the side pane’s own border at the centre', () => {
    const sideBar = frame.find((rule) =>
      rule.selectors.some(
        (selector) =>
          selector.startsWith(JOINED) &&
          selector.endsWith('.app-workspace:not(.is-app-full)::before'),
      ),
    );
    const soundPanel = frame.find((rule) =>
      rule.selectors.some(
        (selector) =>
          selector.startsWith(JOINED) &&
          selector.endsWith('> .right-content__panel::before'),
      ),
    );
    expect(sideBar?.declarations.get('border-right-color')).toContain(
      'var(--pane-rim',
    );
    expect(soundPanel?.declarations.get('border-left-color')).toContain(
      'var(--pane-rim',
    );
    // Control: a line of shadow inside the border stood a pixel in from the
    // pane's edge, with the theme's ground between it and the page.
    [sideBar, soundPanel].forEach((rule) => {
      expect(rule?.declarations.get('box-shadow')).toBe('none');
    });
  });

  it('keeps no rim’s room beside the rack’s page in a joined theme, which draws no rim', () => {
    const rack = (prefix: string) =>
      values(
        plate,
        (selector) =>
          selector.startsWith(prefix) &&
          selector.endsWith(
            '> .middle-content > .workspace-tab-panel.workspace-tab-panel--dsp',
          ),
        'margin-right',
      );
    expect(rack(JOINED)).toEqual(['var(--plate-seam-room, 0px)']);
    // Control: with a rim drawn the page stands its 2px in from it.
    expect(rack(':root[data-theme-plate]:not(.is-scene-column)')).toContain(
      'calc(2px + var(--plate-seam-room, 0px))',
    );
  });
});
