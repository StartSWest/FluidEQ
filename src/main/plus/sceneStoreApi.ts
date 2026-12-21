/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  buyFailureOf,
  CREDIT_PACK_ID,
  type TCheckoutLocale,
  parseSceneStore,
  type ISceneStore,
  type TBuyFailure,
  type TCheckoutFailure,
  type TStarterFailure,
  type TStoreFailure,
  type TSuspensionRefundFailure,
} from '../../common/sceneStore';
import {
  BILLING_MODE,
  isCheckoutForMode,
  type TBillingMode,
} from '../../common/billingMode';
import { PLUS_TERMS_VERSION } from '../../common/plusTerms';
import type { ISaleFrom } from '../../common/storeSteps';
import {
  parseLibraryFields,
  type ILibraryFields,
} from '../../common/subscription';
import type { IGalleryAuth } from './galleryAccess';
import { headers, rpc } from './galleryApi';

/**
 * The store's four questions to the server (premium 0055 and 0057): what this
 * account holds, the starter credits, one scene bought, and a page to pay
 * for a pack. Every rule — who may buy, what a pack costs, whether a credit is
 * there to spend — is the server's; this only carries the answers.
 */

/** Whatever the server said about a refusal: PostgREST's `message`, the function's `error`. */
const refusalOf = async (response: Response): Promise<unknown> => {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null) {
      const { message, error } = body as Record<string, unknown>;
      return message ?? error;
    }
  } catch {
    // An unreadable refusal is still a refusal; its status decides.
  }
  return undefined;
};

export const storeFailureOf = (status: number): TStoreFailure => {
  if (status === 401) {
    return 'signed-out';
  }
  // A server before 0055 has no such function: there is no store to show.
  return status === 404 ? 'unavailable' : 'server';
};

/**
 * What the account holds, and what the same answer says of Plus (premium
 * 0122's `libraryPlans` and `library`, `common/subscription.ts`). Plus's
 * fields travel beside the store rather than in it: the store is kept on
 * disk as the account's, and what Plus is doing is only ever decided on an
 * answer heard in this run. The plans are those of the Stripe mode this
 * build buys in (`common/billingMode.ts`).
 */
export const fetchSceneStore = async (
  auth: IGalleryAuth,
): Promise<
  | { ok: true; store: ISceneStore; library: ILibraryFields }
  | { ok: false; reason: TStoreFailure }
> => {
  let response: Response;
  try {
    response = await rpc(auth, 'my_store', { p_parts: true });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (!response.ok) {
    return { ok: false, reason: storeFailureOf(response.status) };
  }
  try {
    const body: unknown = await response.json();
    const store = parseSceneStore(body);
    return store
      ? { ok: true, store, library: parseLibraryFields(body, BILLING_MODE) }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'server' };
  }
};

