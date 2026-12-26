/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The worn theme dresses every control in the window (Ivan, 2026-12-16:
 * "dude la app no esta usando los switches de los temas WTF"): the faces
 * read the theme's dress (`_dress.scss`), and one sheet writes it from the
 * theme's mark (`ThemeControls.scss`). Held against the compiled CSS:
 * - every part a face reads is written by every mark on both windows, so
 *   no control is ever half dressed;
 * - with no theme nothing is written, and every face's own value stays;
 * - the dress is face only: lines inside the box, no drop shadow, and no
 *   size read through it, so nothing moves when a theme is put on;
 * - a DSP skin's own mark dresses its card; the rack's sheet no longer
 *   draws switches or sets of its own.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

// The sheet's rules that write the dress: the theme's tokens bring the
// window's shared keyframes into every sheet that reads them.
const dressSheet = styleRules(compileStylesheet('ThemeControls.scss'));
const FACE_SHEETS = [
  'Button.scss',
  'Switch.scss',
  '_segmented.scss',
  'Dropdown.scss',
  // The window's own fields, check boxes and radios, and every page's
  // buttons drawn with the faces.
  'App.scss',
  // The transport: the play bar, the Compact player, the Karaoke's keys.
  'NowPlayingBar.scss',
  'MiniPlayer.scss',
  'Karaoke.scss',
];
const faces = FACE_SHEETS.map((file) => ({
  file,
  rules: styleRules(compileStylesheet(file)),
}));

