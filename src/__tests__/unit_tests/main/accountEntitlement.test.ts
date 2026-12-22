/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

import type { IEncryptedJsonStore } from '../../../main/encryptedJsonStore';
import type {
  IAccountSession,
  IAccountState,
} from '../../../main/account/session';
import {
  createEntitlement,
  ENTITLEMENT_GRACE_MS,
  ENTITLEMENT_STALE_AFTER_MS,
  isEntitlementRecord,
  resolveEntitlementState,
  type IEntitlementOptions,
  type IEntitlementRecord,
  type IEntitlementStatus,
} from '../../../main/account/entitlement';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

const CONFIG = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: `sb_publishable_${'a'.repeat(40)}`,
  apiUrl: 'https://project.supabase.co/functions/v1',
};

const record = (
  over: Partial<IEntitlementRecord> = {},
): IEntitlementRecord => ({
  userId: 'user-1',
  status: 'active',
  periodEndsAt: NOW + 20 * DAY,
  verifiedAt: NOW - DAY,
  plan: 'library-monthly',
  cancelAtPeriodEnd: false,
  ...over,
});

describe('what a stored subscription means at a given moment', () => {
  it('is nothing when nothing was ever confirmed', () => {
    expect(resolveEntitlementState(undefined, NOW)).toEqual({ state: 'none' });
  });

  // The positive control beside every "none" below.
  it('is active while the paid period is still running', () => {
    expect(resolveEntitlementState(record(), NOW)).toMatchObject({
      state: 'active',
      plan: 'library-monthly',
      renewing: true,
    });
  });

  /**
   * "Will not renew" is a flag beside an `active` status, not a status. The
   * period already paid for runs to its end; cutting somebody off the moment
   * they decide not to continue is what earns a chargeback.
   */
  it('keeps a cancelled subscription on until the period it paid for ends', () => {
    const status = resolveEntitlementState(
      record({ status: 'active', cancelAtPeriodEnd: true }),
      NOW,
    );
    expect(status.state).toBe('active');
    expect(status.renewing).toBe(false);
  });

  it('keeps a trial and a card being retried on', () => {
    expect(
      resolveEntitlementState(record({ status: 'trialing' }), NOW).state,
    ).toBe('active');
    expect(
      resolveEntitlementState(record({ status: 'past_due' }), NOW).state,
    ).toBe('active');
  });

  it.each([
    'canceled',
    'cancelled',
    'unpaid',
    'paused',
    'incomplete',
    'incomplete_expired',
    'anything-else',
  ])('is nothing under the merchant status %s', (status) => {
    expect(resolveEntitlementState(record({ status }), NOW).state).toBe('none');
  });

  /**
   * The period we last saw has ended but the server was heard from recently.
   * The likeliest explanation is that it renewed while we were offline, so it
   * stays on — with a visible end to that assumption.
   */
  it('enters grace when the period ended but the last confirmation is recent', () => {
    const verifiedAt = NOW - 3 * DAY;
    const status = resolveEntitlementState(
      record({ periodEndsAt: NOW - DAY, verifiedAt }),
      NOW,
    );
    expect(status.state).toBe('grace');
    expect(status.graceEndsAt).toBe(verifiedAt + ENTITLEMENT_GRACE_MS);
  });

  it('holds the grace boundary exactly', () => {
    const verifiedAt = NOW - ENTITLEMENT_GRACE_MS;
    const lapsed = record({ periodEndsAt: NOW - DAY, verifiedAt });
    // One millisecond inside the window is still grace; on the boundary it
    // has ended. The rule is "lapses at", not "lapses after".
    expect(resolveEntitlementState(lapsed, NOW - 1).state).toBe('grace');
    expect(resolveEntitlementState(lapsed, NOW).state).toBe('none');
  });

  /**
   * A clock set backwards would otherwise buy another fortnight for free.
   * A confirmation dated later than the period's end counts from that end.
   */
  it('goes on from the latest time it has seen, not from an earlier clock', () => {
    const status = resolveEntitlementState(
      record({ periodEndsAt: NOW - DAY, verifiedAt: NOW + 365 * DAY }),
      NOW,
    );
    expect(status.state).toBe('none');
    expect(
      resolveEntitlementState(
        record({
          periodEndsAt: NOW + DAY,
          verifiedAt: NOW,
          seenAt: NOW + 2 * DAY,
        }),
        NOW,
      ),
    ).toMatchObject({
      state: 'grace',
      graceEndsAt: NOW + ENTITLEMENT_GRACE_MS,
    });
  });

  /**
   * A read made after the period ended confirms nothing paid: the row just
   * has not moved. Counted from that read, the grace started again at every
   * answer, and an old membership's row that ended on 2026-10-20 and was
   * never moved read as Plus for as long as the server could be reached.
   */
  it('counts the grace from the period’s end when the row was read after it', () => {
    const at = Date.parse('2026-11-27T12:00:00.000Z');
    const stale = record({
      periodEndsAt: Date.parse('2026-10-20T00:00:00.000Z'),
      verifiedAt: at,
    });
    expect(resolveEntitlementState(stale, at)).toEqual({ state: 'none' });
    // The control: a period that ended yesterday, read now, is a renewal
    // whose notice may still be on its way, and keeps its fortnight.
    const late = record({ periodEndsAt: at - DAY, verifiedAt: at });
    expect(resolveEntitlementState(late, at)).toMatchObject({
      state: 'grace',
      graceEndsAt: at - DAY + ENTITLEMENT_GRACE_MS,
    });
  });

  /**
   * Plus is the scene subscription's two plans. Nobody holds the old
   * membership (Buy Me a Coffee, trials, gifts, earned months), and a row
   * of it still on the server must never read as Plus.
   */
  it.each(['plus', 'trial', 'maker', 'gift', '', 'library-weekly'])(
    'reads a row under the plan %p as no Plus, period running or not',
    (plan) => {
      expect(resolveEntitlementState(record({ plan }), NOW)).toEqual({
        state: 'none',
      });
    },
  );

  /**
   * A gift of Plus (premium 0144): its own plan, `active` while it lasts
   * and never renewing, so it ends on its day with no grace after.
   */
  it('reads a gift’s row as Plus while it lasts, and ends it on its day', () => {
    const gift = { plan: 'library-gift', cancelAtPeriodEnd: true };
    expect(
      resolveEntitlementState(
        record({ ...gift, periodEndsAt: NOW + DAY }),
        NOW,
      ),
    ).toEqual({
      state: 'active',
      plan: 'library-gift',
      periodEndsAt: NOW + DAY,
      renewing: false,
    });
    expect(
      resolveEntitlementState(
        record({ ...gift, periodEndsAt: NOW - 1, verifiedAt: NOW - DAY }),
        NOW,
      ).state,
    ).toBe('none');
    expect(
      resolveEntitlementState(
        record({ ...gift, status: 'canceled', periodEndsAt: NOW - 1 }),
        NOW,
      ).state,
    ).toBe('none');
  });

  it('reads both of Plus’s plans as Plus', () => {
    expect(
      resolveEntitlementState(record({ plan: 'library-yearly' }), NOW).state,
    ).toBe('active');
    expect(
      resolveEntitlementState(record({ plan: 'library-monthly' }), NOW).state,
    ).toBe('active');
  });

  /**
   * Grace is for a renewal the app may have missed. A membership cancelled
   * to end with its period was never going to renew, so it ends on the day
   * it said it would — the enter-grace case above is the positive control.
   */
  it('ends a cancelled subscription with its period, without grace', () => {
    expect(
      resolveEntitlementState(
        record({
          cancelAtPeriodEnd: true,
          periodEndsAt: NOW - DAY,
          verifiedAt: NOW - 3 * DAY,
        }),
        NOW,
      ).state,
    ).toBe('none');
  });

  // `is active while the paid period is still running` is its positive control.
  it('is nothing for a test-mode row the server does not count', () => {
    expect(
      resolveEntitlementState(record({ uncounted: true }), NOW).state,
    ).toBe('none');
  });

  it('is nothing once both the period and the grace window are gone', () => {
    expect(
      resolveEntitlementState(
        record({ periodEndsAt: NOW - 30 * DAY, verifiedAt: NOW - 30 * DAY }),
        NOW,
      ).state,
    ).toBe('none');
  });
});

