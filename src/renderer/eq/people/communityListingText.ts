/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import type { TListOutcome } from './communityListing';

/**
 * What the window says after a press of Show in Community, Take out of
 * Community or Update in Community, where the press was.
 */
const OUTCOME_KEYS: Record<TListOutcome, TranslationKey> = {
  listed: 'presetCommunity.listed',
  unlisted: 'presetCommunity.unlisted',
  updated: 'presetCommunity.updated',
  compose: 'presetCommunity.compose',
  'signed-out': 'presetCommunity.signedOut',
  'not-yours': 'presetCommunity.notYours',
  'rate-limited': 'presetCommunity.rateLimited',
  'name-taken': 'presetCommunity.nameTaken',
  unconfigured: 'presetCommunity.unconfigured',
  offline: 'presetCommunity.failed',
};

const listOutcomeKey = (outcome: TListOutcome): TranslationKey =>
  OUTCOME_KEYS[outcome];

/** Whether an outcome is the press having done what it said. */
export const isListDone = (outcome: TListOutcome): boolean =>
  outcome === 'listed' || outcome === 'unlisted' || outcome === 'updated';

export default listOutcomeKey;
