/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Ratings, reviews and reports for shared presets (2026-11-29): the panel in
 * a preset's notes, the glance under a link's preset, and the Rate and Report
 * dialogs. A count that changes the wording has its two forms as two keys.
 */
export default {
  'presetRating.title': 'Ratings',
  'presetRating.count': '{count} ratings',
  'presetRating.count.one': '1 rating',
  'presetRating.new': 'New',
  'presetRating.outOfFive': '{value} out of 5 stars',
  'presetRating.spreadRow': '{stars} stars: {count}',
  'presetRating.notRated': 'Not rated yet',
  'presetRating.none': 'No ratings yet',
  'presetRating.noneHint': 'Rate it once you have heard it.',
  'presetRating.ownHint':
    'You shared this preset. People who add it from your link rate it here.',
  'presetRating.yours': 'Your rating',
  'presetRating.rate': 'Rate',
  'presetRating.change': 'Change',
  'presetRating.hidden': 'Your review is hidden while it is looked at.',
  'presetRating.you': 'You',
  'presetRating.member': 'A FluidEQ member',
  'presetRating.report': 'Report',
  'presetRating.reported': 'Reported',
  'presetRating.reportPreset': 'Report preset',
  'presetRating.reportedPreset': 'You reported this preset',
  'presetRating.allReviews': 'All {count} reviews',
  'presetRating.fewerReviews': 'Fewer reviews',
  'presetRating.gone': 'This preset is no longer shared, so it can’t be rated.',
  'presetRating.offline': 'Ratings didn’t load.',
  'presetRating.retry': 'Try again',

  'presetRating.rateTitle': 'Rate {name}',
  'presetRating.rateLead':
    'Your stars and words show beside your account name, here and on the preset’s page.',
  'presetRating.star.1': 'Poor',
  'presetRating.star.2': 'Fair',
  'presetRating.star.3': 'Good',
  'presetRating.star.4': 'Really good',
  'presetRating.star.5': 'Excellent',
  'presetRating.pickStars': 'Pick the stars',
  'presetRating.words': 'A few words (optional)',
  'presetRating.wordsPlaceholder': 'What does it do well, and on what?',
  'presetRating.noLinks': 'No links',
  'presetRating.wordsCount': '{count} / {max}',
  'presetRating.post': 'Post rating',
  'presetRating.update': 'Update rating',
  'presetRating.remove': 'Remove my rating',
  'presetRating.cancel': 'Cancel',
  'presetRating.changeLater': 'You can change it later from the same place.',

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