describe('the stored shape guard', () => {
  it('accepts a complete record, renewing or not', () => {
    expect(isEntitlementRecord(record())).toBe(true);
    expect(isEntitlementRecord(record({ cancelAtPeriodEnd: true }))).toBe(true);
    expect(isEntitlementRecord(record({ uncounted: true }))).toBe(true);
  });

  it.each([
    ['no user', { ...record(), userId: '' }],
    ['a non-numeric period', { ...record(), periodEndsAt: 'soon' }],
    ['an infinite period', { ...record(), periodEndsAt: Infinity }],
    ['a missing plan', { ...record(), plan: undefined }],
    [
      'a renewal flag that is not a boolean',
      { ...record(), cancelAtPeriodEnd: 'no' },
    ],
    [
      'a record from before the flag existed',
      { ...record(), cancelAtPeriodEnd: undefined },
    ],
    ['an uncounted mark that is not true', { ...record(), uncounted: false }],
    ['not an object', 'active'],
  ])('rejects a record with %s', (_label, value) => {
    expect(isEntitlementRecord(value)).toBe(false);
  });
});

describe('the entitlement controller', () => {
  let clock: number;
  let accountState: IAccountState;
  let accessToken: jest.Mock<Promise<string>, []>;
  let stored: IEntitlementRecord | undefined;
  let changes: IEntitlementStatus[];
  let fetchImpl: jest.Mock;
  let timeoutSpy: jest.SpiedFunction<typeof setTimeout>;
  let intervalSpy: jest.SpiedFunction<typeof setInterval>;

  it('answers the development override without asking anyone', async () => {
    const entitlement = createEntitlement({
      config: CONFIG,
      session: session(),
      store: store(),
      onChange: () => undefined,
      now: () => clock,
      fetchImpl,
      developmentOverride: { state: 'active', plan: 'plus (development)' },
    });
    expect(entitlement.status().state).toBe('active');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('lets a second party hear about changes, and stop hearing', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();
    const heard: string[] = [];
    const stop = entitlement.subscribe((status) => heard.push(status.state));

    await entitlement.checkNow();
    stop();
    entitlement.forget();
    expect(heard).toEqual(['active']);
  });

  const session = (): IAccountSession => ({
    state: () => accountState,
    signUp: jest.fn(),
    signIn: jest.fn(),
    confirmCode: jest.fn(),
    resendCode: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    abandonPending: jest.fn(),
    signInWithGoogle: jest.fn(),
    googleAvailable: jest.fn(),
    cancel: jest.fn(),
    signOut: jest.fn(),
    accessToken,
    dispose: jest.fn(),
  });

  const store = (): IEncryptedJsonStore<IEntitlementRecord> => ({
    available: () => true,
    clear: () => {
      stored = undefined;
    },
    read: () => stored,
    write: (value) => {
      stored = value;
    },
  });

  const row = (over: Record<string, unknown> = {}) => [
    {
      status: 'active',
      current_period_end: new Date(NOW + 20 * DAY).toISOString(),
      plan: 'library-monthly',
      cancel_at_period_end: false,
      ...over,
    },
  ];

  const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

  const build = (over: Partial<IEntitlementOptions> = {}) =>
    createEntitlement({
      config: CONFIG,
      session: session(),
      store: store(),
      onChange: (status) => changes.push(status),
      now: () => clock,
      fetchImpl,
      ...over,
    });

  beforeEach(() => {
    clock = NOW;
    accountState = {
      status: 'signed-in',
      identity: { id: 'user-1', email: 'someone@example.com' },
    };
    accessToken = jest.fn(() => Promise.resolve('access-1'));
    stored = undefined;
    changes = [];
    fetchImpl = jest.fn();
    timeoutSpy = jest.spyOn(global, 'setTimeout');
    intervalSpy = jest.spyOn(global, 'setInterval');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('asks only for the caller’s own row, with both keys, and stores the answer', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();

    const status = await entitlement.checkNow();

    expect(status.state).toBe('active');
    expect(status.renewing).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/rest/v1/entitlements?');
    expect(url).toContain('limit=1');
    expect(new URL(url).searchParams.get('user_id')).toBe('eq.user-1');
    expect((init.headers as Record<string, string>).apikey).toBe(
      CONFIG.supabaseAnonKey,
    );
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer access-1',
    );
    expect(stored).toMatchObject({
      userId: 'user-1',
      status: 'active',
      verifiedAt: NOW,
    });
    expect(changes.map((change) => change.state)).toEqual(['active']);
  });

  it('reads an empty answer as no subscription', async () => {
    stored = record();
    fetchImpl.mockResolvedValue(jsonResponse([]));
    const entitlement = build();

    expect(entitlement.status().state).toBe('active');
    await entitlement.checkNow();
    expect(entitlement.status().state).toBe('none');
    expect(stored).toBeUndefined();
  });

  /** Offline is not "not entitled". Every path that cannot reach the server keeps the last answer. */
  it('keeps the last confirmed answer when the network is down', async () => {
    stored = record();
    fetchImpl.mockRejectedValue(new Error('offline'));
    const entitlement = build();

    const status = await entitlement.checkNow();
    expect(status.state).toBe('active');
    expect(stored).toMatchObject({ status: 'active' });
    expect(changes).toEqual([]);
  });

  it('keeps the last confirmed answer when the server refuses', async () => {
    stored = record();
    fetchImpl.mockResolvedValue(jsonResponse({ message: 'nope' }, 401));
    const entitlement = build();

    expect((await entitlement.checkNow()).state).toBe('active');
    expect(stored).toMatchObject({ status: 'active' });
  });

  it('keeps the last confirmed answer when no token can be had', async () => {
    stored = record();
    accessToken.mockRejectedValue(new Error('offline'));
    const entitlement = build();

    expect((await entitlement.checkNow()).state).toBe('active');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reads a malformed row as no subscription rather than a broken one', async () => {
    fetchImpl.mockResolvedValue(
      jsonResponse(row({ current_period_end: 'sometime' })),
    );
    expect((await build().checkNow()).state).toBe('none');
  });

  it('reads the renewal flag, and only a true one as a cancellation', async () => {
    fetchImpl.mockResolvedValue(
      jsonResponse(row({ cancel_at_period_end: true })),
    );
    expect((await build().checkNow()).renewing).toBe(false);
    fetchImpl.mockResolvedValue(
      jsonResponse(row({ cancel_at_period_end: 'yes' })),
    );
    expect((await build().checkNow()).renewing).toBe(true);
  });

  /** Built before `ready`, when the cipher cannot read; the record is read when it can. */
  it('reads the cached subscription once the store becomes available', () => {
    stored = record();
    let ready = false;
    const entitlement = createEntitlement({
      config: CONFIG,
      session: session(),
      store: { ...store(), available: () => ready },
      onChange: (status) => changes.push(status),
      now: () => clock,
      fetchImpl,
    });
    expect(entitlement.status().state).toBe('none');
    ready = true;
    expect(entitlement.status().state).toBe('active');
  });

  /** A different sign-in must not inherit the previous person's subscription. */
  it('does not credit a stored record to a different account', () => {
    stored = record({ userId: 'somebody-else' });
    expect(build().status().state).toBe('none');
  });

  it('forgets everything when told the account is gone', async () => {
    stored = record();
    const entitlement = build();
    entitlement.forget();
    expect(entitlement.status().state).toBe('none');
    expect(stored).toBeUndefined();
    expect(changes.map((change) => change.state)).toEqual(['none']);
  });

  it('does nothing on an event when nobody is signed in', async () => {
    accountState = { status: 'signed-out' };
    await build().checkIfDue('window shown');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  /**
   * NOT AN INTERVAL. Events announce that somebody is at the machine, and a
   * check follows only when the last one is stale — a resume, an unlock and a
   * window shown land together and are answered by one request.
   */
  it('checks on the first event, then declines until the answer is stale', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();

    await entitlement.checkIfDue('launch');
    await entitlement.checkIfDue('window shown');
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    clock += ENTITLEMENT_STALE_AFTER_MS - 1;
    await entitlement.checkIfDue('wake from sleep');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    clock += 1;
    await entitlement.checkIfDue('wake from sleep');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('asks again once a clock that was ahead has been put right', async () => {
    fetchImpl.mockImplementation(async () => jsonResponse(row()));
    const right = clock;
    const entitlement = build();
    clock = right + 60 * 24 * 60 * 60 * 1000;
    await entitlement.checkIfDue('window shown');
    expect(entitlement.status().state).toBe('none');

    clock = right;
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(entitlement.status().state).toBe('active');
    // Settled: the next event asks nothing.
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not believe a clock more than a year ahead, offline as well', () => {
    stored = record();
    const right = clock;
    const entitlement = build();
    clock = right + 5 * 365 * 24 * 60 * 60 * 1000;
    entitlement.checkIfDue('window shown').catch(() => undefined);
    clock = right;
    expect(entitlement.status().state).toBe('active');
  });

  /**
   * Paying happens at the merchant, in a browser: the server hears of it and
   * this machine does not, so the person coming back to the window is the
   * only news the app gets. The check made minutes earlier — before they
   * paid — is exactly the answer that is now wrong, and counting it as recent
   * enough left Plus off until the app was started again.
   */
  it('asks on every event after somebody is sent to pay, however recent the last answer', async () => {
    fetchImpl.mockResolvedValue(jsonResponse([]));
    const entitlement = build();

    await entitlement.checkIfDue('launch');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    entitlement.expectChange();
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    // Still nothing paid: the next come-back asks again rather than giving up
    // on somebody who is still filling in a card.
    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(entitlement.status().state).toBe('none');
  });

  it('goes back to asking only when stale once the answer has moved', async () => {
    fetchImpl.mockResolvedValue(jsonResponse([]));
    const entitlement = build();
    entitlement.expectChange();

    await entitlement.checkIfDue('window focused');
    expect(entitlement.status().state).toBe('none');

    fetchImpl.mockResolvedValue(jsonResponse(row()));
    await entitlement.checkIfDue('window focused');
    expect(entitlement.status().state).toBe('active');
    const asked = fetchImpl.mock.calls.length;

    await entitlement.checkIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(asked);
  });

  /**
   * A failed attempt does not count as a check. Being offline should retry on
   * the next event, not wait four hours for one that might have worked.
   */
  it('does not treat a network failure as a completed check', async () => {
    fetchImpl.mockRejectedValueOnce(new Error('offline'));
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();

    await entitlement.checkIfDue('launch');
    await entitlement.checkIfDue('window shown');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('collapses concurrent checks into one request', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();

    await Promise.all([entitlement.checkNow(), entitlement.checkNow()]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('announces a change once, and only when something changed', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();

    await entitlement.checkNow();
    await entitlement.checkNow();
    expect(changes).toHaveLength(1);
  });

  /**
   * A subscription bought with Stripe's test card, from a development build
   * of this public app, writes a row shaped exactly like a paid one. The
   * server counts it only for the accounts it lets try test mode; a release counted it
   * for anybody, and every scene and look Plus had brought here played again.
   */
  describe('a row in Stripe’s test mode', () => {
    const storeAnswer = (library: boolean) =>
      jsonResponse({
        balance: 0,
        ...(library
          ? {
              library: { until: '2027-01-01', renewing: true, plan: 'monthly' },
            }
          : {}),
      });
    const testRow = () => row({ merchant_livemode: false });
    const asked = () =>
      fetchImpl.mock.calls.map(([url]) => new URL(String(url)).pathname);

    it('asks for the row’s mode with the row', async () => {
      fetchImpl.mockResolvedValue(jsonResponse(row()));
      await build().checkNow();
      const [url] = fetchImpl.mock.calls[0] as [string];
      expect(new URL(url).searchParams.get('select')).toContain(
        'merchant_livemode',
      );
    });

    it('is no Plus in a release when the server does not count it', async () => {
      fetchImpl
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockResolvedValueOnce(storeAnswer(false));
      const entitlement = build({ sells: 'live' });

      expect((await entitlement.checkNow()).state).toBe('none');
      expect(asked()).toEqual([
        '/rest/v1/entitlements',
        '/rest/v1/rpc/my_store',
      ]);
      const [, init] = fetchImpl.mock.calls[1] as [string, RequestInit];
      expect(init.method).toBe('POST');
      expect((init.headers as Record<string, string>).Authorization).toBe(
        'Bearer access-1',
      );
      expect(stored).toMatchObject({ status: 'active', uncounted: true });
    });

    it('ends the Plus a release kept from before, when the server does not count it', async () => {
      stored = record();
      fetchImpl
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockResolvedValueOnce(storeAnswer(false));
      const entitlement = build({ sells: 'live' });
      expect(entitlement.status().state).toBe('active');

      await entitlement.checkNow();
      expect(entitlement.status().state).toBe('none');
      expect(changes.map((change) => change.state)).toEqual(['none']);
    });

    // The positive control: an account the server lets try test mode keeps its test Plus.
    it('is Plus in a release when the server counts it', async () => {
      fetchImpl
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockResolvedValueOnce(storeAnswer(true));
      const entitlement = build({ sells: 'live' });

      expect((await entitlement.checkNow()).state).toBe('active');
      expect(stored?.uncounted).toBeUndefined();
    });

    it('is Plus in a development build, which sells in test mode, without asking more', async () => {
      fetchImpl.mockResolvedValue(jsonResponse(testRow()));
      const entitlement = build({ sells: 'test' });

      expect((await entitlement.checkNow()).state).toBe('active');
      expect(asked()).toEqual(['/rest/v1/entitlements']);
    });

    it('asks nothing more of a live row, nor of one that names no mode', async () => {
      fetchImpl.mockResolvedValue(
        jsonResponse(row({ merchant_livemode: true })),
      );
      expect((await build({ sells: 'live' }).checkNow()).state).toBe('active');
      fetchImpl.mockResolvedValue(jsonResponse(row({ plan: 'library-gift' })));
      expect((await build({ sells: 'live' }).checkNow()).state).toBe('active');
      expect(asked()).toEqual([
        '/rest/v1/entitlements',
        '/rest/v1/entitlements',
      ]);
    });

    it('is no Plus in a release when the server refuses the check', async () => {
      fetchImpl
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockResolvedValueOnce(jsonResponse({ message: 'signed_out' }, 401));
      expect((await build({ sells: 'live' }).checkNow()).state).toBe('none');
    });

    /** Offline is not "not entitled", for this check as for the row's. */
    it('keeps the last answer when the check cannot be heard, and asks again at the next event', async () => {
      stored = record();
      fetchImpl
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(jsonResponse(testRow()))
        .mockResolvedValueOnce(storeAnswer(false));
      const entitlement = build({ sells: 'live' });

      expect((await entitlement.checkNow()).state).toBe('active');
      expect(stored?.uncounted).toBeUndefined();
      await entitlement.checkIfDue('window shown');
      expect(fetchImpl).toHaveBeenCalledTimes(4);
      expect(entitlement.status().state).toBe('none');
    });
  });

  /** The project's hardest rule, enforced by a test rather than a reviewer. */
  it('does not start again when the clock is set back offline, and takes the server’s word over it', async () => {
    const DAY = 24 * 60 * 60 * 1000;
    const paidFor = 10 * DAY;
    fetchImpl.mockResolvedValue(
      jsonResponse(
        row({
          current_period_end: new Date(NOW + paidFor).toISOString(),
          cancel_at_period_end: true,
        }),
      ),
    );
    await build().checkNow();
    fetchImpl.mockRejectedValue(new Error('offline'));

    clock = NOW + 11 * DAY;
    await build().checkIfDue('window shown');
    expect(build().status().state).toBe('none');
    // Kept with the record, so a restart does not forget it either.
    clock = NOW + DAY;
    expect(build().status().state).toBe('none');

    fetchImpl.mockResolvedValue(
      jsonResponse(
        row({ current_period_end: new Date(NOW + paidFor).toISOString() }),
      ),
    );
    expect((await build().checkNow()).state).toBe('active');
  });

  it('never sets a timer', async () => {
    fetchImpl.mockResolvedValue(jsonResponse(row()));
    const entitlement = build();
    await entitlement.checkIfDue('launch');
    await entitlement.checkNow();
    entitlement.forget();

    expect(timeoutSpy).not.toHaveBeenCalled();
    expect(intervalSpy).not.toHaveBeenCalled();
  });
});
