/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The frame a worn theme gives the window (Ivan, 2026-12-14, on five
 * screenshots of themed windows; shown two frames he picked "la 1", three
 * panes). The centre was a floating plate and the two side columns surfaces
 * from edge to edge against it; a theme's sliders laid a second texture on
 * the plate, as a card inside its section; and a stitched theme's seam had no
 * room, so the graph's scale and the page bar ran over it. jsdom paints
 * nothing: the room as the app writes it and the rules as compiled are what
 * is held, each beside the case it must leave alone.
 */

import { readLookPack } from 'common/lookPack';
import { themePlateCss } from 'renderer/store/lookPackCss';
import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = (base: string, stage?: Record<string, unknown>) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [{ picture: 'grain', width: 64, height: 64 }],
  ...(stage ? { stage } : {}),
});

const sheetOf = (rack: Record<string, unknown>): string => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'framed',
      kind: 'rack',
      version: 1,
      names: { en: 'Framed' },
      pictures: { grain: TILE },
      rack,
    }),
  );
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  const { pack } = read;
  if (!pack.rack) {
    throw new Error('no rack');
  }
  return themePlateCss(pack.rack, pack.pictures);
};

const ruleOf = (css: string, selector: string) =>
  css
    .split('\n')
    .find((line) => line.startsWith(`${selector} {`))
    ?.slice(selector.length) ?? '';

const DARK = ':root[data-theme-plate]';
const LIGHT = ":root[data-theme-plate][data-window-ink='dark']";
const STITCH = { stitch: '#e8c48a80' };

describe('the room a plate’s seam takes', () => {
  it('is written for a stitched plate, on each window ink that is stitched', () => {
    const css = sheetOf({
      dark: plate('#101010', STITCH),
      light: plate('#f0f0f0', STITCH),
    });
    expect(ruleOf(css, DARK)).toContain('--plate-seam-room: 13px;');
    expect(ruleOf(css, LIGHT)).toContain('--plate-seam-room: 13px;');
  });

  it('is taken back on a light window whose plate has no seam', () => {
    const css = sheetOf({
      dark: plate('#101010', STITCH),
      light: plate('#f0f0f0'),
    });
    expect(ruleOf(css, DARK)).toContain('--plate-seam-room: 13px;');
    expect(ruleOf(css, LIGHT)).toContain('--plate-seam-room: 0px;');
  });

  it('is not written at all for a theme that draws no seam', () => {
    const css = sheetOf({ dark: plate('#101010'), light: plate('#f0f0f0') });
    // Positive control: the plate itself is written.
    expect(ruleOf(css, DARK)).toContain('--plate-base: #101010;');
    expect(css).not.toContain('seam-room');
  });
});

const rulesOf = (sheet: string) => styleRules(compileStylesheet(sheet));
const having = (rules: IRule[], selector: string) =>
  rules.filter((rule) => rule.selectors.includes(selector));
const valueOf = (rules: IRule[], selector: string, property: string) =>
  having(rules, selector)
    .map((rule) => rule.declarations.get(property))
    .filter(Boolean);

