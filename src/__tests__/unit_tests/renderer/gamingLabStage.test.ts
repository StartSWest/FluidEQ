/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Gaming Lab draws a game's stage as the rack's page draws it (Ivan,
 * 2026-12-18, shown the stage three ways beside the DSP and Mic pages:
 * "3 como dsp"): its name large in its head, and with no DSP skin no card
 * round it, its sides its inset from the stage list's hairline. A skin keeps
 * it a device. jsdom paints nothing, so the rules as compiled are held here.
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
const dsp = own('Dsp.scss');
const sheet = own('GamingSoundSheet.scss');

const where = (rules: IRule[], test: (selector: string) => boolean) =>
  rules.filter((rule) => rule.selectors.some(test));
const first = (rules: IRule[], property: string) =>
  rules.map((rule) => rule.declarations.get(property)).find(Boolean);

const NO_SKIN = ':root:not([data-rack-skin]) .gaming-lab';

describe('the Gaming Lab’s stage', () => {
  it('names its stage large in its head, as the rack’s page does', () => {
    const shown = where(
      dsp,
      (selector) =>
        selector.includes('.gaming-lab') &&
        selector.endsWith('.dsp-card-title.is-visually-hidden'),
    );
    expect(first(shown, 'position')).toBe('static');
    expect(first(shown, 'font-size')).toBe('1.375rem');
    // The lamp before the name, lit while the stage plays.
    const lamp = where(
      dsp,
      (selector) =>
        selector.includes('.gaming-lab') &&
        selector.endsWith(
          '.dsp-card.is-active .dsp-card-title.is-visually-hidden::before',
        ),
    );
    expect(first(lamp, 'background')).toContain('var(--stage-lamp)');
    // The sentence under the name and the controls, on a line of its own.
    const head = where(
      dsp,
      (selector) =>
        selector.includes('.gaming-lab') &&
        selector.endsWith('.dsp-card-header > .dsp-card-titles'),
    );
    expect(first(head, 'flex')).toBe('1 0 100%');
  });

  it('is no card with no DSP skin, and keeps the skin’s card under one', () => {
    const flat = where(dsp, (selector) =>
      selector.endsWith(`${NO_SKIN} .dsp-stage > .dsp-card`),
    );
    expect(first(flat, 'border')).toBe('0');
    expect(first(flat, 'border-radius')).toBe('0');
    expect(first(flat, 'background')).toBe('none');
    // Every rule that takes the card away waits for no skin to be worn.
    flat.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toContain(':not([data-rack-skin])'),
      ),
    );
    // Control: the stage card itself, which a skin dresses, keeps its edge.
    const card = dsp.find(
      (rule) =>
        rule.selectors.some(
          (selector) =>
            selector ===
            ':is(.dsp-studio, .gaming-lab, .mic-page) .dsp-stage > .dsp-card',
        ) && rule.declarations.has('border'),
    );
    expect(card?.declarations.get('border')).toBe(
      '1px solid var(--stage-edge)',
    );
  });

  it('stands its stage on the list’s hairline with no DSP skin, in the pane’s air under one', () => {
    const inset = where(dsp, (selector) =>
      selector.endsWith(
        `${NO_SKIN} .gaming-panel__body > .gaming-editor--rack`,
      ),
    );
    expect(first(inset, 'padding-inline-start')).toBe('0');
    // Control: the editor's own inset from the hairline, which a skinned
    // card and the game's paused sheet keep.
    const editor = where(
      sheet,
      (selector) => selector === '.gaming-panel__body > .gaming-editor',
    );
    expect(first(editor, 'padding-inline-start')).toBe('16px');
    expect(first(editor, 'border-inline-start')).toContain('1px solid');
  });
});