/** One scene for one credit. The balance it answers is re-read with the store. */
export const buyScene = async (
  auth: IGalleryAuth,
  scene: { authorId: string; sceneId: string },
): Promise<{ ok: true } | { ok: false; reason: TBuyFailure }> => {
  let response: Response;
  try {
    response = await rpc(auth, 'buy_scene', {
      p_author: scene.authorId,
      p_scene: scene.sceneId,
      p_parts: true,
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.ok) {
    return { ok: true };
  }
  if (response.status === 404) {
    return { ok: false, reason: 'unavailable' };
  }
  const failure = buyFailureOf(await refusalOf(response));
  return {
    ok: false,
    reason:
      failure === 'server' && response.status === 401 ? 'signed-out' : failure,
  };
};

export const claimStarterCredits = async (
  auth: IGalleryAuth,
): Promise<{ ok: true } | { ok: false; reason: TStarterFailure }> => {
  let response: Response;
  try {
    response = await rpc(auth, 'claim_starter_credits', {});
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.ok) {
    return { ok: true };
  }
  if ((await refusalOf(response)) === 'unconfirmed') {
    return { ok: false, reason: 'unconfirmed' };
  }
  return { ok: false, reason: storeFailureOf(response.status) };
};

/** Stripe's own page, and nothing else, is a place this app sends somebody to pay. */
export const STRIPE_CHECKOUT_ORIGIN = 'https://checkout.stripe.com';

/**
 * A Stripe Checkout page made for this account and this pack, in the Stripe
 * mode this build buys in (`common/billingMode.ts`): test under `pnpm dev`,
 * live in every build that ships. The server sells a test page to any
 * account (premium 0126), and a pack with no test price is not on sale, as
 * for a pack with no price. A build that buys in test mode opens a test
 * session's page alone (`isCheckoutForMode`): a server from before premium
 * 0126 ignores the mode and answers a live page. Why a page is not opened
 * goes to `logger`, because the window can only say that something failed.
 */
export const startCreditCheckout = async (
  auth: IGalleryAuth,
  packId: string,
  locale: TCheckoutLocale,
  {
    mode = BILLING_MODE,
    from,
    logger,
  }: {
    mode?: TBillingMode;
    /** Where in the app this was pressed (premium 0194). */
    from?: ISaleFrom;
    logger?: { warn(message: string): void };
  } = {},
): Promise<
  { ok: true; url: string } | { ok: false; reason: TCheckoutFailure }
> => {
  if (!CREDIT_PACK_ID.test(packId)) {
    return { ok: false, reason: 'not-on-sale' };
  }
  let response: Response;
  try {
    response = await (auth.fetchImpl ?? fetch)(
      `${auth.config.apiUrl}/create-credit-checkout`,
      {
        method: 'POST',
        headers: headers(auth),
        // The terms this app shows; the server records the agreement and
        // refuses one older than the terms credits are sold under. The
        // language picks Stripe's and the page the payment returns to; a
        // server from before it ignores the field. The mode is sent only
        // when it is test, so a release asks exactly what it always asked.
        // Where it was pressed goes under the terms agreed to right here.
        body: JSON.stringify({
          packId,
          termsVersion: PLUS_TERMS_VERSION,
          locale,
          ...(mode === 'test' ? { mode } : {}),
          ...(from ? { from } : {}),
        }),
      },
    );
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (!response.ok) {
    const refusal = await refusalOf(response);
    if (refusal === 'unconfirmed') {
      return { ok: false, reason: 'unconfirmed' };
    }
    if (refusal === 'terms_outdated') {
      return { ok: false, reason: 'terms-outdated' };
    }
    // `pack_not_on_sale`: a pack the store lists with no Stripe price yet. A
    // server without the function answers 404 with no such word.
    if (refusal === 'pack_not_on_sale' || refusal === 'invalid_pack') {
      logger?.warn(
        `Get more credits: ${packId} is not on sale in ${mode} mode`,
      );
      return { ok: false, reason: 'not-on-sale' };
    }
    logger?.warn(
      `Get more credits: the server answered ${response.status} (${
        typeof refusal === 'string' ? refusal : 'no reason'
      })`,
    );
    return { ok: false, reason: storeFailureOf(response.status) };
  }
  try {
    const body: unknown = await response.json();
    const url =
      typeof body === 'object' && body !== null
        ? (body as Record<string, unknown>).url
        : undefined;
    if (typeof url === 'string' && isCheckoutForMode(url, mode)) {
      return { ok: true, url };
    }
    // The page itself is never written down: its address opens a session
    // made for this account.
    logger?.warn(
      `Get more credits: the server answered a page that is not a ${mode}-mode Stripe checkout`,
    );
    return { ok: false, reason: 'server' };
  } catch {
    logger?.warn('Get more credits: the server answered no page');
    return { ok: false, reason: 'server' };
  }
};

const SUSPENSION_REFUSALS = new Map<unknown, TSuspensionRefundFailure>([
  ['too_late', 'too-late'],
  ['nothing_to_refund', 'nothing-to-refund'],
  ['not_suspended', 'not-suspended'],
]);

/** The one ask a suspended account has: its refund, paid at the deletion. */
export const requestSuspensionRefund = async (
  auth: IGalleryAuth,
): Promise<{ ok: true } | { ok: false; reason: TSuspensionRefundFailure }> => {
  let response: Response;
  try {
    response = await rpc(auth, 'request_suspension_refund', {});
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.ok) {
    return { ok: true };
  }
  const refusal = SUSPENSION_REFUSALS.get(await refusalOf(response));
  return { ok: false, reason: refusal ?? storeFailureOf(response.status) };
};

/** Notices read: never shown again, on this computer or any other. */
export const dismissNotices = async (
  auth: IGalleryAuth,
  ids: readonly number[],
): Promise<boolean> => {
  try {
    const response = await rpc(auth, 'dismiss_notices', { p_ids: ids });
    return response.ok;
  } catch {
    return false;
  }
};
