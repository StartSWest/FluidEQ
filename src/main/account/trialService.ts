/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { BILLING_MODE } from '../../common/billingMode';
import { PLUS_TERMS_VERSION } from '../../common/plusTerms';
import {
  isTrialDismissal,
  isTrialExitReason,
  parseTrialOffer,
  trialView,
  type ITrialOffer,
  type ITrialState,
  type TTrialStartResult,
} from '../../common/plusTrial';
import { isCheckoutLocale } from '../../common/sceneStore';
import type { IGalleryAuth } from '../plus/galleryAccess';
import { headers, rpc } from '../plus/galleryApi';
import type { ISceneOwnership } from '../plus/sceneOwnership';
import type { ISubscriptionAccount } from './subscriptionAccount';
import type { ITrialRecords } from './trialRecord';

/**
 * The week of Plus with no card, for FluidEQ's window (the rules in
 * `common/plusTrial.ts`; FluidWallpapers' own service carried here).
 *
 * - **The server decides who may have one** (`library_trial_offer`) and makes
 *   it (`start-plus-trial`): a Stripe subscription in `trialing` with no
 *   card, which the play rule already counts as Plus. Against a server
 *   without them (404), there is no offer anywhere.
 * - **Read when it can change**: a sign-in, a change of the account's Plus
 *   (the trial starting, ending, or a subscription replacing it), a start;
 *   never on a timer. A change of Plus reads it again at once; anything else
 *   reads at most once in `READ_AGAIN_AFTER_MS`, so a window asking for the
 *   state often costs one request, not one each.
 * - **The terms agreed are the terms shown**, as Plus's checkout: the window
 *   says which revision it showed, a start under another is refused
 *   (`terms-changed`), and the server records the agreement to this build's.
 */

/** The app the server records the trial for. */
export const TRIAL_APP = 'fluideq';

/** Anything but a change of Plus reads the offer again no sooner than this, ms. */
const READ_AGAIN_AFTER_MS = 30_000;

export interface ITrialService {
  state(): ITrialState;
  start(locale: unknown, termsShown: unknown): Promise<TTrialStartResult>;
  dismiss(what: unknown): void;
  /** The one-tap "what kept you from Plus?" after the trial ended. Never throws. */
  reportExit(reason: unknown): Promise<boolean>;
  /** The account's Plus is its trial now (Get Plus then sells, not manages). */
  trialPlaying(): { endsAt: string } | undefined;
  onChange(listener: () => void): () => void;
  dispose(): void;
}

export interface ITrialServiceDeps {
  /** A backend is configured: a build without one offers nothing. */
  configured: () => boolean;
  accountId: () => string | undefined;
  onIdentityChange: (listener: () => void) => () => void;
  subscription: Pick<
    ISubscriptionAccount,
    'subscribed' | 'status' | 'expectChange' | 'onChange'
  >;
  ownership: Pick<ISceneOwnership, 'refreshNow'>;
  /** The token for the signed-in account, or nothing. */
  auth: () => Promise<IGalleryAuth | undefined>;
  records: ITrialRecords;
  now?: () => number;
  logger?: { info(message: string): void; warn(message: string): void };
}

const START_REFUSALS: Readonly<Record<string, TTrialStartResult>> = {
  unconfirmed: 'needs-email',
  terms_outdated: 'needs-update',
  trial_ineligible: 'ineligible',
  trial_unavailable: 'unavailable',
  banned: 'ineligible',
  signed_out: 'signed-out',
};

const refusalOf = async (response: Response): Promise<string | undefined> => {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null) {
      const { error, message } = body as Record<string, unknown>;
      const word = error ?? message;
      return typeof word === 'string' ? word : undefined;
    }
  } catch {
    // An unreadable refusal is still a refusal.
  }
  return undefined;
};

