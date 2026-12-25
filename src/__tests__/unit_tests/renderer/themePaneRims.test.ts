/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Every page in a worn theme wears the same rim, and the Mic page's stage is
 * the rack's (Ivan, 2026-12-17, Deep sea: "all other center pane doent have
 * border just main eq and dsp want all to have same as dsp", "also graph when
 * open on dsp doesn't have the border"; Marble and gold: the Mic page's card
 * and graph "needs to be all like dsp page", its top "not same as all
 * pages", Add computer and the processing delay's readout cut at their
 * sides). jsdom paints nothing, so the rules as compiled are held here, each
 * beside the case it must leave alone.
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
const dsp = own('Dsp.scss');
const mic = own('Mic.scss');
const controls = own('ThemeControls.scss');
const composer = own('StudioChatComposer.scss');
const modeSwitch = own('WindowModeSwitch.scss');
const rails = own('ThemeRails.scss');
const app = own('App.scss');

const where = (rules: IRule[], test: (selector: string) => boolean) =>
  rules.filter((rule) => rule.selectors.some(test));
const first = (rules: IRule[], property: string) =>
  rules.map((rule) => rule.declarations.get(property)).find(Boolean);

describe('the rim of a worn theme’s centre pane', () => {
  it('is drawn over every page and the graph, on the layer over them', () => {
    const offPlate = (end: string) =>
      where(
        frame,
        (selector) =>
          selector.startsWith(
            ':root[data-theme-plate]:not(.is-scene-column)',
          ) && selector.endsWith(end),
      );
    expect(first(offPlate('::after'), 'border')).toContain('var(--pane-rim');
    expect(first(offPlate('::after'), 'box-shadow')).toContain(
      'var(--pane-rim-inner',
    );
    // Control: the layer under the page gives its rim up, or a dark edge's
    // colour would be laid twice.
    expect(first(offPlate('::before'), 'border-color')).toBe('transparent');
  });

  it('is drawn over the plate’s boxes too, the rack’s graph card among them', () => {
    const over = where(
      plate,
      (selector) =>
        selector.startsWith(':root[data-theme-plate]:not(.is-scene-column)') &&
        selector.endsWith('::after'),
    );
    expect(first(over, 'border')).toContain('var(--pane-rim');
    // Control: a joined theme draws no rim, over or under.
    const joined = where(
      plate,
      (selector) =>
        selector.startsWith(':root[data-theme-plate][data-frame-joined]') &&
        selector.endsWith('::after'),
    );
    expect(first(joined, 'border-color')).toBe('transparent');
  });
});

describe('the Mic page’s stage under a worn theme', () => {
  it('names its stage on the plate and sets its voice picture in a screen, as the rack’s page does', () => {
    const plateRule = dsp.find(
      (rule) =>
        rule.declarations.has('background') &&
        rule.selectors.some((selector) =>
          selector.endsWith('.dsp-stage .dsp-card-title.is-visually-hidden'),
        ),
    );
    expect(plateRule?.declarations.get('background')).toContain(
      '--stage-name-fill',
    );
    expect(plateRule?.selectors.join()).toContain('.mic-page');
    const screen = where(dsp, (selector) =>
      selector.includes('.mic-live-picture__canvas'),
    );
    expect(first(screen, 'background')).toContain('var(--stage-screen)');
    // Control: only the pages' stages wear it, never a bare one (Help's
    // figures draw their stages' heads their own way).
    expect(
      plateRule?.selectors.every((selector) =>
        selector.startsWith(':is(.dsp-studio, .mic-page, .gaming-lab)'),
      ),
    ).toBe(true);
  });

  it('hangs the mic and the profile from the header’s top line, where every page’s first row stands', () => {
    expect(
      first(
        where(mic, (s) => s === '.mic-head__pick'),
        'align-self',
      ),
    ).toBe('start');
    // Control: the wave beside them is the band's one 32px row (the
    // page rules of 2026-12-17: the top row one 32px row in the 48px band).
    expect(
      first(
        where(mic, (s) => s === '.mic-picture__canvas'),
        'height',
      ),
    ).toBe('32px');
  });
});

describe('a worn theme’s slots and switched-on keys', () => {
  const dressOf = (mark: string, part: string) =>
    first(
      where(
        controls,
        (selector) => selector === `:root[data-frame-tabs=${mark}]`,
      ),
      `--dress-${part}`,
    ) ?? '';

  it('have an edge all round, as the ordinary key has', () => {
    expect(dressOf('key', 'field-relief')).toContain('inset 0 0 0 1px');
    expect(dressOf('key', 'on-relief')).toContain('inset 0 0 0 1px');
    // Control: a line theme's field is a word on its line, with no box.
    expect(dressOf('line', 'field-relief')).not.toContain('inset 0 0 0 1px');
  });
});

