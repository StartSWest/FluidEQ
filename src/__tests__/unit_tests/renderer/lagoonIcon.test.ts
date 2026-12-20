/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One set of colours for the icon and the app (Ivan, 2026-09-26: "wave
 * lagoon", "the icon remain the same", "i wanna see app colors match more the
 * icon"). Lagoon is written in four places — the palette the scripts draw
 * with, the stylesheet's root tokens, the logo tile's edge and the icon file
 * — and nothing makes them agree but this.
 *
 * The node environment, because Sass resolves its browser build under jsdom's
 * export conditions and that one cannot read files.
 */

import fs from 'fs';
import path from 'path';
import { compile } from 'sass';
import { LAGOON } from '../../../renderer/utils/rainbowPalette';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const STYLES_DIR = path.join(ROOT, 'src', 'renderer', 'styles');

const css = (file: string) =>
  compile(path.join(STYLES_DIR, file), {
    loadPaths: [STYLES_DIR],
    quietDeps: true,
  }).css;

/** The body of the first top-level rule whose selector is exactly `selector`. */
const ruleBody = (sheet: string, selector: string): string => {
  const at = `\n${sheet}`.indexOf(`\n${selector} {`);
  if (at < 0) {
    throw new Error(`no ${selector} rule`);
  }
  return sheet.slice(at, sheet.indexOf('}', at));
};

/**
 * Every top-level rule whose selector is exactly `selector`, joined: Sass
 * splits one rule wherever a mixin emits a nested block, so the first can be
 * the layout alone.
 */
const ruleBodies = (sheet: string, selector: string): string => {
  const bodies: string[] = [];
  let from = 0;
  for (;;) {
    const at = `\n${sheet}`.indexOf(`\n${selector} {`, from);
    if (at < 0) {
      break;
    }
    bodies.push(sheet.slice(at, sheet.indexOf('}', at)));
    from = at + 1;
  }
  if (bodies.length === 0) {
    throw new Error(`no ${selector} rule`);
  }
  return bodies.join('\n');
};

describe('Lagoon, everywhere it is written', () => {
  it('is what the stylesheet puts on the root, stop for stop', () => {
    const root = ruleBody(css('Rainbow.scss'), ':root');
    LAGOON.forEach((stop, index) => {
      expect(root).toContain(`--rainbow-${index + 1}: ${stop};`);
    });
  });

  it('edges every logo tile in the dialogs, in order', () => {
    const mark = ruleBody(css('App.scss'), '.brand-mark');
    expect(mark).toContain(`linear-gradient(135deg, ${LAGOON.join(', ')})`);
  });

  // The header's is the one exception (Ivan, 2026-09-26: "the app icon on
  // the top needs to follow theme too"): its edge and wave read the window's
  // colours — the accent's smooth run, in Rainbow mode as well, where the
  // palette taken whole ran the edge through seven colours (2026-09-27:
  // "make logo and title rainbow color more smooth").
  // Since 2026-11-26 the logo is the first stretch of the one gradient the
  // header's name continues ("one logo ... the text color ... needs to match
  // that updated logo fluidly"): from the accent's greener end toward the
  // accent, never Lagoon's fixed stops.
  it('is not what the header’s logo is drawn in', () => {
    const sheet = css('SignalBrand.scss');
    const header = ruleBody(sheet, '.brand-mark.brand-mark--signal');
    expect(header).toContain('--logo-1: var(--accent-start)');
    expect(header).toContain(
      '--logo-5: color-mix(in oklab, var(--accent-start), var(--accent)',
    );
    expect(header).not.toContain(LAGOON[0]);
    expect(sheet).not.toContain(
      'html.is-euphoric .brand-mark.brand-mark--signal',
    );
  });

  // The name runs the window's colours as one ramp — the accent's greener
  // end, the accent, the window's second colour (Ivan, 2026-11-26) — which a
  // visualizer or Colourful mode leans toward its own colours. The tail
  // carries the same stops, so it keeps them in the amp's header, which has
  // no `.header-wordmark` around it.
  it('is not what the header’s name is drawn in', () => {
    const sheet = css('SignalBrand.scss');
    const name = ruleBody(
      sheet,
      '.wordmark-letters,\n.header-wordmark,\n.header-wordmark__tail',
    );
    expect(name).toContain('--wordmark-from: var(--accent-start)');
    expect(name).toContain('--wordmark-mid: var(--accent)');
    expect(name).toContain('--wordmark-to: var(--active)');
    expect(name).not.toContain(LAGOON[0]);
    expect(sheet).not.toContain('html.is-euphoric .header-wordmark');
  });

  it('is the icon file’s edge', () => {
    const svg = fs.readFileSync(path.join(ROOT, 'assets', 'icon.svg'), 'utf8');
    const edge = svg.slice(svg.indexOf('id="edge"'));
    const stops = [...edge.matchAll(/stop-color="(#[0-9a-f]{6})"/g)]
      .slice(0, LAGOON.length)
      .map((match) => match[1]);
    expect(stops).toEqual([...LAGOON]);
  });
});

// Flat outside Rainbow mode, the span only in it (Ivan, 2026-09-27: "when
// rainbow mode is off make buttons flat, no gradient"), and a split button's
// arrow the colour its button ends in: one colour on one pill.
describe('the filled controls', () => {
  it('are the accent, flat, and the span only in Rainbow mode', () => {
    const app = css('App.scss');
    const root = ruleBody(app, ':root');
    expect(root).toContain(
      '--control-fill: linear-gradient(var(--accent) 0 0)',
    );
    expect(root).toContain('--control-end: var(--accent)');
    const rainbow = ruleBody(app, ':root.is-euphoric');
    expect(rainbow).toContain('--control-fill: var(--accent-fill)');
    expect(rainbow).toContain('--control-end: var(--accent-end)');
    // Positive control: the span itself is still there for Rainbow to use.
    expect(root).toMatch(/--accent-fill: linear-gradient\(\s*100deg/);
    // A solid key wears the span in Rainbow mode: the Karaoke's Play, a
    // play disc as the Compact player's is (`play-disc`, 2026-12-11), one
    // flat colour elsewhere.
    expect(
      ruleBody(
        css('Karaoke.scss'),
        ':root.is-euphoric .karaoke-transport__buttons .button.karaoke-transport__play',
      ),
    ).toContain('var(--control-fill)');
    expect(
      ruleBody(
        css('Karaoke.scss'),
        '.karaoke-transport__buttons .button.karaoke-transport__play',
      ),
      // No picture of its own: only a worn theme's gloss (`play-key-dress`),
      // none with no theme.
    ).toContain('background-image: var(--dress-play-gloss, none)');
    // The suggested action is the EQ mode panel's lit segment (Ivan,
    // 2026-11-17: "for buttons I'm more inclined to this type of buttons"),
    // a tint of the accent that Colourful mode leaves alone, as it leaves
    // the segments. A worn theme may dress it (`_dress.scss`); with none,
    // its own tint is the face.
    const button = ruleBodies(css('Button.scss'), '.button');
    expect(button).toContain(
      'background: var(--dress-lit-face, color-mix(in srgb, var(--accent) 22%, transparent))',
    );
    expect(button).not.toContain('fill)');
    // A switch on is the accent itself, flat (`Switch.scss`): nothing of
    // Rainbow's span reaches it.
    expect(
      ruleBody(css('Switch.scss'), '.switch-checkbox:checked + .switch-label'),
    ).not.toContain('fill)');
    // A split button's arrow wears its button's own face: one colour on one
    // pill.
    expect(
      ruleBody(css('MainContent.scss'), '.eq-mode .eq-mode__caret'),
    ).toContain(
      'background: var(--dress-lit-face, color-mix(in srgb, var(--accent) 22%, transparent))',
    );
  });

  // The control: the quiet button stays an outline, so the tint is the loud
  // one's alone.
  it('leave the quiet button its outline', () => {
    expect(ruleBody(css('Button.scss'), '.button.subtle')).not.toContain(
      'fill)',
    );
  });
});