describe('the frame, as the stylesheets draw it', () => {
  // The sheet's own rules: the partials it uses bring their keyframes along,
  // the first of them behind the sheet's charset line.
  const frame = rulesOf('ThemeFrame.scss').filter(
    (rule) => !rule.within.some((at) => at.includes('@keyframes')),
  );
  const SHELL = ':root[data-theme-plate] .app-workspace:not(.is-app-full)';

  it('touches nothing with no theme: every rule of it waits on a worn theme', () => {
    expect(frame.length).toBeGreaterThan(6);
    frame.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toMatch(/^:root\[data-theme-(plate|surfaces)\]/),
      ),
    );
  });

  it('draws the side bar’s pane on the workspace, behind the column, from the two-column width up', () => {
    const [pane] = having(frame, `${SHELL}::before`);
    expect(pane.within.join(' ')).toContain('min-width: 941px');
    expect(pane.declarations.get('position')).toBe('absolute');
    expect(pane.declarations.get('top')).toBe('var(--frame-top, 8px)');
    expect(pane.declarations.get('bottom')).toBe('var(--frame-foot, 10px)');
    expect(pane.declarations.get('left')).toBe('var(--frame-gap)');
    expect(pane.declarations.get('width')).toContain(
      'var(--plate-seam-room, 0px)',
    );
    expect(pane.declarations.get('outline')).toBe(
      '1px dashed var(--plate-stitch, transparent)',
    );
    // The column gives up its own face, and scrolls over the pane.
    expect(valueOf(frame, `${SHELL} > .side-bar`, 'background')).toEqual([
      'none',
    ]);
  });

  it('draws the sound panel’s pane on the panel, while it is shown and while it slides, never folded or shut', () => {
    const selector = `${SHELL} > .right-content:is(.is-shown, .is-sliding) > .right-content__panel::before`;
    const [pane] = having(frame, selector);
    // At every width: beside the page and opened over it.
    expect(pane.within).toEqual([]);
    expect(pane.declarations.get('z-index')).toBe('-1');
    expect(pane.declarations.get('right')).toBe('var(--frame-gap)');
    expect(pane.declarations.get('left')).toBe('var(--frame-half)');
  });

  it('stands the centre half a gap in from each side pane', () => {
    const centre = `${SHELL} > .center-workspace:not(.is-graph-full)`;
    expect(valueOf(frame, centre, 'padding-left')).toEqual([
      'var(--frame-half)',
    ]);
    expect(valueOf(frame, centre, 'padding-right')).toEqual([
      'var(--frame-half)',
    ]);
  });

  it('gives the centre a pane on every page that is not on the plate, and none where the plate or a scene is', () => {
    const panes = frame.filter(
      (rule) =>
        rule.declarations.has('position') &&
        rule.selectors.some(
          (selector) =>
            selector.includes('> .center-workspace') &&
            selector.endsWith('::before'),
        ),
    );
    expect(panes).toHaveLength(1);
    const [selector] = panes[0].selectors;
    // The two pages the plate lies under, each ruled out by a `:has()` of its own.
    expect(selector).toContain(
      ':not(:has(> .middle-content > .workspace-tab-panel--eq))',
    );
    expect(selector).toContain(
      ':not(:has(> .middle-content > .workspace-tab-panel--dsp > .workspace-tab-panel__scroll > .dsp-studio))',
    );
    expect(selector).toContain(':root[data-theme-plate]:not(.is-scene-column)');
    expect(selector).toContain(':not(.is-graph-full)');
    // Behind the page, the same edge as the side panes; its seam is drawn
    // over the page (`themeFrameEdges.test.ts`).
    expect(panes[0].declarations.get('z-index')).toBe('-1');
    expect(panes[0].declarations.get('top')).toBe('var(--frame-top, 8px)');
    expect(panes[0].declarations.get('bottom')).toBe('var(--frame-foot, 10px)');
    expect(panes[0].declarations.get('outline')).toBe('none');
  });

  // Ivan, 2026-12-15, the EQ page beside the Mic page: "on EQ it has nice
  // borders, but when I switch to another page it doesn't have the same
  // thing". The page's card and the graph's card lay on the pane's box with
  // their own faint edge and their ground over the pane's.
  it('has the cards on a page off the plate give their edge to the pane, keeping their ground and their place', () => {
    const [pane] = frame.filter(
      (rule) =>
        rule.declarations.has('position') &&
        rule.selectors.some(
          (selector) =>
            selector.includes('> .center-workspace') &&
            selector.endsWith('::before'),
        ),
    );
    const offPlate = pane.selectors[0].replace(/::before$/, '');
    // Online Media's panel has no `.workspace-tab-panel` of its own and is
    // named beside it (Ivan, 2026-12-17: "online media has rounded borders").
    const page = `${offPlate} > .middle-content > :is(.workspace-tab-panel, .workspace-tab-panel--video)`;
    const card = `${offPlate} > .graph-wrapper`;
    [page, card].forEach((selector) => {
      expect(valueOf(frame, selector, 'border-color')).toEqual(['transparent']);
      expect(valueOf(frame, selector, 'background-clip')).toEqual([
        'padding-box',
      ]);
      // Their ground and their borders' width stay: nothing moves.
      expect(valueOf(frame, selector, 'background')).toEqual([]);
      expect(valueOf(frame, selector, 'border-width')).toEqual([]);
    });
    // The line between the page and the card under it is the theme's rule,
    // on whichever side of the card the page stands.
    expect(
      valueOf(
        frame,
        `${offPlate}:not(.is-graph-first) > .graph-wrapper`,
        'border-top-color',
      ),
    ).toEqual([expect.stringMatching(/^var\(--plate-rule, /)]);
    expect(
      valueOf(
        frame,
        `${offPlate}.is-graph-first > .graph-wrapper`,
        'border-bottom-color',
      ),
    ).toEqual([expect.stringMatching(/^var\(--plate-rule, /)]);
  });

  // Ivan, 2026-12-14, the Mic page beside the rack's in a theme of stars:
  // "fix DSP, it should be like in the mic one, with the card inside only".
  // The rack's page wore the theme's whole picture under its bar, its rail
  // and its stage at once.
  it('gives the plate under the rack’s page the face the other pages’ cards lay on their panes, and changes nothing else', () => {
    const RACK =
      ':has(> .middle-content > .workspace-tab-panel--dsp > .workspace-tab-panel__scroll > .dsp-studio)';
    const faces = frame.filter((rule) =>
      rule.selectors.some((selector) =>
        selector.endsWith(
          `> .center-workspace:not(.is-graph-full)${RACK}::before`,
        ),
      ),
    );
    expect(faces).toHaveLength(1);
    expect(faces[0].selectors).toHaveLength(1);
    const [selector] = faces[0].selectors;
    expect(
      selector.startsWith(':root[data-theme-plate]:not(.is-scene-column) '),
    ).toBe(true);
    // The EQ page, which has no stage, keeps the theme's material.
    expect(selector).not.toContain('workspace-tab-panel--eq');
    // Its place, its edge and its seam stay the plate's own; its face is the
    // section's, which the other pages' cards lay over their panes (Ivan,
    // 2026-12-16: with none, the rack's page stood on the window's raw
    // ground, "is not the theme is dsp page bg"; `dspPageGround.test.ts`).
    // The face is the section's whole (`section-face`): a theme whose cards
    // stand whole lays its material there, blended as it says.
    expect([...faces[0].declarations.keys()]).toEqual([
      'background',
      'background-blend-mode',
    ]);
    expect(faces[0].declarations.get('background')).not.toMatch(
      /^(none|transparent)$/,
    );
    // Ivan, 2026-12-15, the Store's page in a leather theme: "I can see there
    // is a color below the center pane, that's the one I would prefer". The
    // pane off the plate is its rim and seam round the window's ground: no
    // background, where it had the plate's material under the window's
    // colour.
    const pane = frame.find(
      (rule) =>
        rule.declarations.has('position') &&
        rule.selectors.some(
          (other) =>
            other.includes('> .center-workspace') && other.endsWith('::before'),
        ),
    );
    expect(pane?.declarations.get('border-radius')).toBe(
      'var(--frame-radius, min(8px, var(--theme-corner, 8px)))',
    );
    expect(pane?.declarations.has('background')).toBe(false);
    // Positive control: the side panes keep their faces.
    const [left] = having(frame, `${SHELL}::before`);
    expect(left.declarations.get('background')).toContain(
      'var(--theme-side-left-layers',
    );
  });

  // Ivan, the same day, the bands under the rack's page ticked and the bands
  // under the Mic page crossed out: "make sure the graph slider part matches
  // the one on DSP current".
  it('keeps the graph’s card under the rack’s page on the theme’s material, inside the plate’s edge', () => {
    const RACK =
      ':has(> .middle-content > .workspace-tab-panel--dsp > .workspace-tab-panel__scroll > .dsp-studio)';
    const [card] = having(
      frame,
      `:root[data-theme-plate]:not(.is-scene-column) .app-workspace > .center-workspace:not(.is-graph-full)${RACK} > .graph-wrapper`,
    );
    const ground = card.declarations.get('background') ?? '';
    expect(ground).toContain('var(--plate-skin');
    expect(ground).toContain('var(--plate-base');
    // Not the pane's veil: the material itself. And not the plate's
    // fittings, which are placed for the whole plate's corners.
    expect(ground).not.toContain('theme-side-left');
    expect(ground).not.toContain('--plate-frame');
    expect(card.declarations.get('background-clip')).toBe('padding-box');
    expect(card.declarations.get('border-radius')).toBe(
      '0 0 var(--frame-radius, min(8px, var(--theme-corner, 8px))) var(--frame-radius, min(8px, var(--theme-corner, 8px)))',
    );
    // Over its page the card stands at the pane's head instead.
    expect(
      valueOf(
        frame,
        `:root[data-theme-plate]:not(.is-scene-column) .app-workspace > .center-workspace.is-graph-first:not(.is-graph-full)${RACK} > .graph-wrapper`,
        'border-radius',
      ),
    ).toEqual([
      'var(--frame-radius, min(8px, var(--theme-corner, 8px))) var(--frame-radius, min(8px, var(--theme-corner, 8px))) 0 0',
    ]);
  });

  it('makes the transport bar the rail at the foot, in the theme’s bars and still opaque', () => {
    const [bar] = having(
      frame,
      ':root[data-theme-surfaces] .now-playing-bar:not(.is-floating)',
    );
    const ground = bar.declarations.get('background') ?? '';
    expect(ground).toContain('var(--theme-bars-layers');
    // The last layer is the floor's own colour: nothing shows through it.
    expect(ground.trim().endsWith('var(--surface-base)')).toBe(true);
  });

  // Ivan, 2026-12-16, Bauhaus, the meter's foot circled: "add bottom margin
  // to those meters so they don't go like that to the bottom in same line".
  // The pane's foot stands the frame's foot over the bar, and the column ran
  // to the bar: the meter ended 2px over the pane's edge.
  it('stands the side bar’s foot on its pane’s, so the meter keeps its air inside the pane', () => {
    const widths = valueOf(frame, `${SHELL} > .side-bar`, 'border-width');
    expect(widths).toHaveLength(1);
    // The third of its widths, the foot.
    expect(widths[0]).toMatch(
      /\) calc\(var\(--frame-foot, 10px\) \+ 2px \+ var\(--plate-seam-room, 0px\) \* 0\.9\)$/,
    );
  });

  // Ivan, the same day, the Store in Bauhaus: "fix the store page bg with
  // border corner radius". The Plus tab's card is the tab's own page inside
  // its panel, and kept its own 8px corners and edge in a square pane.
  it('turns the Plus tab’s card with its pane and gives the pane its edge, as every page’s card does', () => {
    const card =
      '> .middle-content > .workspace-tab-panel--community > .community--plus';
    const panel =
      '> .middle-content > :is(.workspace-tab-panel, .workspace-tab-panel--video)';
    const of = (end: string, property: string) =>
      frame
        .filter((rule) =>
          rule.selectors.some((selector) => selector.endsWith(end)),
        )
        .map((rule) => rule.declarations.get(property))
        .filter(Boolean)
        .sort();
    expect(of(card, 'border-radius')).toEqual(of(panel, 'border-radius'));
    expect(of(card, 'border-radius')).toHaveLength(3);
    expect(of(card, 'border-color')).toEqual(['transparent']);
  });

  // Ivan, the same day, Bauhaus: a blue strip under the sound panel beside
  // the window's grey, "the blue bottom part overflow". The ground is a list
  // of layers in one variable and `fixed` reached its last one only: the
  // theme's blue disc at the window's foot stood again at the panel's.
  it('lays every layer of the window’s ground under a pane from the window’s corner', () => {
    const panel = `${SHELL} > .right-content:is(.is-shown, .is-sliding) > .right-content__panel`;
    expect(valueOf(frame, panel, 'background-attachment')).toEqual(['fixed']);
  });

  it('gives the side bar’s column the seam’s room, and nothing with no seam', () => {
    const shell = rulesOf('App.scss').filter(
      (rule) =>
        rule.selectors.includes('.app-workspace') &&
        rule.declarations.has('grid-template-columns'),
    );
    const wide = shell.find((rule) => rule.within.length === 0);
    expect(wide?.declarations.get('grid-template-columns')).toContain(
      'calc(132px + var(--plate-seam-room, 0px))',
    );
  });
});

