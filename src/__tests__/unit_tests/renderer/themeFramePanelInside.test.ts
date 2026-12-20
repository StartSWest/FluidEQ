/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the sound panel shows stands inside its pane (Ivan, 2026-12-15, the
 * panel open in a stitched theme, its right side circled: "make sure to fix
 * some of them so those panes get inside"). The pane stands half a gap in from
 * the page and a whole gap in from the window's edge, while the panel's rows
 * were laid out at the panel's whole width: every section ran on under the
 * rim, and over the stitch, to the window's edge.
 *
 * jsdom lays nothing out, so the lengths the sheet writes are worked out here
 * as the browser would, for a theme with a seam and one without, and the rows
 * are held inside the rim's lines and the stitch, at the width they have with
 * no theme. Beside the page and opened over it alike, and in every state of
 * the fold: the pane is drawn on the panel, which only slides (Ivan, the same
 * day: "when the side pane is opening it shows no gap ... with the theme bg
 * from the start").
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const SHELL = ':root[data-theme-plate] .app-workspace:not(.is-app-full)';
const PANEL = `${SHELL} > .right-content > .right-content__panel`;
// Shown, or on its way in or out: the pane goes with the panel.
const MOVING = `${SHELL} > .right-content:is(.is-shown, .is-sliding) > .right-content__panel`;
const RIM = 2; // the rim's edge and a bevel's inner line
const STITCH = 7; // the seam's line, `outline-offset: -7px`

/**
 * A length as the browser resolves it: custom properties from `vars` (or their
 * fallback), then the arithmetic of `calc()`, in px.
 */
const lengthOf = (value: string, vars: Record<string, string>): number => {
  let text = value;
  // Innermost `var()` first, so a fallback holding one resolves too.
  const VAR = /var\((--[a-z-]+)(?:,\s*([^()]*))?\)/;
  for (let match = VAR.exec(text); match; match = VAR.exec(text)) {
    const [whole, name, fallback] = match;
    const resolved = vars[name] ?? fallback;
    if (resolved === undefined) {
      throw new Error(`${name} has no value in ${value}`);
    }
    text = text.replace(whole, `(${resolved})`);
  }
  const tokens =
    text
      .replace(/calc/g, '')
      .replace(/px/g, '')
      .match(/\d*\.?\d+|[-+*/()]/g) ?? [];
  let at = 0;
  const expression = (): number => {
    let total = term();
    while (tokens[at] === '+' || tokens[at] === '-') {
      const sign = tokens[at] === '+' ? 1 : -1;
      at += 1;
      total += sign * term();
    }
    return total;
  };
  const term = (): number => {
    let total = factor();
    while (tokens[at] === '*' || tokens[at] === '/') {
      const times = tokens[at] === '*';
      at += 1;
      const next = factor();
      total = times ? total * next : total / next;
    }
    return total;
  };
  const factor = (): number => {
    const token = tokens[at];
    at += 1;
    if (token === '(') {
      const inside = expression();
      at += 1; // ')'
      return inside;
    }
    if (token === '-') {
      return -factor();
    }
    return Number(token);
  };
  const result = expression();
  if (at !== tokens.length || Number.isNaN(result)) {
    throw new Error(`could not read ${value}`);
  }
  return result;
};

const frame = styleRules(compileStylesheet('ThemeFrame.scss'));
const app = styleRules(compileStylesheet('App.scss'));

const BESIDE = 'min-width: 1561px';
const OVER = 'max-width: 1560px';

/** One declaration, in the media query `at` names where it is given. */
const declared = (
  rules: IRule[],
  selector: string,
  property: string,
  at?: string,
) => {
  const values = rules
    .filter((rule) => rule.selectors.includes(selector))
    .filter((rule) => at === undefined || rule.within.join(' ').includes(at))
    .map((rule) => rule.declarations.get(property))
    .filter((value): value is string => value !== undefined);
  if (values.length !== 1) {
    throw new Error(`${selector} { ${property} } found ${values.length} times`);
  }
  return values[0];
};

describe.each([
  ['beside the page', 'a theme with a seam', BESIDE, '13px'],
  ['beside the page', 'a theme with none', BESIDE, '0px'],
  ['opened over the page', 'a theme with a seam', OVER, '13px'],
  ['opened over the page', 'a theme with none', OVER, '0px'],
])('the sound panel %s under %s', (_where, _name, at, seam) => {
  const vars: Record<string, string> = {
    '--frame-gap': '6px',
    '--frame-half': '3px',
    '--plate-seam-room': seam,
    '--sound-pane-frame': declared(frame, SHELL, '--sound-pane-frame'),
  };
  const length = (selector: string, property: string, media?: string) =>
    lengthOf(declared(frame, selector, property, media), vars);
  // The drawer's own width at a window wider than its 90vw.
  const panelWidth = lengthOf(
    declared(frame, PANEL, '--sound-pane-open', at).replace(
      /min\(([\d.]+px),\s*[\d.]+vw\)/,
      '$1',
    ),
    vars,
  );
  vars['--sound-pane-open'] = `${panelWidth}px`;
  const rows = `${PANEL} > .right-content__scroll`;
  const rowLeft = length(rows, 'margin-left');
  const rowRight = rowLeft + length(rows, 'width');
  const pane = `${MOVING}::before`;
  const paneLeft = length(pane, 'left');
  const paneRight = panelWidth - length(pane, 'right');
  const clear = seam === '0px' ? RIM : STITCH;

  it('draws its pane on the panel, at the side panes’ places, while it is shown and while it slides', () => {
    expect(declared(frame, pane, 'top')).toBe('var(--frame-top, 8px)');
    expect(declared(frame, pane, 'bottom')).toBe('var(--frame-foot, 10px)');
    expect(declared(frame, pane, 'right')).toBe('var(--frame-gap)');
    expect(declared(frame, pane, 'left')).toBe('var(--frame-half)');
    // On the window's ground from the first frame: the panel lays it under
    // its pane, whatever it crosses.
    expect(declared(frame, MOVING, 'background')).toContain(
      '--theme-ground-layers',
    );
  });

  it('stands its rows inside the rim, and inside the stitch where there is one', () => {
    expect(rowLeft).toBeGreaterThanOrEqual(paneLeft + clear);
    expect(rowRight).toBeLessThanOrEqual(paneRight - clear);
  });

  it('keeps the rows at the width they have with no theme', () => {
    // Positive control: the width the rows take with no frame, at the
    // panel's own width.
    const [rowsBare] = app.filter(
      (rule) =>
        rule.within.length === 0 &&
        rule.selectors.join() ===
          '.right-content__scroll,.right-content__footer' &&
        rule.declarations.has('width'),
    );
    const bare = lengthOf(rowsBare.declarations.get('width') ?? '', {
      '--sound-pane-open': at === BESIDE ? '330px' : '340px',
    });
    expect(bare).toBe(at === BESIDE ? 329 : 339);
    expect(rowRight - rowLeft).toBe(bare);
  });

  it('stands the footer over the rim at the pane’s foot', () => {
    const foot = length(`${PANEL} > .right-content__footer`, 'margin-bottom');
    expect(foot).toBeGreaterThanOrEqual(10 + clear);
  });

  it('gives the panel no border: its button keeps one place, folded or open', () => {
    const borders = frame.filter(
      (rule) =>
        // The panel's own box, not the pane drawn on it.
        rule.selectors.some(
          (selector) =>
            selector.includes('.right-content__panel') &&
            !selector.includes('::'),
        ) &&
        [...rule.declarations.keys()].some((key) => key.startsWith('border')),
    );
    expect(borders).toEqual([]);
  });
});

describe('the sound panel’s column beside the page', () => {
  it('is as wide as the panel, and no wider: the panel reaches over no page', () => {
    const vars = {
      '--frame-gap': '6px',
      '--frame-half': '3px',
      '--plate-seam-room': '13px',
      '--sound-pane-frame': declared(frame, SHELL, '--sound-pane-frame'),
    };
    const column = lengthOf(
      declared(
        frame,
        `${SHELL}:not(.is-sound-pane-narrow)`,
        '--sound-pane-width',
        BESIDE,
      ),
      vars,
    );
    const panel = lengthOf(
      declared(frame, PANEL, '--sound-pane-open', BESIDE),
      vars,
    );
    expect(panel).toBe(column);
  });
});

// A theme's own gap (`layout.gap`, Ivan 2026-12-15: "joined or floating ...
// a single UI or having islands"): the rows stand inside at every gap, and
// keep their width.
describe.each([0, 12])('the sound panel under a gap of %ipx', (gap) => {
  const vars: Record<string, string> = {
    '--frame-gap': `${gap}px`,
    '--frame-half': `${gap / 2}px`,
    '--plate-seam-room': '13px',
    '--sound-pane-frame': declared(frame, SHELL, '--sound-pane-frame'),
  };
  const length = (selector: string, property: string) =>
    lengthOf(declared(frame, selector, property), vars);
  const panelWidth = lengthOf(
    declared(frame, PANEL, '--sound-pane-open', BESIDE),
    vars,
  );
  vars['--sound-pane-open'] = `${panelWidth}px`;
  const rows = `${PANEL} > .right-content__scroll`;

  it('stands its rows inside the stitch, at the width they have with no theme', () => {
    const rowLeft = length(rows, 'margin-left');
    const rowRight = rowLeft + length(rows, 'width');
    expect(rowLeft).toBeGreaterThanOrEqual(
      length(`${MOVING}::before`, 'left') + STITCH,
    );
    expect(rowRight).toBeLessThanOrEqual(
      panelWidth - length(`${MOVING}::before`, 'right') - STITCH,
    );
    expect(rowRight - rowLeft).toBe(329);
  });
});
