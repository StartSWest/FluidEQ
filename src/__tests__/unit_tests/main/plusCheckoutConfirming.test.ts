/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

import { PLUS_TERMS_VERSION } from '../../../common/plusTerms';
import type { ISubscriptionState } from '../../../common/subscription';
import { createSubscriptionService } from '../../../main/account/subscriptionService';
import {
  ACCOUNT_ID,
  CONFIG,
  DAY,
  fakeBackend,
  library,
  liveRow,
  memoryLogger,
  NOW,
  startPlus,
  type IDisk,
  type IPlusApp,
} from '../../utils/plusSubscriptionKit';

// Ivan, 2026-11-30, after a real purchase whose webhook failed: the account
// panel said Stripe was confirming the payment while the scene page and the
// gallery still offered Get Plus - "when waiting we need to display that in
// all get plus so user dont attempt to purchase twice". Main holds the wait
// (`checkoutConfirming.ts`) and refuses a second checkout until the server
// says the account has Plus; these hold it over the real account view and a
// fake of the server as built.

const CHECKOUT = 'POST /functions/v1/create-subscription-checkout';

type TService = ReturnType<typeof createSubscriptionService>;

const setup = async ({
  first,
  trial,
}: {
  trial?: Parameters<typeof createSubscriptionService>[0]['trial'];
  /** Listens to the account before the service does. */
  first?: (app: IPlusApp, read: () => ISubscriptionState) => void;
} = {}) => {
  const backend = fakeBackend();
  // A server that sells Plus (premium 0122 on).
  backend.state.aware = true;
  const disk: IDisk = {};
  const app = startPlus({ backend, disk, clock: { now: NOW } });
  await app.signIn();
  let account: string | undefined = ACCOUNT_ID;
  const { lines, logger } = memoryLogger();
  const openExternal = jest.fn<boolean, [string]>(() => true);
  let made: TService | undefined;
  first?.(app, () => {
    if (!made) {
      throw new Error('read before the service was made');
    }
    return made.state();
  });
  const service: TService = createSubscriptionService({
    configured: () => true,
    accountId: () => account,
    subscription: app.account,
    ownership: app.ownership,
    records: app.records,
    auth: async () =>
      account
        ? {
            config: CONFIG,
            accessToken: `access-${account}`,
            fetchImpl: backend.fetchImpl,
          }
        : undefined,
    openExternal,
    logger,
    trial,
  });
  made = service;
  const changed = jest.fn();
  service.onChange(changed);
  return {
    backend,
    app,
    service,
    openExternal,
    changed,
    lines,
    signOut: () => {
      account = undefined;
      app.signOut();
    },
    signIn: async () => {
      account = ACCOUNT_ID;
      await app.signIn();
    },
    /** The webhook lands: the server has the row and the store says so. */
    confirmed: async () => {
      backend.state.row = liveRow(NOW + 30 * DAY);
      backend.state.library = library(NOW + 30 * DAY);
      await app.entitlement.checkNow();
      await app.ownership.refreshNow();
      await app.idle();
    },
  };
};

const getPlus = (service: TService) =>
  service.subscribe('monthly', 'en', PLUS_TERMS_VERSION);

/** Back from a checkout opened here, in this run or before a restart. */
const backPaid = ({
  app,
  service,
}: Pick<Awaited<ReturnType<typeof setup>>, 'app' | 'service'>) => {
  app.records.setCheckoutAt(ACCOUNT_ID, Date.now());
  service.returned('subscribed');
};

