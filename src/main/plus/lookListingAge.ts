/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListingAsked } from './keptLooks';

/**
 * HOW OLD THE LISTING MAY BE, by what wants it. The server has no way to say
 * "nothing changed": every question brings the whole list, and it was asked at
 * every launch, at every return to an open Store, twice for every buy and
 * again for each file that came. The copy kept here answers
 * instead, and these are read at those same events from when it was asked:
 * nothing counts down. A buy, Plus starting or ending, another account and
 * another version of FluidEQ ask whatever its age.
 */

/** The Store on the screen: what goes on sale shows within the hour. */
export const LOOKS_IN_STORE_MS = 60 * 60_000;
/** FluidEQ's own maker, who opens the Store to see what was just put in it. */
export const LOOKS_FOR_MAKER_MS = 60_000;
/** Anything else, a launch above all: what is worn is drawn from files here. */
export const LOOKS_ANYWHERE_MS = 24 * 60 * 60_000;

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
