/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Reports on shared presets (2026-11-29): the Report dialog, and Report
 * preset in the notes of one that came by a short link. Its stars and
 * reviews moved to the forum on 2026-11-30 (`presetCommunity`).
 */
export default {
  'presetRating.reportPreset': 'Report preset',
  'presetRating.reportedPreset': 'You reported this preset',

  'presetRating.cancel': 'Cancel',

  'presetRating.error.suspended': 'This account can’t rate or report now.',
  'presetRating.error.own': 'This is your own preset.',
  'presetRating.error.takenDown': 'Your rating of this preset was taken down.',
  'presetRating.error.rateLimited': 'Too many this hour. Try again later.',
  'presetRating.error.hasLink':
    'Take the link out: reviews can’t carry addresses.',
  'presetRating.error.tooLong': 'Keep it to 280 characters.',
  'presetRating.error.missing': 'This preset is no longer shared.',
  'presetRating.error.offline': 'No answer from FluidEQ’s server.',

  'presetRating.reportTitle': 'Report {name}',
  'presetRating.reportReviewTitle': 'Report this review',
  'presetRating.reportLead':
    'Tell us what is wrong. The author won’t see who sent it.',
  'presetRating.reason.loud': 'Too loud or painful',
  'presetRating.reason.loudHint': 'It hurts to listen to, or clips badly',
  'presetRating.reason.offensive': 'Offensive name or words',
  'presetRating.reason.offensiveHint': 'Hate, harassment or adult content',
  'presetRating.reason.copied': 'Copied from someone else',
  'presetRating.reason.copiedHint': 'Somebody’s preset posted as their own',
  'presetRating.reason.spam': 'Spam or advertising',
  'presetRating.reason.spamHint': 'A name or review that sells something',
  'presetRating.reportNote': 'Three reports hide it until it is looked at.',
  'presetRating.send': 'Send report',
  'presetRating.sending': 'Sending…',
} as const;
