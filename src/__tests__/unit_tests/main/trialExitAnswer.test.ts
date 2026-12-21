/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PLUS_TERMS_VERSION } from '../../../common/plusTerms';
import {
  createTrialService,
  type ITrialService,
} from '../../../main/account/trialService';
import {
  createTrialRecords,
  type ITrialRecordFile,
} from '../../../main/account/trialRecord';
import type { IEncryptedJsonStore } from '../../../main/encryptedJsonStore';
import {
  ACCOUNT_ID,
  CONFIG,
  NOW,
  memoryLogger,
} from '../../utils/plusSubscriptionKit';

// "What kept you from Plus?" (Ivan, 2026-12-16: "this is not working fix it
// and say thanks and hide this line"): a tap is answered here at once, so the
// window thanks and never asks again, whatever the server says; the answer
// goes with this app and version, and an answer that did not arrive goes
// again on the next read of the trial. Over a fake of the server's two calls.

const ENDS_AT = new Date(NOW - 60_000).toISOString();
const OFFER = {
  enabled: true,
  days: 7,
  state: 'ended',
  startedAt: new Date(NOW - 8 * 86_400_000).toISOString(),
  endsAt: ENDS_AT,
  termsVersion: 16,
};

interface ISent {
  name: string;
  body: Record<string, unknown>;
}

/** The server's answers to report_trial_exit, in order; then 204 each. */
const world = (answers: number[] = []) => {
  const sent: ISent[] = [];
  const queue = [...answers];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const name = String(input).split('/rpc/')[1];
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<
      string,
      unknown
    >;
    sent.push({ name, body });
    if (name === 'library_trial_offer') {
      return new Response(JSON.stringify(OFFER), { status: 200 });
    }
    const status = queue.shift() ?? 204;
    if (status === 0) {
      throw new TypeError('fetch failed');
    }
    return new Response(status === 204 ? null : '{}', { status });
  }) as typeof fetch;
  return { sent, fetchImpl };
};

const memoryStore = (): IEncryptedJsonStore<ITrialRecordFile> => {
  let file: ITrialRecordFile | undefined;
  return {
    available: () => true,
    clear: () => {
      file = undefined;
    },
    read: () => file,
    write: (value) => {
      file = value;
    },
  };
};

const service = (fetchImpl: typeof fetch, version = () => '2.7.0') => {
  const { logger } = memoryLogger();
  let identity: () => void = () => undefined;
  const records = createTrialRecords({ store: memoryStore(), logger });
  const trial: ITrialService = createTrialService({
    configured: () => true,
    accountId: () => ACCOUNT_ID,
    onIdentityChange: (listener) => {
      identity = listener;
      return () => undefined;
    },
    subscription: {
      subscribed: () => false,
      status: () => undefined,
      expectChange: () => undefined,
      onChange: () => () => undefined,
    },
    ownership: { refreshNow: async () => ({ ok: false, reason: 'offline' }) },
    auth: async () => ({ config: CONFIG, accessToken: 'access', fetchImpl }),
    records,
    version,
    now: () => NOW,
    logger,
  });
  /**
   * A sign-in again: the window is told at once, then again once the trial
   * has been read, and a held answer is sent inside that read.
   */
  const signIn = () =>
    new Promise<void>((resolve) => {
      let told = 0;
      const off = trial.onChange(() => {
        told += 1;
        if (told === 2) {
          off();
          resolve();
        }
      });
      identity();
    });
  return { trial, records, signIn };
};

/** The offer read once: the window's first look at the trial. */
const readOffer = (trial: ITrialService) =>
  new Promise<void>((resolve) => {
    const off = trial.onChange(() => {
      off();
      resolve();
    });
    trial.state();
  });

const reports = (sent: ISent[]) =>
  sent
    .filter(({ name }) => name === 'report_trial_exit')
    .map(({ body }) => body);

describe('where the week was started from', () => {
  // Premium 0194: beside the agreement to the terms that say it is kept.
  it('goes with the start, and nothing does when no place names itself', async () => {
    const from = { place: 'scene-card', item: 'scene:dune' } as const;
    const bodies: Record<string, unknown>[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith('/start-plus-trial')) {
        bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response('{}', { status: 500 });
      }
      return new Response(
        JSON.stringify({
          enabled: true,
          days: 7,
          state: 'eligible',
          termsVersion: 16,
        }),
        { status: 200 },
      );
    }) as typeof fetch;
    const { trial } = service(fetchImpl);
    await trial.start('en', PLUS_TERMS_VERSION, from);
    await trial.start('en', PLUS_TERMS_VERSION);
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toMatchObject({ termsVersion: PLUS_TERMS_VERSION, from });
    expect(bodies[1]).not.toHaveProperty('from');
  });
});

