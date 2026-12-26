/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { STORE_COUNT_TERMS, type IStoreStep } from '../../../common/storeSteps';
import { createStoreStepCount } from '../../../main/plus/storeStepCount';

// The Store's anonymous daily counts (premium 0194): held on the computer,
// sent together at most once a day, only for a signed-in account shown the
// terms that say so. Each refusal stands beside the same press counted, so a
// counter that never sent could not pass.

const ACCOUNT = '4f1c2b9e-8d3a-4e7b-9c11-2a6f0d5e7b30';
const AUTHOR = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f';
const config = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  apiUrl: 'https://example.supabase.co/functions/v1',
};
const OPENED: IStoreStep = { item: 'look:walnut', step: 'opened' };
const BUY: IStoreStep = { item: 'look:walnut', step: 'buy' };

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-steps-'));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

const setup = () => {
  const world = {
    account: ACCOUNT as string | undefined,
    told: STORE_COUNT_TERMS,
    maker: false,
    status: 204,
    offline: false,
    now: new Date(2026, 11, 21, 9, 30),
    /** Runs while the request is on its way. */
    meanwhile: () => {},
  };
  const fetchImpl = jest.fn(async () => {
    world.meanwhile();
    if (world.offline) {
      throw new Error('offline');
    }
    return new Response(null, { status: world.status });
  });
  const count = createStoreStepCount({
    config,
    userDataDir: dir,
    accountId: () => world.account,
    accessToken: async () => 'token-1',
    toldOf: (version) => world.told >= version,
    isMaker: () => world.maker,
    logger: { warn: jest.fn() },
    fetchImpl: fetchImpl as unknown as typeof fetch,
    now: () => world.now,
  });
  const sent = () =>
    fetchImpl.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return { url, body: JSON.parse(String(init.body)) as unknown };
    });
  const nextDay = () => {
    world.now = new Date(world.now.getTime() + 24 * 60 * 60 * 1000);
  };
  return { world, count, fetchImpl, sent, nextDay };
};

describe('the Store counts', () => {
  it('holds every press and sends them together, in the words the server takes', async () => {
    const { count, fetchImpl, sent } = setup();
    count.note(OPENED);
    count.note(OPENED);
    count.note(BUY);
    count.note({ item: `scene:${AUTHOR}:glow`, step: 'tried' });
    count.note({ item: 'scene:dune', step: 'plus' });
    // A press never makes a request.
    expect(fetchImpl).not.toHaveBeenCalled();
    await count.sendIfDue('window focused');
    expect(sent()).toEqual([
      {
        url: 'https://example.supabase.co/rest/v1/rpc/count_store_steps',
        body: {
          p_app: 'fluideq',
          p_steps: [
            { kind: 'look', item: 'walnut', step: 'opened', n: 2 },
            { kind: 'look', item: 'walnut', step: 'buy', n: 1 },
            { kind: 'scene', item: `${AUTHOR}:glow`, step: 'tried', n: 1 },
            { kind: 'scene', item: 'dune', step: 'plus', n: 1 },
          ],
        },
      },
    ]);
  });

  it('sends once a day, and the rest of the day goes the next', async () => {
    const { count, sent, nextDay } = setup();
    count.note(OPENED);
    await Promise.all([count.sendIfDue('wake'), count.sendIfDue('unlock')]);
    count.note(BUY);
    await count.sendIfDue('window focused');
    expect(sent()).toHaveLength(1);
    nextDay();
    await count.sendIfDue('window focused');
    expect(sent()).toHaveLength(2);
    expect(sent()[1].body).toMatchObject({
      p_steps: [{ item: 'walnut', step: 'buy', n: 1 }],
    });
  });

  it('asks nothing while there is nothing to send', async () => {
    const { count, fetchImpl } = setup();
    await count.sendIfDue('launch');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    ['signed out', { account: undefined }],
    ['not yet shown the terms that say so', { told: STORE_COUNT_TERMS - 1 }],
    ["FluidEQ's maker", { maker: true }],
  ])('counts nothing for an account %s', async (_who, over) => {
    const { world, count, fetchImpl } = setup();
    const before = { ...world };
    Object.assign(world, over);
    count.note(OPENED);
    await count.sendIfDue('launch');
    // Nor afterwards: a press made then was never kept.
    Object.assign(world, before);
    await count.sendIfDue('launch');
    expect(fetchImpl).not.toHaveBeenCalled();
    // The control: the same press counts once the account may be counted.
    count.note(OPENED);
    await count.sendIfDue('launch');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('sends nothing held for the next account until it is told too', async () => {
    const { world, count, fetchImpl } = setup();
    count.note(OPENED);
    world.told = STORE_COUNT_TERMS - 1;
    await count.sendIfDue('launch');
    expect(fetchImpl).not.toHaveBeenCalled();
    world.told = STORE_COUNT_TERMS;
    await count.sendIfDue('launch');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('keeps what was pressed while the last ones were on their way', async () => {
    const { world, count, sent, nextDay } = setup();
    count.note(OPENED);
    world.meanwhile = () => count.note(OPENED);
    await count.sendIfDue('launch');
    world.meanwhile = () => {};
    nextDay();
    await count.sendIfDue('launch');
    expect(sent()[1].body).toMatchObject({
      p_steps: [{ item: 'walnut', step: 'opened', n: 1 }],
    });
  });

  it('keeps them offline, and tries again the same day', async () => {
    const { world, count, fetchImpl } = setup();
    count.note(OPENED);
    world.offline = true;
    await count.sendIfDue('launch');
    world.offline = false;
    await count.sendIfDue('window focused');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it.each([
    // A server before 0194 has nothing to count into: let go of, not hoarded.
    [404, 0],
    [400, 0],
    // Failing, too busy, or a lapsed sign-in: the same counts go tomorrow.
    [503, 1],
    [401, 1],
    [429, 1],
  ])(
    'answered %i, asks no more that day and has %i to send the next',
    async (status, again) => {
      const { world, count, fetchImpl, nextDay } = setup();
      count.note(OPENED);
      world.status = status;
      await count.sendIfDue('launch');
      await count.sendIfDue('window focused');
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      nextDay();
      await count.sendIfDue('launch');
      expect(fetchImpl).toHaveBeenCalledTimes(1 + again);
    },
  );

  it('stays inside what one call takes: 200 kinds of step, 50 of each', async () => {
    const { count, sent } = setup();
    for (let press = 0; press < 60; press += 1) {
      count.note(OPENED);
    }
    for (let look = 0; look < 220; look += 1) {
      count.note({ item: `look:look-${look}`, step: 'opened' });
    }
    await count.sendIfDue('launch');
    const { p_steps: steps } = sent()[0].body as {
      p_steps: { item: string; n: number }[];
    };
    expect(steps).toHaveLength(200);
    expect(steps[0]).toMatchObject({ item: 'walnut', n: 50 });
  });

  it('keeps looks, scenes and numbers on the computer, and nothing about who', () => {
    const { count } = setup();
    count.note(OPENED);
    const kept = fs.readFileSync(path.join(dir, 'store-steps.json'), 'utf8');
    expect(JSON.parse(kept)).toEqual({ held: { 'opened look:walnut': 1 } });
    expect(kept).not.toContain(ACCOUNT);
  });

  it('never throws when the count cannot be kept', () => {
    const { count } = setup();
    fs.rmSync(dir, { recursive: true, force: true });
    fs.writeFileSync(dir, '');
    expect(() => count.note(OPENED)).not.toThrow();
  });
});
