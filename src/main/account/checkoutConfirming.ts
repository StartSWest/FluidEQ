/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusReturn } from '../../common/subscription';
import type { ISubscriptionRecords } from './subscriptionRecord';

/** How long Stripe keeps a checkout open: 24 hours, its own default. */
const CHECKOUT_LASTS_MS = 24 * 60 * 60_000;

/**
 * A Plus checkout Stripe took the money for, while the server has not said
 * the account has Plus (`ISubscriptionState.confirming`).
 *
 * Back through "Back to FluidEQ" from a paid checkout, every Get Plus in the
 * window says the payment is being confirmed in its place, and a checkout
 * asked meanwhile is refused before the server is asked: the server cannot
 * tell a second purchase from a first while its webhook is late. On
 * 2026-11-30 Ivan's own purchase waited on a webhook that failed, with Get
 * Plus still offered on the scene page and the gallery beside the wait.
 *
 * It ends on the account's own state, never a clock: Plus read on (the
 * server's push, or any read of the row), a `cancelled` or `managed` return
 * (as the window always ended its wait), the account signed out or changed.
 * The wait is not kept on disk: a return link anybody could open must not
 * stop an account buying past a restart. And such a link starts none by
 * itself: a web page can open `fluideq://plus/subscribed` as well as Stripe's
 * can. It counts only while a checkout this account opened from here may
 * still come back, which is remembered across a restart and for as long as
 * Stripe keeps a checkout open. Any other only asks the server again.
 * A checkout abandoned without paying never starts it either.
 */
export interface ICheckoutConfirming {
  /** Stripe's checkout was opened for this account. */
  opened(accountId: string): void;
  /** This account paid, and the server has not said it has Plus yet. */
  is(accountId: string): boolean;
  /** A return from Stripe; whether what `is` answers changed. */
  returned(returned: TPlusReturn): boolean;
  /** The account's Plus changed: the wait ends on Plus, or another account. */
  settle(): void;
}

export interface ICheckoutConfirmingDeps {
  accountId: () => string | undefined;
  /** The account has Plus of its own: not the free week, which a checkout replaces. */
  subscribed: () => boolean;
  /** Listen for the server's word: its push, and every event's read. */
  expectChange: () => void;
  /** Where an opened checkout is remembered (`subscriptionRecord.ts`). */
  records: Pick<ISubscriptionRecords, 'checkoutAt' | 'setCheckoutAt'>;
  now?: () => number;
  logger?: { info(message: string): void };
}

export const createCheckoutConfirming = ({
  accountId,
  subscribed,
  expectChange,
  records,
  now = Date.now,
  logger,
}: ICheckoutConfirmingDeps): ICheckoutConfirming => {
  let paidBy: string | undefined;

  const mayComeBack = (id: string): boolean => {
    const at = records.checkoutAt(id);
    // A clock set back since would make it last for as long as it was set
    // back; one from the future is no checkout of ours.
    return at !== undefined && at <= now() && now() - at < CHECKOUT_LASTS_MS;
  };

  return {
    opened: (id) => records.setCheckoutAt(id, now()),

    is: (id) => paidBy === id && !subscribed(),

    returned: (returned) => {
      const id = accountId();
      if (returned === 'subscribed') {
        if (!id || subscribed() || paidBy === id) {
          return false;
        }
        if (!mayComeBack(id)) {
          logger?.info(
            'A return from a paid Plus checkout that was not opened here: the server is asked, and nothing waits on it',
          );
          expectChange();
          return false;
        }
        paidBy = id;
        logger?.info(
          'Back from a paid Plus checkout: no other checkout until the server confirms it',
        );
        // After a restart since the checkout opened, nothing listens for the
        // server's word yet, and it is what ends this wait.
        expectChange();
        return true;
      }
      const waited = paidBy !== undefined;
      // Before the record, whose change is heard at once.
      paidBy = undefined;
      if (id) {
        records.setCheckoutAt(id, undefined);
      }
      if (!waited) {
        return false;
      }
      logger?.info(`A Plus checkout is no longer being confirmed: ${returned}`);
      return true;
    },

    settle: () => {
      // Cleared, not only hidden, so a Plus that ends months later does not
      // bring back a wait for a payment long done.
      if (paidBy !== undefined && (accountId() !== paidBy || subscribed())) {
        logger?.info(
          subscribed()
            ? 'The paid Plus checkout is confirmed'
            : 'The account changed while a Plus checkout was being confirmed',
        );
        paidBy = undefined;
      }
      const id = accountId();
      if (id && subscribed()) {
        records.setCheckoutAt(id, undefined);
      }
    },
  };
};