describe('the plate under the frame', () => {
  const plateRules = rulesOf('DevicePlate.scss');
  const COLUMN =
    ':root:not(.is-scene-column) .app-workspace > .center-workspace:not(.is-graph-full)';
  const onPlate = (rest: string) =>
    plateRules.filter((rule) =>
      rule.selectors.some(
        (selector) => selector.startsWith(COLUMN) && selector.endsWith(rest),
      ),
    );

  const SECTION =
    '> .middle-content > .workspace-tab-panel.workspace-tab-panel--eq > .workspace-tab-panel__scroll';

  // Ivan, 2026-12-14, a theme whose sliders bring a pale gold face into a
  // dark window: "some themes don't look good, text vs bg". The face lay
  // under the Preset and Tone tabs too, which are written for the plate:
  // their words measured 1:1 on it.
  const BANDS = ':has(> .main-content)';

  it('lays the sliders’ face on the whole section under its tabs while it holds the bands, and none on the bands’ box', () => {
    const sections = onPlate(`${SECTION}${BANDS}`).filter((rule) =>
      rule.declarations.has('--slider-pane-under'),
    );
    expect(sections).toHaveLength(1);
    // Never the section whatever it holds: Preset and Tone stand on the plate.
    expect(
      plateRules.filter(
        (rule) =>
          rule.declarations.has('--slider-pane-under') &&
          rule.selectors.some((selector) => !selector.endsWith(BANDS)),
      ),
    ).toEqual([]);
    expect(sections[0].declarations.get('background')).toContain(
      'var(--slider-pane-layers',
    );
    // Not the page itself: its row of tabs stands on the plate, over no face.
    expect(
      onPlate(
        '> .middle-content > .workspace-tab-panel.workspace-tab-panel--eq',
      )
        .map((rule) => rule.declarations.get('--slider-pane-under'))
        .filter(Boolean),
    ).toEqual([]);
    // The graph card's panel wears it too.
    expect(
      sections[0].selectors.some((selector) =>
        selector.endsWith(
          `> .graph-wrapper.graph-card-panel > .graph-card-panel__scroll${BANDS}`,
        ),
      ),
    ).toBe(true);
    const bands = onPlate(' .main-content');
    expect(bands.map((rule) => rule.declarations.get('background'))).toEqual([
      'none',
    ]);
  });

  // Ivan, 2026-12-16, Bauhaus, the rack's page with its graph put away:
  // the rail's hairline ran past the plate's foot, "that line overflow".
  // The seam's room had taken the place of the plate's foot.
  it('stands the rack’s page on the plate’s foot when no graph stands under it, the seam’s room on top', () => {
    const page = onPlate(
      '> .middle-content:not(:has(~ .graph-wrapper)) > .workspace-tab-panel.workspace-tab-panel--dsp',
    );
    expect(page.map((rule) => rule.declarations.get('margin-bottom'))).toEqual([
      'calc(var(--frame-foot, 10px) + var(--plate-seam-room, 0px))',
    ]);
  });

  it('runs that ground from the tabs to the plate’s foot: the page’s own air moves inside the box, in the same measure', () => {
    const page = onPlate(
      '> .middle-content > .workspace-tab-panel.workspace-tab-panel--eq',
    ).filter((rule) => rule.declarations.has('gap'));
    expect(page).toHaveLength(1);
    expect(page[0].declarations.get('gap')).toBe('0');
    expect(page[0].declarations.get('padding-bottom')).toBe('0');
    // Sliders a theme draws are the ground themselves, to the tabs and to the
    // foot (Ivan, 2026-12-24: "all themes needs to fill"): no air round them.
    const box = onPlate(
      `${SECTION}:not(:has(> .main-content.is-device))`,
    ).filter((rule) => rule.declarations.has('padding-top'));
    expect(box).toHaveLength(1);
    // What `App.scss` gives the page: 10px between its row and its box, 12px at its foot.
    expect(box[0].declarations.get('padding-top')).toBe('10px');
    expect(box[0].declarations.get('padding-bottom')).toBe('12px');
  });

  it('keeps the screen, the head and the bands’ box inside a seam’s room, by nothing when there is none', () => {
    const room = 'var(--plate-seam-room, 0px)';
    // The screen's sides: by the seam's room alone, so a theme with corner
    // fittings and no seam has its graph from side to side.
    const sides = onPlate('> .graph-wrapper > .graph-plot')
      .map((rule) => rule.declarations.get('margin-left'))
      .filter(Boolean);
    expect(sides).toEqual([room]);
    // Its foot, where it is the plate's last part, runs to the plate's edge
    // in by the seam alone, as its sides do: the fittings sit on its corners
    // (Ivan, 2026-12-17: "the graph needs to cover everything").
    expect(
      onPlate(':not(.is-graph-first) > .graph-wrapper > .graph-plot')
        .map((rule) => rule.declarations.get('margin-bottom'))
        .filter(Boolean),
    ).toEqual([room]);
    // Its level scales' figures move in by what a fitting takes beyond the
    // seam, each toward the screen from its own side.
    const aside = (axis: string) =>
      onPlate(` .chart-axis--inside${axis}`)
        .map((rule) => rule.declarations.get('--figures-aside'))
        .filter(Boolean);
    expect(aside('[text-anchor=start]')).toEqual(['var(--scale-inset) 0']);
    expect(aside('[text-anchor=end]')).toEqual([
      'calc(-1 * var(--scale-inset)) 0',
    ]);
    // Control: the frequency names along the foot stay where they are.
    expect(aside('-bottom')).toEqual([]);
    expect(
      onPlate('> .center-head').some(
        (rule) =>
          rule.declarations.get('border-left-width') === `calc(1px + ${room})`,
      ),
    ).toBe(true);
    expect(onPlate(' .main-content')[0].declarations.get('margin')).toBe(
      `0 ${room} ${room}`,
    );
  });

  it('stitches the seam over the plate’s grounds, for a worn theme only', () => {
    const layers = plateRules.filter((rule) =>
      rule.selectors.some((selector) => selector.endsWith('::after')),
    );
    const seams = layers.filter((rule) => rule.declarations.has('outline'));
    expect(seams).toHaveLength(1);
    // The same layer carries the theme's rim (Ivan, 2026-12-17, Deep sea),
    // which a joined theme gives up there as under the plate.
    expect(seams[0].declarations.get('border')).toContain('var(--pane-rim');
    const joined = layers.filter((rule) =>
      rule.selectors[0].startsWith(
        ':root[data-theme-plate][data-frame-joined]',
      ),
    );
    expect(joined).toHaveLength(1);
    expect(joined[0].declarations.get('border-color')).toBe('transparent');
    // And a theme's fittings, only while it has some.
    const fittings = layers.filter(
      (rule) => rule !== seams[0] && rule !== joined[0],
    );
    expect(fittings).toHaveLength(1);
    expect(fittings[0].selectors[0]).toMatch(
      /^:root\[data-theme-plate\]\[data-frame-fitting\]/,
    );
    expect(fittings[0].declarations.get('background')).toContain(
      'var(--pane-fitting, var(--frame-fitting)) left var(--frame-fitting-inset) top var(--frame-fitting-inset)',
    );
    seams[0].selectors.forEach((selector) =>
      expect(selector.startsWith(':root[data-theme-plate]')).toBe(true),
    );
    expect(seams[0].declarations.get('outline')).toBe(
      '1px dashed var(--plate-stitch, transparent)',
    );
    expect(seams[0].declarations.get('pointer-events')).toBe('none');
    // And the plate itself no longer draws it under them.
    const plates = plateRules.filter((rule) =>
      rule.selectors.some((selector) => selector.endsWith('::before')),
    );
    plates.forEach((rule) =>
      expect(rule.declarations.has('outline')).toBe(false),
    );
  });
});

