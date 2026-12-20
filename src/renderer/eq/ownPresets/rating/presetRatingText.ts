/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import type { TPresetRatingRefusal } from '../../../../common/presetShare/presetRatings';

/**
 * What the window says when the server would not take a rating or a report.
 * Signed out has no line: it opens the sign-in instead, where it was pressed.
 */
const REFUSAL_KEYS: Record<
  Exclude<TPresetRatingRefusal, 'signed-out'>,
  TranslationKey
> = {
  suspended: 'presetRating.error.suspended',
  own: 'presetRating.error.own',
  'taken-down': 'presetRating.error.takenDown',
  'rate-limited': 'presetRating.error.rateLimited',
  'has-link': 'presetRating.error.hasLink',
  'too-long': 'presetRating.error.tooLong',
  missing: 'presetRating.error.missing',
  offline: 'presetRating.error.offline',
};

const refusalKey = (
  reason: Exclude<TPresetRatingRefusal, 'signed-out'>,
): TranslationKey => REFUSAL_KEYS[reason];

export default refusalKey;