describe('Tune with AI’s pane under a worn theme', () => {
  it('stands in the centre pane on every page, under its rim', () => {
    const pane = where(
      plate,
      (selector) =>
        selector.startsWith(':root[data-theme-plate]:not(.is-scene-column)') &&
        /\[data-sound-chat=.?beside.?\] > \.sound-chat-column$/.test(
          selector,
        ) &&
        !selector.includes('data-frame-joined') &&
        !selector.includes('library-page'),
    );
    expect(first(pane, 'border-right-color')).toBe('transparent');
    // Not the rack's page alone: no page named in the selector.
    expect(pane[0].selectors.join()).not.toContain('workspace-tab-panel--dsp');
    // Control: the rim's layer stands at the pane's level, drawn after it.
    const rim = where(
      frame,
      (selector) =>
        selector.startsWith(':root[data-theme-plate]:not(.is-scene-column)') &&
        selector.endsWith('::after') &&
        !selector.includes('data-frame'),
    );
    expect(first(rim, 'z-index')).toBe('3');
  });

  it('writes in a box with one edge, the chat box’s own', () => {
    const field = where(composer, (s) => s === '.studio-chat__box textarea');
    expect(first(field, 'box-shadow')).toBe('none');
    // Control: the box around it keeps its edge.
    expect(
      first(
        where(composer, (s) => s === '.studio-chat__box'),
        'border',
      ),
    ).toBeTruthy();
  });
});

describe('the title bar’s switch between the app and the compact player', () => {
  it('is the worn theme’s row of choices, its chosen side the theme’s switch that is on', () => {
    const well = where(modeSwitch, (sel) => sel === '.window-mode-switch');
    expect(first(well, 'background')).toBe('var(--dress-track-face, none)');
    const slider = where(
      modeSwitch,
      (sel) => sel === '.window-mode-switch::before',
    );
    expect(first(slider, 'background')).toContain('var(--dress-on-face');
    // Control: with no theme the slider keeps the lit fill it always had.
    expect(first(slider, 'background')).toContain('var(--accent) 22%');
  });
});

describe('the window’s own keys under a worn theme', () => {
  it('stand in the theme’s track, and close’s danger is a red of the theme’s tone', () => {
    const housing = where(rails, (sel) =>
      sel.endsWith('.window-titlebar .window-titlebar__controls'),
    );
    expect(first(housing, 'background')).toContain('--dress-track-face');
    const close = where(rails, (sel) =>
      sel.endsWith('.window-control--close:hover:not(:disabled)'),
    );
    expect(first(close, 'background')).toContain('from var(--accent)');
    // Control: with no theme close keeps Windows' own red.
    expect(
      first(
        where(
          app,
          (sel) => sel === '.window-control--close:hover:not(:disabled)',
        ),
        'background',
      ),
    ).not.toContain('--accent');
  });
});

describe('a theme that names its own "on"', () => {
  it('lights its keys and its switches in the fill of its open tab, where that is a colour', () => {
    const values = (property: string) =>
      controls
        .map((rule) => rule.declarations.get(property))
        .filter((value): value is string => value !== undefined);
    const own = 'var(--frame-lit-fill, var(--accent))';
    expect(values('--dress-lit-face').some((v) => v.endsWith(own))).toBe(true);
    expect(values('--dress-on-face').some((v) => v.endsWith(own))).toBe(true);
    expect(
      values('--dress-switch-on-face').some((v) =>
        v.startsWith(
          'linear-gradient(var(--frame-lit-fill, transparent), var(--frame-lit-fill, transparent))',
        ),
      ),
    ).toBe(true);
    // Control: a key's "on" is its plate, never the tab's fill.
    expect(
      values('--dress-on-face').some((v) => !v.includes('--frame-lit-fill')),
    ).toBe(true);
  });
});

