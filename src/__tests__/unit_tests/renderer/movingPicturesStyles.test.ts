/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What is drawn anew with the music carries no mask, no blur and no blend of
 * the stylesheet (Ivan, 2026-12-22: "make sure we dont use mask or any other
 * bad performance css", "static elements is fine but not dynamic ones"). Each
 * is composed again on every frame of the picture it lies on; the fades and
 * the frost these had are in the drawings now. jsdom paints nothing, so the
 * sheets are held here as compiled.
 */

import {
  compileStylesheet,
  styleRules,
  type IRule,
} from '../../utils/stylesheetRules';

const sheets = {
  wave: styleRules(compileStylesheet('WaveformVisualizer.scss')),
  plate: styleRules(compileStylesheet('WavePreset.scss')),
  covers: styleRules(compileStylesheet('LibraryCoverFlow.scss')),
  elements: styleRules(compileStylesheet('SceneAmbient.scss')),
  player: styleRules(compileStylesheet('MiniPlayer.scss')),
};

const DEAR = [
  'mask',
  'mask-image',
  'backdrop-filter',
  'filter',
  'clip-path',
  'mix-blend-mode',
];

/** What a rule asks of the compositor for the box its selector ends on. */
const dearOf = (rules: IRule[], end: RegExp): string[] =>
  rules
    .filter(({ selectors }) => selectors.some((one) => end.test(one)))
    .flatMap(({ declarations }) =>
      DEAR.flatMap((name) => {
        const value = declarations.get(name);
        return value === undefined || /^(none|normal)$/.test(value)
          ? []
          : [`${name}: ${value.replace(/\s+/g, ' ')}`];
      }),
    );

const has = (rules: IRule[], end: RegExp) =>
  rules.some(({ selectors }) => selectors.some((one) => end.test(one)));

it.each([
  ['the title bar’s wave', 'wave', /\.waveform-visualizer__stage$/],
  ['the wave under a plate', 'plate', /\.waveform-visualizer__stage$/],
  ['the Cover Flow', 'covers', /\.library-coverflow__scene$/],
  ['the player’s scene', 'player', /\.player-stage(\.[\w-]+)*$/],
  ['its glass', 'player', /\.player-stage(\.[\w-]+)*::(before|after)$/],
  ['the player’s foot', 'player', /\.player-foot$/],
  ['the folded line’s wave', 'player', /\.player-fold-trace$/],
] as const)('%s asks nothing dear of the compositor', (_, sheet, end) => {
  // Named wrongly it would find nothing and pass.
  expect(has(sheets[sheet], end)).toBe(true);
  expect(dearOf(sheets[sheet], end)).toEqual([]);
});

it('lays a scene’s elements plainly over a white window, and by their light over a dark one', () => {
  const { elements } = sheets;
  expect(
    dearOf(elements, /^:root\[data-window-ink=.?dark.?\] \.scene-ambient$/),
  ).toEqual([]);
  // Control: the dark window's one blend is seen by the same reading.
  expect(dearOf(elements, /^\.scene-ambient$/)).toEqual([
    'mix-blend-mode: screen',
  ]);
});

it('fades the folded line’s wave with a still veil of the player’s own ground', () => {
  const [veil] = dearOf(sheets.player, /^\.player-fold-veil$/);
  // 85% of the wave shows, and 45% of that where the song's title stands.
  expect(veil).toMatch(/^mask-image: linear-gradient\(to bottom, /);
  expect(veil).toContain('0.6175');
  expect(veil).toContain('0.15) 55%');
});
