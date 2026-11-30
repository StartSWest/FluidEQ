/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Reports on a shared preset (premium 0128), named by its short link's id.
 *
 * Ivan, 2026-11-29: "allow users to report bad presets". A preset can be
 * reported for one of four reasons, and three reports from different accounts
 * hide it until the admin looks. The stars and reviews 0128 also holds are no
 * longer read or written by the app: since 2026-11-30 ("all community craps
 * needs to be free via github") a preset's likes and reviews are its forum
 * post's 👍 and comments (`presetCommunity.ts`). Reports stayed on the server
 * at his word; the file keeps its name for the report path's history.
 *
 * Shared by main, the preload's bridge and the window. The server holds every
 * rule again; what is checked here is only what lets the window say "no"
 * before a request goes out.
 */

export const PRESET_REPORT_REASONS = [
  'loud',
  'offensive',
  'copied',
  'spam',
] as const;
export type TPresetReportReason = (typeof PRESET_REPORT_REASONS)[number];

export const isPresetReportReason = (
  value: unknown,
): value is TPresetReportReason =>
  typeof value === 'string' &&
  (PRESET_REPORT_REASONS as readonly string[]).includes(value);

/** Why a report was not taken (0128's refusals, read by main). */
export type TPresetRatingRefusal =
  | 'signed-out'
  | 'suspended'
  | 'own'
  | 'taken-down'
  | 'rate-limited'
  | 'has-link'
  | 'too-long'
  | 'missing'
  | 'offline';

export type TPresetRatingAct =
  { ok: true } | { ok: false; reason: TPresetRatingRefusal };

/**
 * A review number a report may name: a positive integer, as the server's
 * identity. The window names none any more (it shows no reviews of 0128's);
 * the server's function still takes one, so the channel still checks it.
 */
export const isReviewId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** The call the window makes of main (`main/ipc/sharedPresetRatings.ts`). */
export const REPORT_SHARED_PRESET = 'report-shared-preset';
