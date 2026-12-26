/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  isThemePieceKind,
  pieceOfTheme,
  themesOfPiece,
} from 'common/themePieces';

const themes = (...ids: string[]) => ids.map((id) => ({ id }));

describe('the pieces sold of a theme', () => {
  it('are named after it, without the word theme', () => {
    expect(pieceOfTheme('boombox', 'slider')).toBe('slider-boombox');
    expect(pieceOfTheme('deep-sea-theme', 'meter')).toBe('meter-deep-sea');
    expect(pieceOfTheme('boombox', 'rack')).toBe('skin-boombox');
  });

  it('are the ones on sale before under another name, where they are', () => {
    expect(pieceOfTheme('deep-space', 'knob')).toBe('knob-neon');
    expect(pieceOfTheme('deep-space', 'graph')).toBe('graph-nebula');
    expect(pieceOfTheme('synthwave', 'rack')).toBe('synthwave-rack');
    // The sliders on sale before stay looks of their own, of no theme.
    expect(pieceOfTheme('arcade', 'slider')).toBe('slider-arcade');
    expect(
      themesOfPiece('handle-arcade', 'slider', themes('arcade', 'boombox')),
    ).toEqual([]);
  });

  it('lead back to every theme that wears them', () => {
    const all = themes('deep-space', 'synthwave', 'boombox');
    expect(themesOfPiece('knob-neon', 'knob', all)).toEqual(
      themes('deep-space', 'synthwave'),
    );
    expect(themesOfPiece('knob-boombox', 'knob', all)).toEqual(
      themes('boombox'),
    );
  });

  it('are the parts sold by themselves, and no other', () => {
    expect(
      ['slider', 'knob', 'wave', 'meter', 'graph', 'rack'].every(
        isThemePieceKind,
      ),
    ).toBe(true);
    expect(['theme', 'amp', 'frame', 'newer'].some(isThemePieceKind)).toBe(
      false,
    );
  });
});
