/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import type { TListOutcome } from './communityListing';

/**
 * What the window says when a preset could not go into Community or come
 * out of it, in the words its link and its ratings already use for the same
 * refusals. Signed out also opens the sign-in, where it was pressed.
 */
const OUTCOME_KEYS: Record<
  Exclude<TListOutcome, 'listed' | 'unlisted'>,
  TranslationKey
> = {
  'not-yours': 'presetCommunity.notYours',
  unavailable: 'presetShare.linkFailed.offline',
  'signed-out': 'presetShare.linkFailed.signedOut',
  suspended: 'presetShare.linkFailed.suspended',
  'rate-limited': 'presetShare.linkFailed.rateLimited',
  'too-many': 'presetShare.linkFailed.tooMany',
  'taken-down': 'presetShare.linkFailed.takenDown',
  invalid: 'presetShare.linkFailed.offline',
  offline: 'presetShare.linkFailed.offline',
  own: 'presetRating.error.own',
  'has-link': 'presetRating.error.hasLink',
  'too-long': 'presetRating.error.tooLong',
  missing: 'presetCommunity.notYours',
};

const listOutcomeKey = (
  outcome: Exclude<TListOutcome, 'listed' | 'unlisted'>,
): TranslationKey => OUTCOME_KEYS[outcome];

export default listOutcomeKey;
