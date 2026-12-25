/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A theme and the pieces sold of it: its sliders, its knob, its top wave, its
 * meter, its graph and its DSP skin, each a look of its own (Ivan,
 * 2026-12-25: "poner los nuevos enlazados a los temas nuevos y tambien que se
 * muestren como individuales"). The Store's page of a theme opens its pieces,
 * and a piece's page its theme.
 *
 * A piece is named after its theme (`slider-boombox`). The ones on sale before
 * 3.1 under another name are listed here: a knob or a graph several themes
 * wear is one piece of each of them.
 */

export type TThemePieceKind =
  'slider' | 'knob' | 'wave' | 'meter' | 'graph' | 'rack';

const PREFIX: Record<TThemePieceKind, string> = {
  slider: 'slider',
  knob: 'knob',
  wave: 'wave',
  meter: 'meter',
  graph: 'graph',
  rack: 'skin',
};

const NAMED_OTHERWISE: Partial<
  Record<TThemePieceKind, Readonly<Record<string, string>>>
> = {
  knob: {
    'brushed-aluminium': 'knob-alu',
    'carbon-racing': 'knob-alu',
    cathedral: 'knob-walnut',
    chronograph: 'knob-chrono',
    'damascus-forge': 'knob-carbon',
    'deep-sea-theme': 'knob-glass',
    'deep-space': 'knob-neon',
    'jade-temple': 'knob-jade',
    'lapis-gold': 'knob-walnut',
    'marble-gold': 'knob-synth',
    'night-glass': 'knob-glass',
    'saddle-leather': 'knob-bakelite',
    'slate-studio': 'knob-console',
    'spring-garden': 'knob-porcelain',
    synthwave: 'knob-neon',
    'velvet-lounge': 'knob-glass',
    'walnut-study': 'knob-hifi',
    'walnut-workshop': 'knob-hifi',
  },
  graph: {
    cathedral: 'graph-stained-glass',
    'deep-space': 'graph-nebula',
    'lapis-gold': 'graph-lapis',
    'spring-garden': 'graph-sakura',
  },
  rack: {
    'brushed-aluminium': 'brushed-aluminium-rack',
    'carbon-racing': 'carbon-racing-rack',
    'deep-sea-theme': 'deep-sea-rack',
    'marble-gold': 'marble-gold-rack',
    'paper-studio': 'paper-studio-rack',
    'saddle-leather': 'saddle-leather-rack',
    'slate-studio': 'slate-studio-rack',
    synthwave: 'synthwave-rack',
    'velvet-lounge': 'velvet-lounge-rack',
    'walnut-study': 'walnut-study-rack',
  },
};

export const isThemePieceKind = (kind: string): kind is TThemePieceKind =>
  kind in PREFIX;

/** The look that is this theme's knob, slider, ...: whether or not it is on sale. */
export const pieceOfTheme = (theme: string, kind: TThemePieceKind): string =>
  NAMED_OTHERWISE[kind]?.[theme] ??
  `${PREFIX[kind]}-${theme.replace(/-theme$/, '')}`;

/** Of these themes, those the piece is a part of. */
export const themesOfPiece = <T extends { id: string }>(
  piece: string,
  kind: TThemePieceKind,
  themes: readonly T[],
): T[] => themes.filter(({ id }) => pieceOfTheme(id, kind) === piece);
