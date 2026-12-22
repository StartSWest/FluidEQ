import type { IAccountConfig } from 'common/accountConfig';
import { BILLING_MODE, type TBillingMode } from '../../common/billingMode';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IAccountSession } from './session';
import {
  isTestModeRow,
  lastSeenOf,
  readEntitlementRow,
  resolveEntitlementState,
  type IEntitlementRecord,
  type IEntitlementStatus,
  type TEntitlementState,
} from './entitlementRecord';

// Re-exported so nothing that asks about membership has to know that what a
// record means (`entitlementRecord.ts`) lives apart from when it is asked.
export {
  ENTITLEMENT_GRACE_MS,
  isEntitlementRecord,
  resolveEntitlementState,
} from './entitlementRecord';
export type {
  IEntitlementRecord,
  IEntitlementStatus,
  TEntitlementState,
} from './entitlementRecord';

/**
 * Whether the signed-in account is paying for Plus, and since when we knew.
 *
 * The server is asked at EVENTS, never on a clock. The machine waking, the
 * screen unlocking, the window coming back, the account signing in, a person
 * pressing Refresh — each of those means somebody is at the machine, which is
 * both when an answer is worth having and the only time a change to it could
 * be seen. `checkIfDue` compares the clock against the last completed check and
 * declines when that was recent; nothing here counts down. The update checker
 * in `signedAutoUpdates.ts` reached the same design for the same reason: a timer
 * does not run while a laptop sleeps, so the schedule drifts by however long the
 * lid was shut and fires with nobody there.
 *
 * OFFLINE IS NOT "NOT ENTITLED". Every path that cannot reach the server leaves
 * the last confirmed answer standing. Being on a plane, or on a studio machine
 * that never sees the internet, must not take away something somebody paid for
 * — so a confirmed subscription keeps working for a grace window after the last
 * time the server was heard from, and nothing is deleted when that window ends.
 * Reconnecting restores it at once.
 */

/**
 * How stale the last check has to be before an event triggers another.
 *
 * Four hours, the same as the update checker: a resume and an unlock usually
 * land together and the window is shown right after, and one request answers
 * all three.
 */
export const ENTITLEMENT_STALE_AFTER_MS = 4 * 60 * 60 * 1000;

/**
 * What one read of the row came to, for the account it was asked for while
 * that account is still the one signed in: `answered` with the row it gave
 * (undefined for none), or `unreachable` — no network, or the server failing
 * (5xx). A refusal (4xx) is neither: the server was heard and said nothing
 * about Plus. Plus's ending is decided on these (`subscriptionAccount.ts`),
 * and a read that never left this computer (no token) is not one.
 */
export type TEntitlementRead =
  | {
      kind: 'answered';
      accountId: string;
      record: IEntitlementRecord | undefined;
      at: number;
    }
  | { kind: 'unreachable'; accountId: string; at: number };

export interface IEntitlement {
  status(): IEntitlementStatus;
  /** The row this computer keeps for the signed-in account, as last confirmed. */
  record(): IEntitlementRecord | undefined;
  /** Hear about changes. Returns the unsubscribe. */
  subscribe(listener: (status: IEntitlementStatus) => void): () => void;
  /** Hear every read of the row as it lands (`TEntitlementRead`). */
  onRead(listener: (read: TEntitlementRead) => void): () => void;
  /** Announce that something happened; a check follows only if one is due. */
  checkIfDue(reason: string): Promise<void>;
  /** A check regardless of when the last one was — for a Refresh button. */
  checkNow(): Promise<IEntitlementStatus>;
  /**
   * Somebody has been sent to the merchant's own page to pay or to cancel.
   * Until the answer moves, every event checks: staleness is the wrong
   * question at the one moment the answer is known to be about to change.
   */
  expectChange(): void;
  /** The account is gone; there is nothing to be entitled through. */
  forget(): void;
}

