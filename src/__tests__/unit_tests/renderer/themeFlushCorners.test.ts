/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Where a theme's panes meet with no gap, every corner on a pane's edge is
 * square; a corner may round only where the theme names a gap and a radius
 * (Ivan, 2026-12-16: "in the main EQ it has rounded borders", "those theme
 * that does no gap cannot have rounded border on those card if they are
 * close"). Found in the harness on Blueprint: the EQ and rack pages kept the
 * card's own 8px and clipped the bands' ground to it on the play bar, and the
 * scene laid in the centre kept 7px at its top, both where the theme's panes
 * were square.
 *
 * Held in two halves, as jsdom lays nothing out: a flush theme writes a
 * square frame (a gapped one its own radius, the control), and every corner
 * on those edges is written from the frame's radius, never a figure of its
 * own. The harness sweep over every theme measures the pages themselves.
 */

import { readLookPack } from 'common/lookPack';
import { themeFrameCss } from 'renderer/store/lookPackFrameCss';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const frameOf = (layout: Record<string, unknown>) => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'flush-test',
      kind: 'theme',
      version: 1,
      names: { en: 'Flush' },
      pictures: {},
      theme: { shade: 30, frame: { tabs: { mark: 'key' }, layout } },
    }),
  );
  if (!read.ok || !read.pack.theme?.frame) {
    throw new Error('no frame');
  }
  return themeFrameCss(read.pack.theme.frame, {});
};

const own = (file: string) =>
  styleRules(compileStylesheet(file)).filter(
    (rule) => !rule.within.some((w) => w.includes('@keyframes')),
  );
const plate = own('DevicePlate.scss');
const app = own('App.scss');

const radii = (rule: { declarations: Map<string, string> }) =>
  [...rule.declarations.entries()]
    .filter(([name]) => name.includes('radius'))
    .map(([, value]) => value);

describe('a flush theme’s corners', () => {
  it('frames its panes square, and a gapped theme at its own radius', () => {
    expect(frameOf({ gap: 0 })).toContain('--frame-radius: 0px');
    // Control: a theme with a gap and a radius keeps it.
    expect(frameOf({ gap: 10, radius: 14 })).toContain('--frame-radius: 14px');
  });

  it('turns the EQ and rack pages’ corners with the plate’s', () => {
    const pages = plate.filter((rule) =>
      rule.selectors.some((selector) =>
        selector.endsWith(
          '> .workspace-tab-panel:is(.workspace-tab-panel--eq, .workspace-tab-panel--dsp)',
        ),
      ),
    );
    const turned = pages.filter((rule) => radii(rule).length > 0);
    // The plate's corners, the graph's side square: three cases.
    expect(turned).toHaveLength(3);
    turned.forEach((rule) =>
      radii(rule).forEach((value) => {
        // Every corner is the plate's (the frame's, less the rim, as wide as
        // the theme draws it) or square.
        const plateCorner =
          /max\(0px, ?var\(--frame-radius, min\(8px, var\(--theme-corner, 8px\)\)\) - var\(--pane-frame-width, 1px\)\)/g;
        expect(value).toMatch(plateCorner);
        expect(value.replace(plateCorner, '').trim()).toMatch(/^(0 ?)*$/);
      }),
    );
    const graphFirst = turned.find((rule) =>
      rule.selectors.some((s) => s.includes('.is-graph-first')),
    );
    expect(radii(graphFirst ?? { declarations: new Map() })[0]).toMatch(
      /^0 0 /,
    );
  });

  it('lays a scene in the centre at the pane’s corners, never its own', () => {
    const layer = app.filter((rule) =>
      rule.selectors.some((s) => s.endsWith('.scene-column-layer')),
    );
    const rounded = layer.flatMap(radii).filter((value) => value !== '0');
    // Positive control: the layer is rounded somewhere.
    expect(rounded.length).toBeGreaterThan(0);
    rounded.forEach((value) =>
      expect(value).toMatch(
        /var\(--frame-radius, min\(8px, var\(--theme-corner, 8px\)\)\)/,
      ),
    );
  });
});