describe("the rack page's head on a theme's plate", () => {
  it("ends on the theme's rule, the line the EQ page's head ends on", () => {
    const bar = where(plate, (sel) => sel.endsWith(' .dsp-studio__bar'));
    expect(first(bar, 'border-bottom')).toBe(
      '1px solid var(--frame-page-rule, transparent)',
    );
    expect(first(bar, 'background')).toBe(
      'var(--frame-page-band, none) padding-box',
    );
    // And the graph's screen is ruled with the same pixel.
    const screen = where(plate, (sel) =>
      sel.endsWith('> .graph-wrapper > .graph-plot'),
    );
    expect(first(screen, 'border')).toBe('solid var(--stage-rule)');
    // As tall as the EQ page's head, its 4px of air inside that height: with
    // none the picker stood on the card's top edge once the row broke (Ivan,
    // 2026-12-23: "why dsp select is no top gap").
    const line = where(plate, (sel) =>
      sel.endsWith(' .dsp-studio .dsp-header-line'),
    );
    expect(first(line, 'min-height')).toBe('46px');
    expect(first(line, 'padding-block')).toBe('4px');
    expect(first(line, 'box-sizing')).toBe('border-box');
    // The stage list draws no rule down its side, and the card takes the
    // panes' corner.
    const rail = where(plate, (sel) => sel.endsWith(' .studio-rail'));
    expect(first(rail, 'border-right-color')).toBe('transparent');
    const card = where(plate, (sel) => sel.endsWith(' .dsp-card'));
    expect(first(card, 'border-radius')).toContain('--frame-radius');
    // Control: the EQ page's head draws no line of its own over the screen.
    const head = where(plate, (sel) => sel.endsWith('> .center-head'));
    expect(first(head, 'border-bottom')).toBeUndefined();
  });
});

describe('the compact player under a worn theme', () => {
  const amp = own('MiniPlayer.scss');
  const value = (test: (sel: string) => boolean, property: string) =>
    first(where(amp, test), property);

  it('dresses its switch and title keys, lights play as the bar does and keeps its rules visible', () => {
    expect(
      value(
        (sel) => sel.endsWith('.player-title__controls > .window-mode-switch'),
        'border-radius',
      ),
    ).toContain('--dress-radius');
    expect(
      value(
        (sel) =>
          sel.includes('.is-euphoric') && sel.endsWith('.player-dock__play'),
        'background-image',
      ),
    ).toBe('var(--control-fill)');
    expect(
      value((sel) => sel.endsWith('[data-theme-plate]'), '--player-rule'),
    ).toContain('var(--text-primary)');
    // Control: with no theme the rules stay mixed from the panel's colour.
    expect(
      amp
        .map((rule) => rule.declarations.get('--player-rule'))
        .filter(Boolean)
        .some((v) => String(v).includes('--surface-panel')),
    ).toBe(true);
  });
});

describe("the EQ pages' row of pages under a worn theme", () => {
  it("stands in the page in the same box as the EQ page's head over the graph", () => {
    const band = own('ThemeSurfaceInk.scss');
    const row = where(
      band,
      (sel) =>
        sel.startsWith(':root[data-theme-frame]') &&
        sel.endsWith('.workspace-tab-panel > .workspace-section-header'),
    );
    expect(first(row, 'margin-inline')).toBe('-13px');
    expect(first(row, 'min-height')).toBe('47px');
    expect(first(row, 'padding')).toBe('2.5px 13px 3.5px');
    // Control: with no theme the row keeps the page's sides.
    expect(
      band.some((rule) =>
        rule.selectors.some(
          (sel) =>
            !sel.startsWith(':root[data-') &&
            sel.endsWith('.workspace-section-header') &&
            rule.declarations.has('margin-inline'),
        ),
      ),
    ).toBe(false);
  });
});

describe('the open tab on a theme whose lit things are its plate', () => {
  const lit = own('ThemeLit.scss');
  const open = (sel: string) =>
    sel.includes('[data-frame-lit=plate]') &&
    sel.endsWith('.workspace-pill.is-active::before');

  it('is a raised key with a bright foot, not the band it stands on', () => {
    const keys = where(lit, open);
    // Both windows: the dark ink's and the light ink's.
    expect(keys).toHaveLength(2);
    keys.forEach((rule) => {
      expect(rule.declarations.get('box-shadow')).toMatch(
        /inset 0 calc\(-1 \* 2px\) 0/,
      );
      expect(rule.declarations.get('background')).toContain('--plate-band');
    });
    // Control: a theme lit in its accent keeps the marks' own key.
    expect(
      where(
        lit,
        (sel) =>
          !sel.includes('data-frame-lit') &&
          sel.endsWith('.workspace-pill.is-active::before'),
      ),
    ).toEqual([]);
  });
});