/** The dress parts a stylesheet's declarations read. */
const partsRead = (rules: IRule[]) =>
  new Set(
    rules.flatMap((rule) =>
      [...rule.declarations.values()].flatMap((value) =>
        [...value.matchAll(/var\(--dress-([a-z-]+)/g)].map((m) => m[1]),
      ),
    ),
  );

/** The dress parts a rule writes. */
const partsWritten = (rule: IRule) =>
  [...rule.declarations.keys()]
    .filter((name) => name.startsWith('--dress-'))
    .map((name) => name.slice('--dress-'.length));

/** A value split on its top-level commas, so `color-mix(a, b)` stays one. */
const topLevel = (value: string) => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let at = 0; at < value.length; at += 1) {
    if (value[at] === '(') {
      depth += 1;
    } else if (value[at] === ')') {
      depth -= 1;
    } else if (value[at] === ',' && depth === 0) {
      parts.push(value.slice(start, at).trim());
      start = at + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts;
};

const dress = dressSheet.filter((rule) => partsWritten(rule).length > 0);

const MARKS = ['key', 'capsule', 'line'];
const blockFor = (selector: string) =>
  dress.find((rule) => rule.selectors.includes(selector));

describe('the theme’s dress', () => {
  const read = new Set(faces.flatMap(({ rules }) => [...partsRead(rules)]));

  it('is read by every kind of control (the control)', () => {
    [
      'lit-face',
      'on-face',
      'line-face',
      'field-face',
      'track-face',
      'check-face',
      'switch-face',
      'knob',
      'knob-round',
      'radius',
      'play-gloss',
      'transport-face',
      'transport-on-image',
    ].forEach((part) => expect(read).toContain(part));
  });

  it('is written whole by every mark, on a dark window and a light one', () => {
    MARKS.forEach((mark) => {
      [
        `:root[data-frame-tabs=${mark}]`,
        `:root[data-frame-tabs=${mark}][data-window-ink=dark]`,
      ].forEach((selector) => {
        const block = blockFor(selector);
        expect(block).toBeDefined();
        const written = new Set(block ? partsWritten(block) : []);
        const missing = [...read].filter((part) => !written.has(part));
        expect({ selector, missing }).toEqual({ selector, missing: [] });
      });
    });
  });

  it('dresses a DSP skin’s card in the skin’s own mark, on both windows', () => {
    MARKS.forEach((mark) => {
      const card = dress.filter((rule) =>
        rule.selectors.some(
          (selector) =>
            selector.startsWith(`:root[data-rack-controls=${mark}]`) &&
            selector.endsWith('.dsp-stage > .dsp-card'),
        ),
      );
      expect(card).toHaveLength(2);
      card.forEach((rule) => {
        const written = new Set(partsWritten(rule));
        expect([...read].filter((part) => !written.has(part))).toEqual([]);
      });
    });
  });

  it('is written only while a theme or a DSP skin names a mark: with none, every face is its own', () => {
    expect(dress).toHaveLength(12);
    // Nothing else in the sheet is a rule of its own.
    expect(
      dressSheet.filter(
        (rule) =>
          !dress.includes(rule) &&
          rule.within.length === 0 &&
          !rule.selectors.every((selector) =>
            /^(from|to|\d+%)$/.test(selector),
          ),
      ),
    ).toEqual([]);
    dress.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toMatch(
          /^:root\[data-(frame-tabs|rack-controls)=(key|capsule|line)\]/,
        ),
      ),
    );
    // And every face that reads it says its own value beside it.
    faces.forEach(({ rules }) =>
      rules.forEach((rule) =>
        rule.declarations.forEach((value) =>
          [...value.matchAll(/var\(--dress-[a-z-]+(.)/g)].forEach((m) =>
            expect(m[1]).toBe(','),
          ),
        ),
      ),
    );
  });

  it('draws in lines inside the box: no drop shadow anywhere in it', () => {
    const shadows = dress.flatMap((rule) =>
      [...rule.declarations.entries()]
        .filter(([name]) => /relief/.test(name))
        .flatMap(([, value]) => topLevel(value)),
    );
    expect(shadows.length).toBeGreaterThan(20);
    const outside = shadows.filter(
      (shadow) => shadow !== 'none' && !shadow.startsWith('inset '),
    );
    expect(outside).toEqual([]);
    // The check sees a drop shadow for what it is.
    expect(
      topLevel('inset 0 1px 0 red, 0 2px 4px rgb(0 0 0 / 0.4)').filter(
        (shadow) => !shadow.startsWith('inset '),
      ),
    ).toHaveLength(1);
  });

  it('changes no size: only a face’s colour, edge colour, relief and corner read it', () => {
    const FACE = new Set([
      'background',
      'background-color',
      'background-image',
      'border',
      'border-color',
      'border-radius',
      'box-shadow',
      'color',
      // The credit's coin rings itself in its button's words.
      '--coin-ring',
      // The capsule's corner, which each key in it takes.
      '--capsule-key-radius',
      '--coin-rim-low',
    ]);
    const reads = faces.flatMap(({ file, rules }) =>
      rules.flatMap((rule) =>
        [...rule.declarations.entries()]
          .filter(([, value]) => value.includes('var(--dress-'))
          .map(([name, value]) => ({ file, rule, name, value })),
      ),
    );
    expect(reads.length).toBeGreaterThan(30);
    const offenders = reads.filter(({ rule, name, value }) => {
      if (FACE.has(name)) {
        // An edge keeps its own width: only its colour is dressed.
        return name === 'border' && !value.startsWith('1px solid ');
      }
      // The switch's block, inside its track: as wide as it is tall where
      // the mark is a capsule, and its travel to match. The track keeps its
      // size.
      return !(
        (name === 'width' || name === 'left') &&
        rule.selectors.every((selector) => selector.endsWith('.switch-button'))
      );
    });
    expect(offenders.map(({ file, name }) => `${file} ${name}`)).toEqual([]);
  });

  it('makes the switch’s block round only where the mark is a capsule, and puts the fader’s cap on a key', () => {
    MARKS.forEach((mark) => {
      const block = blockFor(`:root[data-frame-tabs=${mark}]`);
      expect(block?.declarations.get('--dress-knob-round')).toBe(
        mark === 'capsule' ? '1' : '0',
      );
      expect(
        block?.declarations.get('--dress-knob')?.includes('--cap-face-rest'),
      ).toBe(mark === 'key');
    });
    // With no theme the block is the window's own half block: the round
    // knob's share is nothing.
    const knob = faces
      .find(({ file }) => file === 'Switch.scss')
      ?.rules.find((rule) =>
        rule.selectors.includes('.switch-label .switch-button'),
      );
    expect(knob?.declarations.get('width')).toContain(
      'var(--dress-knob-round, 0)',
    );
  });
});

