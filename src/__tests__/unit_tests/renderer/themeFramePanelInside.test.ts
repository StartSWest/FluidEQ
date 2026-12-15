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
 * no theme.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const SHELL = ':root[data-theme-plate] .app-workspace:not(.is-app-full)';
const OPEN = `${SHELL}:not(.is-sound-pane-narrow) > .right-content.is-shown`;
const PANEL = `${OPEN} > .right-content__panel`;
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
  ['a theme with a seam', '13px'],
  ['a theme with none', '0px'],
])('the sound panel under %s', (_name, seam) => {
  const vars: Record<string, string> = {
    '--frame-gap': '6px',
    '--frame-half': '3px',
    '--plate-seam-room': seam,
  };
  const length = (rules: IRule[], selector: string, property: string) =>
    lengthOf(declared(rules, selector, property), vars);
  vars['--sound-pane-frame'] = declared(frame, SHELL, '--sound-pane-frame');

  const column = length(
    frame,
    `${SHELL}:not(.is-sound-pane-narrow)`,
    '--sound-pane-width',
  );
  const panelWidth = lengthOf(
    declared(
      frame,
      `${SHELL} > .right-content > .right-content__panel`,
      '--sound-pane-open',
      BESIDE,
    ),
    vars,
  );
  vars['--sound-pane-open'] = `${panelWidth}px`;
  const border = lengthOf(
    declared(frame, PANEL, 'border').replace(/\s+solid.*$/, ''),
    vars,
  );
  const rows = `${PANEL} > .right-content__scroll`;
  const rowLeft = border + length(frame, rows, 'margin-left');
  const rowRight = rowLeft + length(frame, rows, 'width');
  // The pane, in the column's own lengths (the panel is the column's width,
  // standing at its right).
  const paneLeft = length(frame, `${OPEN}::before`, 'left');
  const paneRight = column - length(frame, `${OPEN}::before`, 'right');
  const clear = seam === '0px' ? RIM : STITCH;

  it('fills its column, and no more: it reaches over no page', () => {
    expect(panelWidth).toBe(column);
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
      '--sound-pane-open': '330px',
    });
    expect(bare).toBe(329);
    expect(rowRight - rowLeft).toBe(bare);
  });

  it('stands the footer over the rim at the pane’s foot', () => {
    const foot =
      border +
      length(frame, `${PANEL} > .right-content__footer`, 'margin-bottom');
    const paneFoot = length(frame, `${OPEN}::before`, 'bottom');
    expect(foot).toBeGreaterThanOrEqual(paneFoot + clear);
  });
});

// Under the three-column width the panel opens over the page from its rail
// (Ivan, 2026-12-15, Jade temple and a walnut theme, the panel's top and foot
// circled: "when side is floating needs to respect same top and bottom gap").
describe.each([
  ['a theme with a seam', '13px'],
  ['a theme with none', '0px'],
])('the sound panel opened over the page under %s', (_name, seam) => {
  const vars: Record<string, string> = {
    '--frame-gap': '6px',
    '--frame-half': '3px',
    '--plate-seam-room': seam,
    '--sound-pane-frame': declared(frame, SHELL, '--sound-pane-frame'),
  };
  const OPENED = `${SHELL} > .right-content:is(.is-open, .is-sliding) > .right-content__panel`;
  const length = (selector: string, property: string) =>
    lengthOf(declared(frame, selector, property, OVER), vars);
  // The drawer's own width at a window wider than its 90vw.
  const panelWidth = lengthOf(
    declared(
      frame,
      `${SHELL} > .right-content > .right-content__panel`,
      '--sound-pane-open',
      OVER,
    ).replace(/min\(([\d.]+px),\s*[\d.]+vw\)/, '$1'),
    vars,
  );
  vars['--sound-pane-open'] = `${panelWidth}px`;
  const border = lengthOf(
    declared(frame, OPENED, 'border', OVER).replace(/\s+solid.*$/, ''),
    vars,
  );
  const rows = `${OPENED} > .right-content__scroll`;
  const rowLeft = border + length(rows, 'margin-left');
  const rowRight = rowLeft + length(rows, 'width');
  const clear = seam === '0px' ? RIM : STITCH;

  // A pane on the panel is placed from inside the panel's border.
  const place = (side: string) => border + length(`${OPENED}::before`, side);

  it('is a pane at the side panes’ places, a gap off the bars and the window’s edge', () => {
    expect(place('top')).toBe(8);
    expect(place('bottom')).toBe(10);
    expect(place('right')).toBe(6);
    expect(place('left')).toBe(3);
  });

  it('stands its rows inside the pane’s rim, and inside the stitch where there is one', () => {
    const paneLeft = place('left');
    const paneRight = panelWidth - place('right');
    expect(rowLeft).toBeGreaterThanOrEqual(paneLeft + clear);
    expect(rowRight).toBeLessThanOrEqual(paneRight - clear);
    // At the width they have with no theme: the drawer's 340px, less 1.
    expect(rowRight - rowLeft).toBe(339);
  });
});