describe('the answer to "what kept you from Plus?"', () => {
  it('is answered here at once and goes with this app and version', async () => {
    const { sent, fetchImpl } = world();
    const { trial, records } = service(fetchImpl);
    await readOffer(trial);
    expect(trial.state().ended).toEqual({ endsAt: ENDS_AT, answered: false });

    expect(await trial.reportExit('price')).toBe(true);
    expect(trial.state().ended).toEqual({ endsAt: ENDS_AT, answered: true });
    expect(reports(sent)).toEqual([
      { p_reason: 'price', p_note: null, p_app: 'fluideq', p_version: '2.7.0' },
    ]);
    expect(records.memory(ACCOUNT_ID).exitPending).toBeUndefined();
  });

  it('is never asked twice: a second tap sends nothing', async () => {
    const { sent, fetchImpl } = world();
    const { trial } = service(fetchImpl);
    await readOffer(trial);
    await trial.reportExit('price');
    expect(await trial.reportExit('other')).toBe(true);
    expect(reports(sent)).toHaveLength(1);
  });

  it('a refusal for good is not sent again; the window stays thanked', async () => {
    const { sent, fetchImpl } = world([400]);
    const { trial, records, signIn } = service(fetchImpl);
    await readOffer(trial);
    await trial.reportExit('price');
    expect(records.memory(ACCOUNT_ID).exitPending).toBeUndefined();
    await signIn();
    expect(reports(sent)).toHaveLength(1);
    expect(trial.state().ended?.answered).toBe(true);
  });

  it('an answer that did not arrive goes again on the next read of the trial', async () => {
    const { sent, fetchImpl } = world([0, 503]);
    const { trial, records, signIn } = service(fetchImpl);
    await readOffer(trial);
    await trial.reportExit('no-time');
    expect(records.memory(ACCOUNT_ID).exitPending).toBe('no-time');
    expect(trial.state().ended?.answered).toBe(true);

    // The next read (a sign-in, a change of Plus) sends it again: 503, held.
    await signIn();
    expect(reports(sent)).toHaveLength(2);
    expect(records.memory(ACCOUNT_ID).exitPending).toBe('no-time');
    // And again, now kept.
    await signIn();
    expect(reports(sent)).toHaveLength(3);
    expect(records.memory(ACCOUNT_ID).exitPending).toBeUndefined();
  });

  it('a lapsed sign-in (401) keeps the answer for the next read', async () => {
    const { sent, fetchImpl } = world([401]);
    const { trial, records, signIn } = service(fetchImpl);
    await readOffer(trial);
    await trial.reportExit('payment');
    expect(records.memory(ACCOUNT_ID).exitPending).toBe('payment');
    await signIn();
    expect(reports(sent)).toHaveLength(2);
    expect(records.memory(ACCOUNT_ID).exitPending).toBeUndefined();
  });

  it('a server before 0167 (no app or version) is asked again without them', async () => {
    const { sent, fetchImpl } = world([404, 204]);
    const { trial, records } = service(fetchImpl);
    await readOffer(trial);
    await trial.reportExit('price');
    expect(reports(sent)).toEqual([
      { p_reason: 'price', p_note: null, p_app: 'fluideq', p_version: '2.7.0' },
      { p_reason: 'price', p_note: null },
    ]);
    expect(records.memory(ACCOUNT_ID).exitPending).toBeUndefined();
  });

  it('a version the server would refuse is not sent; the answer still is', async () => {
    const { sent, fetchImpl } = world();
    const { trial } = service(fetchImpl, () => '2.7.0 (dev build)');
    await readOffer(trial);
    await trial.reportExit('other');
    expect(reports(sent)[0]).toEqual({
      p_reason: 'other',
      p_note: null,
      p_app: 'fluideq',
      p_version: null,
    });
  });

  it('nothing is answered for a word that is not a reason, or with no trial ended', async () => {
    const { sent, fetchImpl } = world();
    const { trial } = service(fetchImpl);
    expect(await trial.reportExit('price')).toBe(false);
    await readOffer(trial);
    expect(await trial.reportExit('bored')).toBe(false);
    expect(reports(sent)).toHaveLength(0);
    expect(trial.state().ended?.answered).toBe(false);
  });
});
