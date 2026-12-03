/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'Curve',
  'dsp.curve.startFrom': 'Start from',
  'dsp.curve.startFromHint':
    'Load the curve of a genre preset, a gaming profile or one of My curves',
  'dsp.curve.group.presets': 'Genre presets',
  'dsp.curve.group.saved': 'Your presets',
  'dsp.curve.group.gaming': 'Gaming profiles',
  'dsp.curve.group.mine': 'My curves',
  'dsp.curve.changedFrom': 'Changed from {name}',
  'dsp.curve.putBack': 'Put {name}’s curve back as it was',
  'dsp.curve.strength': 'Strength',
  'dsp.curve.addBand': 'Add band',
  'dsp.curve.removeBand': 'Remove band',
  'dsp.curve.bands': 'Bands of the curve',
  'dsp.curve.empty':
    'No curve is playing. Start from a genre preset, a gaming profile or one of My curves.',
  'dsp.curve.descPlaying':
    '{name}’s tone, played on top of Your EQ. Drag a dot to change it.',
  'dsp.curve.descChanged':
    '{name}’s tone, changed. The dashed line is how {name} came.',
  'dsp.curve.descDraft':
    'Your copy’s curve. Nothing is kept until you press Save preset.',
  'dsp.curve.descGame':
    '{name}, this game’s copy. What you change here stays with {game}.',
  'dsp.curve.descNone':
    'A preset’s or a game’s tone, played on top of Your EQ.',
  'dsp.rail.changed': 'Changed since the preset was picked',
};
