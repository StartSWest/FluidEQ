/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Two edges of a worn theme's frame that showed where they should not (Ivan,
 * 2026-12-15): the sound panel folded to its button kept a strip of its pane
 * with a line down it, and the page's top row of tabs marked the open tab
 * with a drifting strip while the EQ row under the graph marked it with the
 * plain accent. jsdom paints nothing: the rules as compiled are held, each
 * beside the case it must leave alone.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const rulesOf = (sheet: string) =>
  styleRules(compileStylesheet(sheet)).filter(
    (rule) => !rule.within.some((at) => at.includes('@keyframes')),
  );
const having = (rules: IRule[], selector: string) =>
  rules.filter((rule) => rule.selectors.includes(selector));

describe('the sound panel’s own surface under a theme', () => {
  const sides = rulesOf('ThemeSides.scss');
  const PANEL = '> .right-content__panel';

  it('is drawn while the panel is shown, beside the page or over it, and while it slides; never folded or shut', () => {
    const drawn = sides.filter((rule) =>
      rule.declarations.get('background')?.includes('--theme-side-right'),
    );
    expect(drawn).toHaveLength(1);
    expect(drawn[0].selectors).toEqual([
      `:root[data-theme-sides~=right] .app-workspace > .right-content.is-shown ${PANEL}`,
      `:root[data-theme-sides~=right] .app-workspace > .right-content.is-sliding ${PANEL}`,
    ]);
    // Its edge goes with it.
    expect(drawn[0].declarations.get('box-shadow')).toContain(
      '--theme-side-right-edge',
    );
  });

  it('leaves the side bar’s surface as it was', () => {
    // Positive control: the left one is drawn with no fold in its selector.
    expect(
      having(sides, ':root[data-theme-sides~=left] .app-workspace > .side-bar'),
    ).toHaveLength(1);
  });
});

describe('the open tab’s mark in Colourful mode', () => {
  const rainbow = rulesOf('Rainbow.scss');
  const BARE =
    ':root.is-euphoric:not([data-theme-surfaces]):not([data-theme-plate])';
  const sweeps = (selector: string) =>
    having(rainbow, selector).some((rule) =>
      rule.declarations.get('animation')?.includes('rainbow-drift'),
    );

  it('sweeps all three rows together with no theme worn', () => {
    expect(sweeps(`${BARE} .workspace-tab-group__bar::before`)).toBe(true);
    expect(sweeps(`${BARE} .workspace-tabs__pill::before`)).toBe(true);
    expect(
      sweeps(`${BARE} .eq-layer-tabs__tab[aria-selected=true]::after`),
    ).toBe(true);
  });

  it('sweeps none of them under a theme that dresses the window', () => {
    const marks = rainbow.filter((rule) =>
      rule.selectors.some((selector) =>
        /workspace-tab-group__bar|workspace-tabs__pill|eq-layer-tabs__tab/.test(
          selector,
        ),
      ),
    );
    // Positive control: the marks are in this sheet at all.
    expect(marks.length).toBeGreaterThan(2);
    marks.forEach((rule) =>
      rule.selectors.forEach((selector) => expect(selector).toContain(BARE)),
    );
  });
});

