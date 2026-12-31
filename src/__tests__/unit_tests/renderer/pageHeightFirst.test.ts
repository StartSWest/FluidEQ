/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  compileStylesheet,
  IRule,
  styleRules,
} from '../../utils/stylesheetRules';

/**
 * A page that asks its pane's height (`@container stage-pane`) must have that
 * height before anything measures it. Measured first by the grid or by a
 * column of boxes it stood 0px tall for an instant, the rules for a very short
 * window applied, and its entrance began again on every frame it drew: with
 * music playing Dynamics never appeared (Ivan, 2026-12-29). jsdom lays nothing
 * out, so what is held here is that no pane is left where it is measured.
 */
describe('a page that asks its pane’s height is never measured without one', () => {
  const rack = styleRules(compileStylesheet('_dspStudio.scss'));
  const rooms = styleRules(compileStylesheet('_plainRooms.scss'));

  const placed = (rules: IRule[], isIt: (selector: string) => boolean) =>
    Object.fromEntries(
      rules
        .filter(
          ({ selectors, within }) =>
            within.length === 0 && selectors.some(isIt),
        )
        .flatMap(({ declarations }) => [...declarations]),
    );

  it('takes the rack’s page out of the grid’s measuring, over its own cell', () => {
    const page = placed(rack, (one) =>
      one.endsWith('--dsp .dsp-studio > .dsp-studio__main'),
    );
    expect(page).toMatchObject({ position: 'absolute', inset: '0' });
    // Its ends said too: left out, the page runs under the sound chat.
    expect(page['grid-area'].replace(/\s/g, '')).toBe('2/2/3/3');
    expect(
      rack.some(
        ({ selectors, declarations }) =>
          selectors.includes('.workspace-tab-panel--dsp .dsp-studio') &&
          declarations.get('position') === 'relative',
      ),
    ).toBe(true);
  });

  it.each([
    ['the Mic', '--mic .mic-page > .mic-page__main'],
    ['the Gaming Lab', '--games .gaming-lab > .gaming-lab__main'],
  ])('does the same for the column of %s', (_name, column) => {
    const page = placed(rooms, (one) => one.endsWith(column));
    expect(page).toMatchObject({ position: 'absolute', inset: '0' });
    expect(page['grid-area'].replace(/\s/g, '')).toBe('1/2/2/3');
  });

  // One left at `auto` is enough to bring it back, so each is held by itself.
  it.each([
    [
      'the workspace’s, with no graph under it',
      '.center-workspace:not(:has(> .graph-wrapper)) > .middle-content:has(',
    ],
    ['the page’s', '.middle-content > .workspace-tab-panel--dsp:has('],
    ['its scroller', '.workspace-tab-panel__scroll:has(> .dsp-studio)'],
    ['the rack’s own', '.workspace-tab-panel__scroll > .dsp-studio'],
  ])('starts every column over the rack from 0: %s', (_name, part) => {
    const column = placed(
      rack,
      (one) =>
        one.startsWith(part) ||
        (one.startsWith('.middle-content >') && one.endsWith(part)),
    );
    expect(column.flex).toBe('1 1 0');
  });

  it.each([
    ['the Mic’s body', '--mic .mic-page__body'],
    ['the Gaming Lab’s body', '.gaming-lab__body,'],
    ['a game’s panel', '.gaming-lab__body > .gaming-panel,'],
    ['the panel’s body', '.gaming-panel > .gaming-panel__body)'],
  ])('starts %s from 0, never from what it holds', (_name, part) => {
    expect(placed(rooms, (one) => one.includes(part)).flex).toBe('1 1 0');
  });

  it('starts the room itself from 0 too', () => {
    // The whole selector's end: what stands in the room has a flex of its own.
    const room = placed(rooms, (one) =>
      one.endsWith('.gaming-editor--rack > .dsp-stage)'),
    );
    expect(room.container).toMatch(/^stage-pane\s*\/\s*size$/);
    expect(room.flex).toBe('1 1 0');
  });
});