describe('a checkout paid and not yet confirmed', () => {
  it('refuses a second checkout while one is pending, without asking the server', async () => {
    const { service, backend, openExternal, changed } = await setup();
    // The control: before the paid return, a checkout opens.
    await expect(getPlus(service)).resolves.toBe('opened');
    expect(backend.count(CHECKOUT)).toBe(1);
    openExternal.mockClear();
    changed.mockClear();

    service.returned('subscribed');
    expect(service.state().confirming).toBe(true);
    expect(changed).toHaveBeenCalled();

    await expect(getPlus(service)).resolves.toBe('confirming');
    // The wait is what the window is told, before anything it showed: a
    // sheet left open on older terms still hears the payment is pending.
    await expect(
      service.subscribe('yearly', 'en', PLUS_TERMS_VERSION - 1),
    ).resolves.toBe('confirming');
    expect(backend.count(CHECKOUT)).toBe(1);
    expect(openExternal).not.toHaveBeenCalled();
  });

  it('never says a payment is pending for an account that has Plus, whoever asks first', async () => {
    const seen: unknown[] = [];
    const made = await setup({
      // Heard before the service's own listener, as any part of main that
      // listens to the account first would.
      first: (app, read) =>
        app.account.onChange(() => {
          if (app.account.subscribed()) {
            seen.push(read().confirming);
          }
        }),
    });
    backPaid(made);
    await made.confirmed();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen).toEqual(seen.map(() => undefined));
  });

  it('holds in the free week too, until the Plus is the one paid for', async () => {
    let week: { endsAt: string } | undefined = {
      endsAt: new Date(NOW + 2 * DAY).toISOString(),
    };
    let tell: () => void = () => undefined;
    const { service, backend, app } = await setup({
      trial: {
        trialPlaying: () => (app.account.subscribed() ? week : undefined),
        onChange: (listener) => {
          tell = listener;
          return () => undefined;
        },
      },
    });
    backend.state.row = liveRow(NOW + 2 * DAY);
    await app.entitlement.checkNow();
    await app.idle();
    // Control: in the week, and a checkout opens.
    expect(service.state()).toMatchObject({ subscribed: true, trial: week });
    await expect(getPlus(service)).resolves.toBe('opened');

    service.returned('subscribed');
    expect(service.state().confirming).toBe(true);
    await expect(getPlus(service)).resolves.toBe('confirming');
    expect(backend.count(CHECKOUT)).toBe(1);

    week = undefined;
    tell();
    expect(service.state().subscribed).toBe(true);
    expect(service.state().confirming).toBeUndefined();
  });

  it('listens for the server’s word even when no checkout opened in this run', async () => {
    const { service, app } = await setup();
    expect(app.pushes[0].watching).toBe(false);
    backPaid({ service, app });
    expect(app.pushes[0].watching).toBe(true);
  });

  it('starts no wait on a link that follows no checkout from here, and asks the server all the same', async () => {
    const { service, app } = await setup();
    // Any web page can open the address Stripe's page returns by.
    service.returned('subscribed');
    expect(service.state().confirming).toBeUndefined();
    expect(app.pushes[0].watching).toBe(true);
    await expect(getPlus(service)).resolves.toBe('opened');
    // The control: now that one was opened, the same link does.
    service.returned('subscribed');
    expect(service.state().confirming).toBe(true);
  });

  it('forgets a checkout Stripe no longer keeps open, and one cancelled or confirmed', async () => {
    const old = await setup();
    old.app.records.setCheckoutAt(ACCOUNT_ID, Date.now() - DAY);
    old.service.returned('subscribed');
    expect(old.service.state().confirming).toBeUndefined();

    const cancelled = await setup();
    await expect(getPlus(cancelled.service)).resolves.toBe('opened');
    expect(cancelled.app.records.checkoutAt(ACCOUNT_ID)).toBeDefined();
    cancelled.service.returned('cancelled');
    expect(cancelled.app.records.checkoutAt(ACCOUNT_ID)).toBeUndefined();

    const confirmed = await setup();
    await expect(getPlus(confirmed.service)).resolves.toBe('opened');
    await confirmed.confirmed();
    expect(confirmed.app.records.checkoutAt(ACCOUNT_ID)).toBeUndefined();
  });

  it('ends the moment the server says the account has Plus, and stays ended when Plus later ends', async () => {
    const { service, app, backend, changed, lines, confirmed } = await setup();
    backPaid({ service, app });
    expect(service.state().confirming).toBe(true);
    changed.mockClear();
    await confirmed();
    expect(service.state()).toMatchObject({ subscribed: true });
    expect(service.state().confirming).toBeUndefined();
    expect(changed).toHaveBeenCalled();
    expect(lines.join('\n')).toContain('The paid Plus checkout is confirmed');

    // Months later Plus ends: the wait for that payment does not come back.
    backend.state.row = undefined;
    backend.state.library = undefined;
    await app.entitlement.checkNow();
    await app.idle();
    expect(service.state().subscribed).toBe(false);
    expect(service.state().confirming).toBeUndefined();
    await expect(getPlus(service)).resolves.toBe('opened');
  });

  it('ends on a cancelled checkout, as the window always took it, and a checkout opens again', async () => {
    const { service, app, changed } = await setup();
    backPaid({ service, app });
    changed.mockClear();
    service.returned('cancelled');
    expect(service.state().confirming).toBeUndefined();
    expect(changed).toHaveBeenCalled();
    await expect(getPlus(service)).resolves.toBe('opened');
  });

  it('ends with the account: signed out and in again, it can buy', async () => {
    const { service, app, signOut, signIn } = await setup();
    backPaid({ service, app });
    expect(service.state().confirming).toBe(true);
    signOut();
    expect(service.state().confirming).toBeUndefined();
    await signIn();
    expect(service.state().confirming).toBeUndefined();
    await expect(getPlus(service)).resolves.toBe('opened');
  });

  it('is not started signed out, nor for an account that has Plus already', async () => {
    const signedOut = await setup();
    signedOut.signOut();
    backPaid(signedOut);
    await signedOut.signIn();
    expect(signedOut.service.state().confirming).toBeUndefined();

    const member = await setup();
    await member.confirmed();
    member.app.records.setCheckoutAt(ACCOUNT_ID, Date.now());
    member.changed.mockClear();
    member.service.returned('subscribed');
    expect(member.service.state().confirming).toBeUndefined();
    expect(member.changed).not.toHaveBeenCalled();
  });

  it('stops a checkout whose reads were on their way when the paid return landed', async () => {
    const { service, app, backend, openExternal } = await setup();
    const asked = getPlus(service);
    backPaid({ service, app });
    await expect(asked).resolves.toBe('confirming');
    expect(backend.count(CHECKOUT)).toBe(0);
    expect(openExternal).not.toHaveBeenCalled();
  });
});
