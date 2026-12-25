/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

/**
 * The rack's pages in the Mic and in a game's sound have their room's height
 * and no more. Three of them had a part whose height came from elsewhere, and
 * scrolled in windows that had room for them (2026-12-25): the Equaliser at
 * 1920 by 1152, Dynamics and the Game filter at 1920 by 1032.
 */
describe('the rack’s pages in the Mic and a game’s sound', () => {
  const rules = styleRules(compileStylesheet('_plainRooms.scss'));
  const inAnyRoom = (ending: string) =>
    rules.filter(
      ({ selectors, within }) =>
        within.length === 0 && selectors.some((one) => one.endsWith(ending)),
    );
  const said = (ending: string, property: string) =>
    inAnyRoom(ending)
      .map(({ declarations }) => declarations.get(property))
      .filter((value) => value !== undefined);

  it('gives the Equaliser’s curve what its room leaves, never a share of the window', () => {
    const curve = '#dsp-eq .dsp-eq > .dsp-eq-plot';
    expect(said(curve, 'flex')).toEqual(['1 0 150px']);
    expect(said(`${curve} > .dsp-eq-graph`, 'height')).toEqual(['0']);
    expect(said(`${curve} > .dsp-eq-graph`, 'flex')).toEqual(['1 1 0']);
  });

  it('holds a Dynamics curve, a square, to its room’s height too', () => {
    const [width] = said('.dsp-dynamics-band__plot', 'width');
    expect(width).toMatch(/^min\(100%, max\(150px, 100cqb - \d+px\)\)$/);
  });

  it('keeps Footsteps in its own column of the three, in a card of any width', () => {
    const part = '.dsp-game-parts > .dsp-game-part';
    expect(said(part, 'grid-column')).toEqual(['auto']);
    // The control: the rack's own page does lay it across the row.
    expect(
      styleRules(compileStylesheet('_dspFootsteps.scss')).some(
        ({ selectors, declarations }) =>
          selectors.some((one) => one.endsWith('> .is-footsteps')) &&
          declarations.get('grid-column') === '1/-1',
      ),
    ).toBe(true);
  });

  it('has a height in Help’s figure of the Mic, which has no window to leave it any', () => {
    const figure = styleRules(compileStylesheet('_helpLive.scss')).find(
      ({ selectors }) => selectors.includes('.help-live .mic-page'),
    );
    expect(figure?.declarations.get('min-height')).toBe('820px');
  });
});