describe('the stage on the rack’s page', () => {
  const rack = rulesOf('Dsp.scss');
  const CARD = '.workspace-tab-panel--dsp .dsp-studio .dsp-stage > .dsp-card';
  const cardless = rack.filter(
    (rule) =>
      rule.selectors.some((selector) => selector.endsWith(CARD)) &&
      rule.declarations.get('border') === '0',
  );

  it('lies on the plate with no card of its own only while no DSP skin is worn', () => {
    expect(cardless).toHaveLength(1);
    expect(cardless[0].selectors).toEqual([
      `:root:not([data-rack-skin]) ${CARD}`,
    ]);
    expect(cardless[0].declarations.get('background')).toBe('none');
  });

  it('is a card in its skin whoever brought the skin, the worn theme too', () => {
    // Positive control: the card's own edge and corners are drawn, for every
    // page that edits a stage.
    const card = rack.find(
      (rule) =>
        rule.declarations.get('border') === '1px solid var(--stage-edge)' &&
        rule.declarations.get('border-radius') === 'var(--stage-radius)',
    );
    expect(card?.selectors).toEqual([
      ':is(.dsp-studio, .gaming-lab, .mic-page) .dsp-stage > .dsp-card',
    ]);
    // And nothing in the rack's sheet tells a theme's own skin from another.
    rack.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).not.toContain('rack-of-theme'),
      ),
    );
  });
});

