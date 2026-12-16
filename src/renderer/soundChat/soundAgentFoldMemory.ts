/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The own-AI pane's two folds - Claude Code's card and the connection's
 * setup - fold by themselves when the member's own AI first says hello. One
 * the member opened by hand stays open from then on, this sitting: a fold
 * that closed again under them at the next hello took back what they had
 * just asked to see (Ivan, 2026-12-16, for both apps: "it needs to collapse
 * the use your own AI pane on the first response from external agent", and
 * FluidWallpapers' matching rule that a fold opened by the member stays
 * open). Kept here, not in the component, so a pane mounted again keeps it.
 */
export type TSoundAgentFold = 'claude' | 'connection';

const keptOpen = new Set<TSoundAgentFold>();

/** The member opened this fold by hand. */
export const keepSoundAgentFoldOpen = (fold: TSoundAgentFold): void => {
  keptOpen.add(fold);
};

/** Whether the member opened this fold by hand this sitting. */
export const isSoundAgentFoldKeptOpen = (fold: TSoundAgentFold): boolean =>
  keptOpen.has(fold);