describe('the frame a theme makes of the rails, the tabs and the name', () => {
  const rails = rulesOf('ThemeRails.scss');

  it('touches nothing with no frame worn: every rule waits on a part the theme chose', () => {
    expect(rails.length).toBeGreaterThan(10);
    rails.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toMatch(
          /^(:root(\[data-frame-[a-z-]+(=[a-z']+)?\]|\[data-theme-frame\]|:is\(\[data-frame-tabs)|\.wordmark-letters__theme|:root:not\(\[data-window-ink=dark\]\) \.wordmark-letters__theme|:root\[data-window-ink=dark\] \.wordmark-letters__theme)/,
        ),
      ),
    );
  });

  it('hides the name’s theme colours unless they were made for the window’s ink', () => {
    expect(
      having(rails, '.wordmark-letters__theme')[0].declarations.get('display'),
    ).toBe('none');
    expect(
      having(
        rails,
        ':root:not([data-window-ink=dark]) .wordmark-letters__theme--dark',
      )[0].declarations.get('display'),
    ).toBe('inline');
  });
});

// Ivan, 2026-12-15, the Library in Velvet lounge: "inside the centre pane
// there is a gap since the pink is not filling, it needs to fill the entire
// pane, and the seam on top".
describe('the page in the centre’s pane, off the plate', () => {
  const frame = rulesOf('ThemeFrame.scss');
  const OFF =
    ':root[data-theme-plate]:not(.is-scene-column) .app-workspace:not(.is-app-full) > .center-workspace:not(.is-graph-full):not(:has(> .middle-content > .workspace-tab-panel--eq)):not(:has(> .middle-content > .workspace-tab-panel--dsp > .workspace-tab-panel__scroll > .dsp-studio))';
  const one = (selector: string, property: string) => {
    const values = having(frame, selector)
      .map((rule) => rule.declarations.get(property))
      .filter((value) => value !== undefined);
    expect(values).toHaveLength(1);
    return values[0];
  };

  it('lies on the pane’s whole box, with no band of ground round it', () => {
    expect(one(OFF, 'padding')).toBe('0 var(--frame-half)');
  });

  it('has the seam stitched over it, not under it', () => {
    expect(one(`${OFF}::before`, 'outline')).toBe('none');
    expect(one(`${OFF}::after`, 'outline')).toBe(
      '1px dashed var(--plate-stitch, transparent)',
    );
    // At Tune with AI's pane's level, and drawn after it: the rim lies over
    // the pane as over the page (Ivan, 2026-12-17).
    expect(one(`${OFF}::after`, 'z-index')).toBe('3');
    expect(one(`${OFF}::after`, 'pointer-events')).toBe('none');
  });
});

// Ivan, 2026-12-16: "themes that also have centre pane only and the side
// panes flat as the bg, like our original ones".
describe('a theme with the centre pane only', () => {
  const frame = rulesOf('ThemeFrame.scss');
  const FLAT = ':root[data-theme-plate][data-frame-sides=flat]';
  const hidden = frame.filter(
    (rule) =>
      rule.declarations.get('display') === 'none' &&
      rule.selectors.some((selector) => selector.startsWith(FLAT)),
  );
  const selectors = hidden.flatMap((rule) => rule.selectors);

  it('draws no side pane, face, rim or fittings, on either side', () => {
    expect(selectors).toEqual(
      expect.arrayContaining([
        `${FLAT} .app-workspace:not(.is-app-full)::before`,
        `${FLAT} .app-workspace:not(.is-app-full)::after`,
        `${FLAT} .app-workspace:not(.is-app-full) > .right-content:is(.is-shown, .is-sliding) > .right-content__panel::before`,
        `${FLAT} .app-workspace:not(.is-app-full) > .right-content:is(.is-shown, .is-sliding) > .right-content__panel::after`,
      ]),
    );
  });

  it('keeps the centre’s pane', () => {
    // Positive control: nothing of the centre is hidden.
    expect(
      selectors.some((selector) => selector.includes('center-workspace')),
    ).toBe(false);
  });
});

// Measured 2026-12-16: on a worn theme's ground the rack's list of stages
// fell to 3.6:1 and under in a light window in most of the twenty themes.
describe('the rack’s list on a worn theme’s ground', () => {
  const frame = rulesOf('ThemeFrame.scss');
  const [rail] = frame.filter((rule) =>
    rule.selectors.some((selector) => selector.endsWith(' .studio-rail')),
  );

  it('takes more of the reader’s ink for its quiet words, and still steps down', () => {
    expect(rail.selectors[0]).toContain(':root[data-theme-plate]');
    expect(rail.selectors[0]).toContain('workspace-tab-panel--dsp');
    expect(rail.declarations.get('--studio-t2-share')).toBe('92%');
    expect(rail.declarations.get('--studio-t3-share')).toBe('76%');
    expect(rail.declarations.get('--text-muted')).toContain(
      'var(--text-primary) 80%',
    );
  });
});