describe('the sliders’ face in the graph’s card, off the plate', () => {
  // Under the Mic page the face stayed on the bands' own box: a tinted card
  // inside the graph's card ("in mic it is a card inside, only tinted, which
  // is not what I want").
  const card = rulesOf('GraphCard.scss');
  // As compiled: the attribute's value loses its quotes. Under a scene too
  // (11fd54ccc): off a scene or on one, the face fills the panel.
  const PANEL =
    ':root[data-slider-cap]:not([data-slider-pane=app]) .app-workspace > .center-workspace > .graph-wrapper.graph-card-panel > .graph-card-panel__scroll:has(> .main-content)';

  it('fills the card’s panel while it holds the bands, down to the card’s foot', () => {
    const [panel] = having(card, PANEL);
    expect(panel.declarations.get('background')).toContain(
      'var(--slider-pane-layers',
    );
    expect(panel.declarations.get('border-bottom-left-radius')).toBe('inherit');
    expect(panel.declarations.get('border-bottom-right-radius')).toBe(
      'inherit',
    );
  });

  it('takes the face off the bands’ own box there, and is nothing with no Store slider', () => {
    expect(valueOf(card, `${PANEL} > .main-content`, 'background')).toEqual([
      'none',
    ]);
    // Every rule of the sheet that lays the face waits on a worn slider.
    card
      .filter((rule) => rule.declarations.has('--slider-pane-under'))
      .forEach((rule) =>
        rule.selectors.forEach((selector) =>
          expect(selector.startsWith(':root[data-slider-cap]')).toBe(true),
        ),
      );
  });
});