describe('the transport under a theme', () => {
  const TRANSPORT =
    /now-playing-bar__|karaoke-transport__|player-dock__|player-fold__/;
  const reading = (pattern: RegExp) =>
    faces.flatMap(({ file, rules }) =>
      rules
        .filter((rule) =>
          [...rule.declarations.values()].some((value) => pattern.test(value)),
        )
        .map((rule) => ({ file, rule })),
    );

  it('dresses only the transport’s keys: no tool row reads it', () => {
    const keys = reading(/var\(--dress-(transport|play)-/);
    // The control: the play bar's, the Compact player's and the Karaoke's.
    expect(keys.length).toBeGreaterThan(20);
    ['NowPlayingBar.scss', 'MiniPlayer.scss', 'Karaoke.scss'].forEach((file) =>
      expect(keys.some((key) => key.file === file)).toBe(true),
    );
    const elsewhere = keys.flatMap(({ file, rule }) =>
      rule.selectors
        .filter((selector) => !TRANSPORT.test(selector))
        .map((selector) => `${file} ${selector}`),
    );
    expect(elsewhere).toEqual([]);
  });

  it('leaves the options menu’s rows, Surprise me and a lit favourite their own faces', () => {
    const toggles = reading(/var\(--dress-transport-/).flatMap(({ rule }) =>
      rule.selectors.filter((selector) =>
        selector.includes('.now-playing-bar__toggle'),
      ),
    );
    expect(toggles.length).toBeGreaterThan(0);
    toggles.forEach((selector) =>
      expect(selector).toMatch(
        /^\.now-playing-bar__toggle:not\(\.now-playing-bar__options \*, \.now-playing-bar__surprise, \.now-playing-bar__favorite\.is-on\)/,
      ),
    );
  });

  it('never lays its relief over keyboard focus, at rest or in any state', () => {
    const states = reading(
      /var\(--dress-transport-(relief|relief-hover|relief-press|on-relief),/,
    );
    // The control: the rest, hover, held and latched reliefs are all read.
    expect(states.length).toBeGreaterThan(10);
    states.forEach(({ rule }) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toMatch(/:not\([^)]*:focus-visible/),
      ),
    );
  });

  // The bar's toggles are dressed under a selector that outweighs their own
  // (it leaves out the menu's rows): their colour under the pointer is said
  // again there, and must not reach a toggle that is on.
  it('keeps a latched toggle’s glyph its own under the pointer', () => {
    const hoverInk = faces.flatMap(({ rules }) =>
      rules.filter(
        (rule) =>
          rule.declarations.get('color') === 'var(--text-primary)' &&
          rule.selectors.some(
            (selector) =>
              selector.startsWith(
                '.now-playing-bar__toggle:not(.now-playing-bar__options *',
              ) && selector.includes(':hover'),
          ),
      ),
    );
    expect(hoverInk.length).toBeGreaterThan(0);
    hoverInk.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toContain('[aria-pressed=true]'),
      ),
    );
  });
  // Ivan, 2026-12-17: the bar's keys take the theme's shape, as the other
  // controls do: a rounded square on a key, round on a capsule, square on a
  // line. With no theme each key keeps its own corner.
  it('gives the keys the mark’s corner, and each key its own with no theme', () => {
    const corners = Object.fromEntries(
      MARKS.map((mark) => {
        const block = blockFor(`:root[data-frame-tabs=${mark}]`);
        return [
          mark,
          [
            block?.declarations.get('--dress-transport-radius'),
            block?.declarations.get('--dress-play-radius'),
          ],
        ];
      }),
    );
    // Each capped by the corner a theme names for its panes.
    const capped = (own: string) => `min(${own}, var(--theme-corner, ${own}))`;
    // The tabs' own corner already falls back to the theme's corner too
    // (`--frame-tabs-radius`'s default, the theme corner cap).
    const tabs = 'var(--frame-tabs-radius, min(6px, var(--theme-corner, 6px)))';
    expect(corners).toEqual({
      key: [
        capped(tabs),
        // Sass writes the sum bare inside min(), as CSS allows.
        `min(${tabs} + 4px, var(--theme-corner, calc(${tabs} + 4px)))`,
      ],
      capsule: [capped('50%'), capped('50%')],
      line: [capped('2px'), capped('2px')],
    });
    // The control: the keys do read the corner, with today's beside it (the
    // Compact player's shuffle keeps its rounded square, its play its disc).
    const reads = faces.flatMap(({ rules }) =>
      rules.flatMap((rule) =>
        [rule.declarations.get('border-radius') ?? ''].filter((value) =>
          /var\(--dress-(transport|play)-radius/.test(value),
        ),
      ),
    );
    // Its 8px is capped by the theme's corner as well, and is 8px with none.
    expect(reads).toContain(
      'var(--dress-transport-radius, min(8px, var(--theme-corner, 8px)))',
    );
    expect(reads).toContain('var(--dress-play-radius, 50%)');
  });
});

describe('the rack’s own sheet under a theme', () => {
  const rack = styleRules(compileStylesheet('ThemeDspControls.scss'));

  it('no longer draws switches or sets of choices: the window’s dress does, here as anywhere', () => {
    const own = rack.flatMap((rule) =>
      rule.selectors.filter((selector) =>
        /\.switch-|\.segmented/.test(selector),
      ),
    );
    expect(own).toEqual([]);
  });

  it('still marks the rack’s own picks (the control)', () => {
    expect(
      rack.some((rule) =>
        rule.selectors.some((selector) =>
          selector.includes('.dsp-phase-mode.is-selected'),
        ),
      ),
    ).toBe(true);
  });
});
