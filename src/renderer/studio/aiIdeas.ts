/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';

/**
 * The one-tap suggestions the Studio offers before a word is written: a
 * label for the chip, and the full request it puts in the message box. They
 * suggest; the member still writes whatever they like.
 */
export interface IStudioIdea {
  label: TranslationKey;
  idea: TranslationKey;
}

/**
 * What to make, when there is no scene yet (and beside the prompt copied for
 * another AI): audio displays on the EQ grid first, scenery last (Ivan,
 * 2026-12-09: "guide users more toward creating waveforms and audio display
 * things, less more than scenes with 3d words"). Four of the six before it
 * were scenery or 3D worlds. Each is a full request: the grid, the dB scale,
 * the plot edge to edge, what it does in silence, and its sliders.
 */
export const AI_IDEAS: readonly IStudioIdea[] = [
  { label: 'studio.idea.line.label', idea: 'studio.idea.line.text' },
  { label: 'studio.idea.mirror.label', idea: 'studio.idea.mirror.text' },
  { label: 'studio.idea.peaks.label', idea: 'studio.idea.peaks.text' },
  { label: 'studio.idea.led.label', idea: 'studio.idea.led.text' },
  { label: 'studio.idea.scope.label', idea: 'studio.idea.scope.text' },
  { label: 'studio.idea.fill.label', idea: 'studio.idea.fill.text' },
  { label: 'studio.idea.city.label', idea: 'studio.idea.city.text' },
];

/**
 * What to change, when the chat opens on a scene with nothing said yet: how
 * it answers the music, how it looks, and the plot's two ends - each asked
 * so the scene stays on the grid and the dB scale. Ideas for a new scene
 * make no sense there (Ivan, 2026-10-13: "having pre prompts there when
 * already a scene is open doesn't make sense"); these are changes to the
 * scene that is open.
 */
export const AI_CHANGES: readonly IStudioIdea[] = [
  { label: 'studio.change.bass.label', idea: 'studio.change.bass.text' },
  { label: 'studio.change.peaks.label', idea: 'studio.change.peaks.text' },
  { label: 'studio.change.smooth.label', idea: 'studio.change.smooth.text' },
  { label: 'studio.change.glow.label', idea: 'studio.change.glow.text' },
  { label: 'studio.change.calm.label', idea: 'studio.change.calm.text' },
  { label: 'studio.change.colours.label', idea: 'studio.change.colours.text' },
  { label: 'studio.change.edges.label', idea: 'studio.change.edges.text' },
];