describe('the sliders’ face on the EQ page under a scene', () => {
  // Under a Plus scene the page leaves the plate, and the face fell back to
  // the bands' own box, 10px in from a card whose graph runs to its edge
  // (Ivan, 2026-12-14: "it needs to fill like when using standard viz").
  const card = rulesOf('GraphCard.scss');
  const PAGE =
    ':root[data-slider-cap].is-scene-column:not([data-slider-pane=app]) .app-workspace > .center-workspace:not(.is-graph-full) > .middle-content > .workspace-tab-panel.workspace-tab-panel--eq:has(> .workspace-tab-panel__scroll > .main-content)';

  it('lays the face across the page’s scroll, its air inside it', () => {
    const [scroll] = having(card, `${PAGE} > .workspace-tab-panel__scroll`);
    expect(scroll.declarations.get('background')).toContain(
      'var(--slider-pane-layers',
    );
    expect(scroll.declarations.get('padding-top')).toBe('10px');
    expect(scroll.declarations.get('padding-bottom')).toBe('12px');
    expect(valueOf(card, PAGE, 'gap')).toEqual(['0']);
    expect(valueOf(card, PAGE, 'padding-bottom')).toEqual(['0']);
  });

  it('takes the face off the bands’ own box there', () => {
    expect(
      valueOf(
        card,
        `${PAGE} > .workspace-tab-panel__scroll > .main-content`,
        'background',
      ),
    ).toEqual(['none']);
  });
});
