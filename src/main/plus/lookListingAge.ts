/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListingAsked } from './keptLooks';

/**
 * HOW OLD THE LISTING MAY BE, by what wants it. It was asked for whole at
 * every launch, at every return to an open Store, twice for every buy and
 * again for each file that came, nearly always to hear the same. The copy kept
 * here answers instead, and these are read at those same events from when it
 * was asked: nothing counts down. A buy, Plus starting or ending, another account and another version
 * of FluidEQ ask whatever its age.
 *
 * WHILE THE SERVER TELLS WHAT CHANGES (`serverListings.ts`) it has no age. With
 * nobody telling, a server that answers with what is new alone is asked sooner
 * than one that sends the whole list each time.
 */

/** Only what is new is sent, nearly always nothing. */
export const LOOKS_SINCE_MS = 15 * 60_000;

/** The Store on the screen: what goes on sale shows within the hour. */
export const LOOKS_IN_STORE_MS = 60 * 60_000;
/** FluidEQ's own maker, who opens the Store to see what was just put in it. */
export const LOOKS_FOR_MAKER_MS = 60_000;
/** Anything else, a launch above all: what is worn is drawn from files here. */
export const LOOKS_ANYWHERE_MS = 24 * 60 * 60_000;

/** From a server that sends the whole list or nothing. */
export const WHOLE_LIST_AGES = {
  inStore: LOOKS_IN_STORE_MS,
  anywhere: LOOKS_ANYWHERE_MS,
} as const;

export const looksMaxAge = ({
  isInStore,
  isMaker,
  isTold,
  isWholeOnly,
}: {
  isInStore: boolean;
  isMaker: boolean;
  isTold: boolean;
  isWholeOnly: boolean;
}): number => {
  if (isTold) {
    return Infinity;
  }
  if (isInStore && isMaker) {
    return LOOKS_FOR_MAKER_MS;
  }
  if (!isWholeOnly) {
    return LOOKS_SINCE_MS;
  }
  return isInStore ? WHOLE_LIST_AGES.inStore : WHOLE_LIST_AGES.anywhere;
};

export interface IListingAskedNow {
  /** Whether the account has Plus now. */
  asMember: boolean;
  /** This FluidEQ. */
  by: string;
  now: number;
}

/** Whether a listing is no answer any more, for something that takes one `maxAgeMs` old. */
export const isListingOld = (
  asked: ILookListingAsked | undefined,
  { asMember, by, now }: IListingAskedNow,
  maxAgeMs: number,
): boolean => {
  if (!asked || asked.by !== by || asked.asMember !== asMember) {
    return true;
  }
  const age = now - asked.at;
  // Asked in the future: the clock was ahead then, and is right now.
  return age < 0 || age >= maxAgeMs;
};
