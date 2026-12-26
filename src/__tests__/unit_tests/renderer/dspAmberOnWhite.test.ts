/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The DSP graphs' amber on a light window (2026-12-14, the Maximizer's
 * screen in Light): the ceiling, what was held down, the noise floor, the
 * de-esser's cut and the rest were drawn in `$amber` written out, a light
 * for a dark window that stands 1.8:1 on white, and the Maximizer's
 * "Reduction" in a paler one still. Each now asks for the caution ink, deep
 * amber on a light window and the same amber as before on a dark one - and
 * under a theme of two colours for the theme's own (2026-12-22). jsdom
 * paints nothing, so the ink the drawings are handed, the rules as compiled
 * and the sources themselves are what is held.
 */

import fs from 'fs';
import path from 'path';
import {
  ASIDE_CSS,
  asideInk,
  COUNTER_CSS,
  counterInk,
} from '../../../renderer/dsp/dspInks';
import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const root = document.documentElement;
const DSP = path.join(__dirname, '../../../renderer/dsp');

afterEach(() => {
  root.removeAttribute('style');
});

describe('the DSP graphs’ amber', () => {
  it('is the amber light on a dark window, which leaves the caution ink unset', () => {
    expect(counterInk()).toBe('255, 176, 89');
    expect(asideInk()).toBe('255, 176, 89');
  });

  it('is the caution ink’s deep amber on a light window', () => {
    // As App.scss sets it under `data-window-ink='dark'`.
    root.style.setProperty('--ink-caution', '#8f5600');
    expect(counterInk()).toBe('143, 86, 0');
    expect(asideInk()).toBe('143, 86, 0');
  });

  it('gives way to the theme’s colours where it lends two', () => {
    // As the window's paint writes them (`pairInks.ts`).
    root.style.setProperty('--ink-caution', '#8f5600');
    root.style.setProperty('--dsp-counter', '#ff5aa8');
    root.style.setProperty('--dsp-aside', '#ff9ccb');
    expect(counterInk()).toBe('255, 90, 168');
    expect(asideInk()).toBe('255, 156, 203');
  });

  it('gives the legends the same ink, with the amber light to fall back on', () => {
    expect(COUNTER_CSS).toBe('var(--dsp-counter, var(--ink-caution, #ffb059))');
    expect(ASIDE_CSS).toBe('var(--dsp-aside, var(--ink-caution, #ffb059))');
  });

  it('is written out in no graph: each asks for it', () => {
    const drawings = fs
      .readdirSync(DSP)
      .filter((name) => /\.tsx?$/.test(name) && name !== 'dspInks.ts');
    // Positive control: the folder is the one the graphs live in.
    expect(drawings).toContain('DspMaximizerGraph.tsx');
    const written = drawings.filter((name) =>
      /255,\s*(?:176,\s*89|196,\s*(?:92|126))|#ffb059/i.test(
        fs.readFileSync(path.join(DSP, name), 'utf8'),
      ),
    );
    expect(written).toEqual([]);
  });
});

describe('the amber words on the DSP cards', () => {
  const rules = styleRules(compileStylesheet('Dsp.scss'));
  const value = (selector: string, property: string) =>
    rules
      .filter((rule: IRule) => rule.selectors.includes(selector))
      .map((rule) => rule.declarations.get(property))
      .filter(Boolean);

  it('writes the Maximizer’s fixed figure in the caution ink, its own amber on a dark window', () => {
    expect(value('.dsp-master-status .is-fixed', 'color')).toEqual([
      'var(--dsp-aside, var(--ink-caution, rgb(255, 196, 126)))',
    ]);
  });

  it('writes the punch’s attack and the noise floor’s key in it too', () => {
    const [attack] = value('.dsp-bass-punch-status .is-attack', 'color');
    const [floor] = value(
      '.dsp-denoise-legend-key.is-floor::before',
      'background',
    );
    expect(attack).toContain('var(--dsp-counter, var(--ink-caution, #ffb059))');
    expect(floor).toContain('var(--dsp-aside, var(--ink-caution, #ffb059))');
  });
});