export const createTrialService = ({
  configured,
  accountId: signedIn,
  onIdentityChange,
  subscription,
  ownership,
  auth,
  records,
  now = Date.now,
  logger,
}: ITrialServiceDeps): ITrialService => {
  const listeners = new Set<() => void>();
  const accountId = (): string | undefined =>
    configured() ? signedIn() : undefined;

  /** The offer as last read, for the account it was read for. */
  let offer: { accountId: string; offer: ITrialOffer | undefined } | undefined;
  let reading: Promise<void> | undefined;
  let lastReadAt = 0;

  const emit = () => {
    [...listeners].forEach((listener) => {
      try {
        listener();
      } catch (error) {
        logger?.warn(`A trial listener failed: ${String(error)}`);
      }
    });
  };

  const offerOf = (id: string): ITrialOffer | undefined =>
    offer?.accountId === id ? offer.offer : undefined;

  /** The token, for the account it was asked for only. */
  const authFor = async (id: string): Promise<IGalleryAuth | undefined> => {
    try {
      const token = await auth();
      return token && accountId() === id ? token : undefined;
    } catch {
      return undefined;
    }
  };

  const read = (force = false): Promise<void> => {
    const id = accountId();
    if (!id) {
      return Promise.resolve();
    }
    if (reading) {
      return reading;
    }
    if (
      !force &&
      offer?.accountId === id &&
      now() - lastReadAt < READ_AGAIN_AFTER_MS
    ) {
      return Promise.resolve();
    }
    reading = (async () => {
      try {
        const token = await authFor(id);
        if (!token) {
          return;
        }
        const response = await rpc(token, 'library_trial_offer', {
          p_mode: BILLING_MODE,
        });
        lastReadAt = now();
        if (response.status === 404) {
          // A server without the trial: no offer, anywhere.
          offer = { accountId: id, offer: undefined };
        } else if (!response.ok) {
          logger?.warn(`The trial offer could not be read: ${response.status}`);
          return;
        } else {
          const parsed = parseTrialOffer(await response.json());
          if (!parsed) {
            logger?.warn('The trial offer did not read');
          }
          if (accountId() === id) {
            offer = { accountId: id, offer: parsed };
          }
        }
        emit();
      } catch (error) {
        logger?.warn(`The trial offer could not be read: ${String(error)}`);
      } finally {
        reading = undefined;
      }
    })();
    return reading;
  };

  /** The trial is running now, by the server's last word and the clock. */
  const running = (id: string): ITrialOffer | undefined => {
    const current = offerOf(id);
    return current?.state === 'active' &&
      current.endsAt &&
      Date.parse(current.endsAt) > now()
      ? current
      : undefined;
  };

  const state = (): ITrialState => {
    const id = accountId();
    if (!id) {
      return trialView({
        signedIn: false,
        offer: undefined,
        termsVersion: PLUS_TERMS_VERSION,
        member: false,
        memberIsTrial: false,
        memory: records.memory(''),
        now: now(),
      });
    }
    if (offer?.accountId !== id) {
      read().catch(() => undefined);
    }
    const current = offerOf(id);
    const member = subscription.subscribed();
    return trialView({
      signedIn: true,
      offer: current,
      termsVersion: PLUS_TERMS_VERSION,
      member,
      memberIsTrial: member && current?.state === 'active',
      memory: records.memory(id),
      now: now(),
    });
  };

  const start = async (
    locale: unknown,
    termsShown: unknown,
  ): Promise<TTrialStartResult> => {
    const id = accountId();
    if (!id) {
      return 'signed-out';
    }
    if (termsShown !== PLUS_TERMS_VERSION) {
      logger?.warn(
        `A trial was asked under terms revision ${String(termsShown)}, and ${PLUS_TERMS_VERSION} is in force: the terms are shown again`,
      );
      return 'terms-changed';
    }
    if (!offerOf(id)) {
      await read(true);
    }
    if (!state().offerable) {
      // Asked for something the server or this build does not offer now.
      const current = offerOf(id);
      return current && PLUS_TERMS_VERSION < current.termsVersion
        ? 'needs-update'
        : 'ineligible';
    }
    const token = await authFor(id);
    if (!token) {
      return 'failed';
    }
    let response: Response;
    try {
      response = await (token.fetchImpl ?? fetch)(
        `${token.config.apiUrl}/start-plus-trial`,
        {
          method: 'POST',
          headers: headers(token),
          body: JSON.stringify({
            app: TRIAL_APP,
            // The Stripe mode this build buys in (`common/billingMode.ts`),
            // as Plus's checkout: a release sends none, read as live.
            ...(BILLING_MODE === 'test' ? { mode: 'test' } : {}),
            termsVersion: PLUS_TERMS_VERSION,
            locale: isCheckoutLocale(locale) ? locale : 'en',
          }),
        },
      );
    } catch (error) {
      logger?.warn(`The trial could not be reached: ${String(error)}`);
      return 'failed';
    }
    if (!response.ok) {
      const refusal = await refusalOf(response);
      logger?.warn(
        `The trial was refused: ${response.status} ${refusal ?? 'without a word'}`,
      );
      read(true).catch(() => undefined);
      return (
        (refusal !== undefined ? START_REFUSALS[refusal] : undefined) ??
        'failed'
      );
    }
    let parsed: ITrialOffer | undefined;
    try {
      parsed = parseTrialOffer(await response.json());
    } catch {
      parsed = undefined;
    }
    if (accountId() === id && parsed) {
      offer = { accountId: id, offer: parsed };
      lastReadAt = now();
    }
    logger?.info(
      `The trial started; it ends ${parsed?.endsAt ?? 'when the server says'}`,
    );
    // The row is written: the play rule reads it now, and the store again.
    subscription.expectChange();
    ownership.refreshNow().catch((error: unknown) => {
      logger?.warn(
        `The store was not read again after the trial: ${String(error)}`,
      );
    });
    emit();
    return parsed?.state === 'active' ? 'started' : 'failed';
  };

  const offIdentity = onIdentityChange(() => {
    read(true).catch(() => undefined);
    emit();
  });
  /** What the play rule said last: a change of it reads the offer at once. */
  let lastPlay = '';
  const offSubscription = subscription.onChange(() => {
    const status = subscription.status();
    const play = `${String(subscription.subscribed())}:${status?.until ?? ''}:${String(status?.renewing)}`;
    // The trial starting, ending, or a subscription taking its place.
    read(play !== lastPlay).catch(() => undefined);
    lastPlay = play;
    emit();
  });

  return {
    state,
    start: (locale, termsShown) => {
      logger?.info('Start the trial: asked');
      return start(locale, termsShown)
        .catch((error: unknown): TTrialStartResult => {
          logger?.warn(`Starting the trial failed: ${String(error)}`);
          return 'failed';
        })
        .then((result) => {
          logger?.info(`Start the trial: ${result}`);
          return result;
        });
    },
    dismiss: (what) => {
      const id = accountId();
      if (!id || !isTrialDismissal(what)) {
        return;
      }
      const endsAt = offerOf(id)?.endsAt;
      if (!endsAt) {
        return;
      }
      records.update(id, (was) =>
        what === 'reminder'
          ? { ...was, reminderDismissed: endsAt }
          : { ...was, endedDismissed: endsAt },
      );
      emit();
    },
    reportExit: async (reason) => {
      const id = accountId();
      const endsAt = id ? offerOf(id)?.endsAt : undefined;
      if (!id || !isTrialExitReason(reason) || !endsAt) {
        return false;
      }
      try {
        const token = await authFor(id);
        if (!token) {
          return false;
        }
        const response = await rpc(token, 'report_trial_exit', {
          p_reason: reason,
          p_note: null,
        });
        if (!response.ok) {
          logger?.warn(`The trial's answer was refused: ${response.status}`);
          return false;
        }
      } catch (error) {
        logger?.warn(`The trial's answer could not be sent: ${String(error)}`);
        return false;
      }
      records.update(id, (was) => ({ ...was, exitAnswered: endsAt }));
      logger?.info(`The trial's answer was kept: ${reason}`);
      emit();
      return true;
    },
    trialPlaying: () => {
      const id = accountId();
      const trial = id ? running(id) : undefined;
      return trial?.endsAt && subscription.subscribed()
        ? { endsAt: trial.endsAt }
        : undefined;
    },
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: () => {
      offIdentity();
      offSubscription();
      listeners.clear();
    },
  };
};