export interface IEntitlementOptions {
  config: IAccountConfig;
  session: IAccountSession;
  store: IEncryptedJsonStore<IEntitlementRecord>;
  onChange: (status: IEntitlementStatus) => void;
  logger?: { info(message: string): void; warn(message: string): void };
  now?: () => number;
  /** Injected so a test never reaches a network. */
  fetchImpl?: typeof fetch;
  /**
   * The Stripe mode this build sells in (`common/billingMode.ts`); a test
   * sets it. A build that sells live counts a test-mode row only when the
   * server counts it (`IEntitlementRecord.uncounted`).
   */
  sells?: TBillingMode;
  /**
   * DEVELOPMENT ONLY. A fixed answer in place of the server's, so the premium
   * path can be looked at before a backend exists. `main.ts` supplies this
   * solely when the app is not packaged and an environment variable asks for
   * it; a release build has no way to set it. It grants nothing a copy of the
   * app could not grant itself by being rebuilt — the server still only serves
   * packs to a paying account, and a pack still has to verify.
   */
  developmentOverride?: IEntitlementStatus;
}

/** How often the kept record is told the time: a write an hour at most. */
const SEEN_EVERY_MS = 60 * 60 * 1000;

export const createEntitlement = (
  options: IEntitlementOptions,
): IEntitlement => {
  const { config, session, store, onChange } = options;
  const { logger } = options;
  const now = options.now ?? Date.now;
  const fetchImpl = options.fetchImpl ?? fetch;
  const sells = options.sells ?? BILLING_MODE;

  let record: IEntitlementRecord | undefined;
  // The disk is read the first time the cipher can read it, not here: this is
  // built before Electron's `ready`, and on Windows the credential cipher
  // reports itself unavailable until then. Reading in the constructor found
  // nothing on every launch and threw away a fortnight of grace with it.
  let loaded = false;
  // The moment the server was last actually reached, successfully or with a
  // refusal. A network failure does not count, so being offline retries on the
  // next event rather than waiting four hours for one that might work.
  let lastCheckedAt = 0;
  let lastCheckedAccountId: string | undefined;
  let generation = 0;
  let inFlight:
    | {
        accountId: string | undefined;
        generation: number;
        promise: Promise<IEntitlementStatus>;
      }
    | undefined;
  /**
   * The status as it read when somebody was sent to the merchant, while that
   * answer is still owed.
   *
   * Paying is the one event this app cannot hear about. The merchant's notice
   * reaches the server, not the machine, so the only moment the app can learn
   * of it is the person coming back to the window — and that is exactly when
   * the four-hour staleness test refused to ask, because the check made
   * minutes earlier, before they paid, still counted as recent. Plus stayed
   * off until the app was started again, over a message promising it would
   * turn on. So while an answer is owed, every event asks, and the wait ends
   * the moment the answer differs from the one they left with.
   */
  let awaiting: string | undefined;

  const stored = (): IEntitlementRecord | undefined => {
    if (!loaded && store.available()) {
      record = store.read();
      loaded = true;
    }
    return record;
  };

  const ownRecord = (): IEntitlementRecord | undefined => {
    const current = stored();
    const { identity } = session.state();
    return current && identity && current.userId === identity.id
      ? current
      : undefined;
  };

  // The development pin (`FLUIDEQ_DEV_ENTITLED=1`) holds for the whole run.
  const override = options.developmentOverride;

  let lastAnnounced: string | undefined;
  /**
   * The state last seen here, which is not the same as the last ANNOUNCED
   * one: at an ordinary launch the stored record already agrees with the
   * server, so nothing is announced all sitting. Seeded with the first read
   * for exactly that reason — tracked only inside `announce`, this was
   * `undefined` on the one path the flag below exists for.
   */
  let lastState: TEntitlementState | undefined;
  /**
   * When access ended, while nothing has been heard from the server since.
   * Until then every event asks, whatever the staleness rule says: that
   * moment is when the server's answer is most likely to have changed: a
   * subscription may have renewed while this app was not listening, or been
   * taken again in FluidWallpapers.
   *
   * A moment rather than a flag, and cleared where an answer is ADOPTED
   * rather than where one is asked for. Cleared on the ask, a server that
   * refused — or a request that was already in the air before the ending,
   * and so answers with the row from before it — spent the one chance and
   * the wait became the four hours this exists to skip.
   */
  let accessEndedAt: number | undefined;
  const status = (): IEntitlementStatus => {
    const current = override ?? resolveEntitlementState(ownRecord(), now());
    lastAnnounced ??= JSON.stringify(current);
    lastState ??= current.state;
    return current;
  };

  const listeners = new Set<(status: IEntitlementStatus) => void>();
  const readers = new Set<(read: TEntitlementRead) => void>();

  const heard = (read: TEntitlementRead) => {
    readers.forEach((reader) => {
      try {
        reader(read);
      } catch (error) {
        logger?.warn(`A listener to the Plus row failed: ${String(error)}`);
      }
    });
  };

  const announce = (current: IEntitlementStatus) => {
    lastAnnounced = JSON.stringify(current);
    lastState = current.state;
    onChange(current);
    listeners.forEach((listener) => listener(current));
  };

  /** The record told how late it has got (`resolveEntitlementState`). */
  const noteTime = () => {
    const kept = ownRecord();
    const at = now();
    if (kept && at - lastSeenOf(kept) >= SEEN_EVERY_MS) {
      record = { ...kept, seenAt: at };
      try {
        store.write(record);
      } catch (error) {
        // A full disk: known until FluidEQ closes, and never a reason for the
        // check this was asked beside not to be made.
        logger?.warn(`How late it is could not be kept: ${String(error)}`);
      }
    }
  };

  // Comparing two reads at the same time misses expiry between events: both
  // already say "none" while the window is still showing the previous grant.
  const announceIfChanged = () => {
    noteTime();
    const had = lastState === 'active' || lastState === 'grace';
    const current = status();
    if (JSON.stringify(current) === lastAnnounced) {
      return;
    }
    announce(current);
    // Whatever it was. A period that ran out has most likely renewed, and
    // the staleness rule would otherwise sit on "no Plus" for up to four
    // hours with a paid period waiting there.
    if (current.state === 'none' && had) {
      accessEndedAt = now();
    }
  };

  const remember = (next: IEntitlementRecord | undefined) => {
    status();
    record = next;
    loaded = true;
    if (next) {
      store.write(next);
    } else {
      store.clear();
    }
    announceIfChanged();
  };

  /**
   * Whether the server counts the account's Plus row as paid: `my_store`
   * names a `library` exactly when `has_paid_library` holds (premium 0122),
   * which counts a test-mode row only for the accounts it lets try test mode (0125).
   * `unreachable` when it could not be heard; a refusal counts nothing.
   */
  const serverCountsRow = async (
    token: string,
  ): Promise<boolean | 'unreachable'> => {
    let response: Response;
    try {
      response = await fetchImpl(
        new URL('/rest/v1/rpc/my_store', config.supabaseUrl).toString(),
        {
          method: 'POST',
          headers: {
            apikey: config.supabaseAnonKey,
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: '{}',
        },
      );
    } catch (error) {
      logger?.warn(`A test-mode Plus row could not be checked: ${error}`);
      return 'unreachable';
    }
    if (response.status >= 500) {
      logger?.warn(
        `A test-mode Plus row's check was answered ${response.status}.`,
      );
      return 'unreachable';
    }
    if (!response.ok) {
      return false;
    }
    try {
      const body: unknown = await response.json();
      return (
        typeof body === 'object' &&
        body !== null &&
        'library' in body &&
        typeof body.library === 'object' &&
        body.library !== null
      );
    } catch {
      return 'unreachable';
    }
  };

  const fetchRecord = async (
    accountId: string | undefined,
    requestGeneration: number,
  ): Promise<IEntitlementStatus> => {
    // A request begun before access ended answers with the row from before
    // it, and settles nothing about what replaced it.
    const askedAt = now();
    // The last completed check, as it stood before this one: a check that
    // reads the row but cannot hear whether it counts gives it back.
    const checkedBefore = lastCheckedAt;
    const current = () =>
      generation === requestGeneration &&
      session.state().identity?.id === accountId;
    if (!accountId) {
      remember(undefined);
      return status();
    }
    let token: string;
    try {
      token = await session.accessToken();
    } catch {
      // Signed out meanwhile, or the machine is offline. Either way the last
      // answer stands; the session module owns what to do about the account.
      return status();
    }
    if (!current()) {
      return status();
    }
    let response: Response;
    try {
      const url = new URL('/rest/v1/entitlements', config.supabaseUrl);
      url.searchParams.set(
        'select',
        'status,current_period_end,plan,cancel_at_period_end,merchant_livemode',
      );
      // Row security already answers with the caller's row alone; asking by
      // id as well means one mistaken policy on the server can never hand
      // this account somebody else's paid row as its own.
      url.searchParams.set('user_id', `eq.${accountId}`);
      url.searchParams.set('limit', '1');
      response = await fetchImpl(url.toString(), {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
    } catch (error) {
      logger?.warn(`Entitlement check could not reach the server: ${error}`);
      if (current()) {
        heard({ kind: 'unreachable', accountId, at: now() });
      }
      return status();
    }
    if (!current()) {
      return status();
    }
    lastCheckedAt = now();
    lastCheckedAccountId = accountId;
    if (!response.ok) {
      // A refusal is the server's to explain and the session's to act on. It
      // is not evidence that the subscription ended.
      logger?.warn(`Entitlement check was answered ${response.status}.`);
      if (response.status >= 500) {
        heard({ kind: 'unreachable', accountId, at: now() });
      }
      return status();
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return status();
    }
    if (!current()) {
      return status();
    }
    let read = readEntitlementRow(body, accountId, now());
    if (read && sells === 'live' && isTestModeRow(body)) {
      const counted = await serverCountsRow(token);
      if (!current()) {
        return status();
      }
      if (counted === 'unreachable') {
        // Not heard is not "not counted": the last answer stands, and the
        // next event asks again, as it does for a row that was not heard.
        lastCheckedAt = checkedBefore;
        heard({ kind: 'unreachable', accountId, at: now() });
        return status();
      }
      if (!counted) {
        read = { ...read, uncounted: true };
      }
    }
    remember(read);
    heard({ kind: 'answered', accountId, record: read, at: now() });
    // An ending later than now was seen on a clock that was ahead.
    if (
      accessEndedAt !== undefined &&
      (askedAt >= accessEndedAt || accessEndedAt > now())
    ) {
      accessEndedAt = undefined;
    }
    if (awaiting !== undefined && JSON.stringify(status()) !== awaiting) {
      awaiting = undefined;
    }
    return status();
  };

  const checkNow = () => {
    announceIfChanged();
    const accountId = session.state().identity?.id;
    if (
      inFlight &&
      inFlight.accountId === accountId &&
      inFlight.generation === generation
    ) {
      return inFlight.promise;
    }
    const promise = fetchRecord(accountId, generation).finally(() => {
      if (inFlight?.promise === promise) {
        inFlight = undefined;
      }
      announceIfChanged();
    });
    inFlight = { accountId, generation, promise };
    return promise;
  };

  return {
    status,
    record: ownRecord,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onRead: (reader) => {
      readers.add(reader);
      return () => {
        readers.delete(reader);
      };
    },
    checkNow,
    checkIfDue: async (reason) => {
      announceIfChanged();
      if (session.state().status !== 'signed-in') {
        return;
      }
      // Checked in the future: the clock was ahead then and has been put
      // right, and the answer it was given was judged on the wrong day.
      const age = now() - lastCheckedAt;
      if (
        accessEndedAt === undefined &&
        awaiting === undefined &&
        lastCheckedAccountId === session.state().identity?.id &&
        age >= 0 &&
        age < ENTITLEMENT_STALE_AFTER_MS
      ) {
        return;
      }
      logger?.info(`Checking account access after ${reason}.`);
      await checkNow();
    },
    expectChange: () => {
      awaiting = JSON.stringify(status());
      // A check started before an accepted grant cannot satisfy its refresh,
      // or return later and overwrite the newly confirmed membership.
      generation += 1;
    },
    forget: () => {
      generation += 1;
      lastCheckedAt = 0;
      lastCheckedAccountId = undefined;
      awaiting = undefined;
      remember(undefined);
    },
  };
};
