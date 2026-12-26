/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REMINDER_DAYS, type ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';

/**
 * WHOM THE PANEL IS SPEAKING TO (Ivan, 2026-12-26: "y revisa todos los casos
 * cuando estan en el trial, cuando se les acaba el trial, etc"). One case for
 * each, worked out here and nowhere else, so its title, its shelves and its
 * button can never speak to two people at once.
 */
export type TDressCase =
  /** No account: pictures that come with the app, and the free account. */
  | 'signed-out'
  /** The Store or the week has not answered yet. */
  | 'asking'
  /** Neither can be reached. */
  | 'offline'
  /** The free week is theirs to start. */
  | 'free'
  /** The week runs. */
  | 'week'
  /** Its last days: the window that goes, and the way to keep it. */
  | 'last-days'
  /** It has just ended, and nobody has answered whether to go on. */
  | 'over'
  /** It ended, and the window it dressed is still kept. */
  | 'kept'
  /** They had Plus, and left. */
  | 'left'
  /** No week for them: it was had, by them or on another account of theirs. */
  | 'spent'
  /** No week on offer at all. */
  | 'plus'
  /** Plus of their own. */
  | 'theirs';

export interface IDressFacts {
  isSignedIn: boolean;
  /** The Store has said what it has, or that it cannot be reached. */
  isStoreKnown: boolean;
  hasStoreFailed: boolean;
  trial: ITrialState | undefined;
  plus: ISubscriptionState | undefined;
  /** Whole days left of the week, by this window's own clock. */
  daysLeft: number;
  /** The window they dressed in their week is kept on this computer. */
  isWindowKept: boolean;
}

export const dressCaseOf = ({
  isSignedIn,
  isStoreKnown,
  hasStoreFailed,
  trial,
  plus,
  daysLeft,
  isWindowKept,
}: IDressFacts): TDressCase => {
  if (!isSignedIn) {
    return 'signed-out';
  }
  // What the account already has does not wait for the Store's answer.
  if (plus?.subscribed && plus.trial === undefined) {
    return 'theirs';
  }
  if (!trial || !plus) {
    return hasStoreFailed ? 'offline' : 'asking';
  }
  if (trial.active) {
    return daysLeft > REMINDER_DAYS ? 'week' : 'last-days';
  }
  if (trial.ended) {
    return 'over';
  }
  if (isWindowKept) {
    return 'kept';
  }
  if (hasStoreFailed) {
    return 'offline';
  }
  if (!isStoreKnown) {
    return 'asking';
  }
  if (trial.offerable) {
    return 'free';
  }
  if (trial.spent) {
    return plus.manageable ? 'left' : 'spent';
  }
  return 'plus';
};

/** The week runs, so a press puts a look on where it stands. */
export const isDressing = (dressCase: TDressCase): boolean =>
  dressCase === 'week' || dressCase === 'last-days' || dressCase === 'theirs';
