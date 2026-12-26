/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PLUS_TRIAL_CHANNELS } from '../../../common/plusTrial';
import registerPlusTrialIpc from '../../../main/ipc/plusTrial';
import {
  ACCOUNT_ID,
  DAY,
  NOW,
  OTHER_ID,
  json,
} from '../../utils/plusSubscriptionKit';
import {
  memoryStore,
  readOffer,
  trialServiceOver,
} from '../../utils/trialServiceKit';

/**
 * After the free week, in main (Ivan, 2026-12-25): what this computer
 * remembers of the reminders holds when the app is started again, and the
 * yes or no to the emails is the server's alone, asked for each account.
 */

const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(name, handler),
    removeHandler: (name: string) => handlers.delete(name),
  },
}));

const ENDS_AT = new Date(NOW - 30 * DAY).toISOString();
const OFFER = {
  enabled: true,
  days: 7,
  state: 'ended',
  startedAt: new Date(NOW - 37 * DAY).toISOString(),
  endsAt: ENDS_AT,
  termsVersion: 16,
};

/** The server: the week that ended, and the emails as it keeps them. */
const server = ({ mailStatus = 200 }: { mailStatus?: number } = {}) => {
  const mail = { enabled: true, on: false };
  const writes: Record<string, unknown>[] = [];
  const answers = { write: 200 };
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    switch (String(input).split('/rpc/')[1]) {
      case 'library_trial_offer':
        return json(OFFER);
      case 'plus_news_mail':
        return json(mail, mailStatus);
      case 'set_plus_news_mail': {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        writes.push(body);
        if (answers.write === 200) {
          mail.on = body.p_on === true;
        }
        return json(mail, answers.write);
      }
      default:
        throw new Error(`Not asked for: ${String(input)}`);
    }
  }) as typeof fetch;
  return { fetchImpl, writes, answers, mail };
};

describe('the reminders this computer remembers', () => {
  it('start from the end of the week, and one shown is a fortnight of silence', async () => {
    const { fetchImpl } = server();
    let time = NOW;
    const { trial } = trialServiceOver(fetchImpl, { now: () => time });
    await readOffer(trial);
    expect(trial.state().news).toEqual({ since: ENDS_AT });

    trial.dismiss('news');
    expect(trial.state().news).toBeUndefined();
    time = NOW + 14 * DAY - 1;
    expect(trial.state().news).toBeUndefined();
    time = NOW + 14 * DAY;
    expect(trial.state().news).toEqual({ since: new Date(NOW).toISOString() });
  });

  it('are held when the app starts again', async () => {
    const { fetchImpl } = server();
    const store = memoryStore();
    const first = trialServiceOver(fetchImpl, { store });
    await readOffer(first.trial);
    first.trial.dismiss('news');
    const again = trialServiceOver(fetchImpl, { store });
    await readOffer(again.trial);
    expect(again.trial.state().news).toBeUndefined();
  });

  it('are none for good once somebody asked for no more', async () => {
    const { fetchImpl } = server();
    const store = memoryStore();
    const first = trialServiceOver(fetchImpl, { store });
    await readOffer(first.trial);
    first.trial.dismiss('news-off');
    const muchLater = trialServiceOver(fetchImpl, {
      store,
      now: () => NOW + 400 * DAY,
    });
    await readOffer(muchLater.trial);
    expect(muchLater.trial.state()).toMatchObject({ spent: 'ended' });
    expect(muchLater.trial.state().news).toBeUndefined();
  });

  it('are none on a server from before them, or one that failed to say', async () => {
    const states = await Promise.all(
      [404, 500].map(async (mailStatus) => {
        const { trial } = trialServiceOver(server({ mailStatus }).fetchImpl);
        await readOffer(trial);
        return trial.state();
      }),
    );
    states.forEach((state) => {
      // The rest of the week is read all the same.
      expect(state.spent).toBe('ended');
      expect(state.mail).toBeUndefined();
      expect(state.news).toBeUndefined();
    });
  });
});

describe('the yes or no to the emails', () => {
  it('goes with the language and the place, and the window is told what was kept', async () => {
    const { fetchImpl, writes } = server();
    const { trial } = trialServiceOver(fetchImpl);
    await readOffer(trial);
    const told = jest.fn();
    trial.onChange(told);
    expect(await trial.setNewsMail(true, 'es', 'reminder')).toBe(true);
    expect(writes).toEqual([
      { p_on: true, p_locale: 'es', p_app: 'fluideq', p_place: 'reminder' },
    ]);
    expect(trial.state().mail).toEqual({ enabled: true, on: true });
    expect(told).toHaveBeenCalledTimes(1);

    expect(await trial.setNewsMail(false, 'es', 'account')).toBe(true);
    expect(trial.state().mail).toEqual({ enabled: true, on: false });
  });

  it('refused, or answered with the other word, is not kept', async () => {
    const { fetchImpl, answers, mail } = server();
    const { trial } = trialServiceOver(fetchImpl);
    await readOffer(trial);
    answers.write = 500;
    expect(await trial.setNewsMail(true, 'en', 'account')).toBe(false);
    expect(trial.state().mail).toEqual({ enabled: true, on: false });
    // A server that has never heard of them: a yes is not a yes.
    answers.write = 404;
    expect(await trial.setNewsMail(true, 'en', 'account')).toBe(false);
    expect(mail.on).toBe(false);
  });

  it('is not sent in a language or from a place the server does not know', async () => {
    const { fetchImpl, writes } = server();
    const { trial } = trialServiceOver(fetchImpl);
    await readOffer(trial);
    expect(await trial.setNewsMail(true, 'xx', 'account')).toBe(false);
    expect(await trial.setNewsMail(true, 'en', 'somewhere')).toBe(false);
    expect(await trial.setNewsMail('yes', 'en', 'account')).toBe(false);
    expect(writes).toEqual([]);
  });

  it('is one account’s, never the next one’s', async () => {
    const { fetchImpl } = server();
    let account: string | undefined = ACCOUNT_ID;
    const { trial, signIn } = trialServiceOver(fetchImpl, {
      accountId: () => account,
    });
    await readOffer(trial);
    await trial.setNewsMail(true, 'en', 'account');
    expect(trial.state().mail?.on).toBe(true);
    account = OTHER_ID;
    expect(trial.state().mail).toBeUndefined();
    await signIn();
    expect(trial.state().mail).toBeDefined();
    account = undefined;
    expect(trial.state().mail).toBeUndefined();
    expect(await trial.setNewsMail(true, 'en', 'account')).toBe(false);
  });
});

it('only the main window may answer, and only a real yes is one', async () => {
  const { fetchImpl, writes } = server();
  const { trial } = trialServiceOver(fetchImpl);
  await readOffer(trial);
  const mainFrame = {};
  const webContents = { mainFrame, send: jest.fn() };
  const { dispose } = registerPlusTrialIpc({
    getMainWindow: () =>
      ({ isDestroyed: () => false, webContents }) as unknown as ReturnType<
        Parameters<typeof registerPlusTrialIpc>[0]['getMainWindow']
      >,
    trial,
  });
  const press = handlers.get(PLUS_TRIAL_CHANNELS.newsMail);
  const own = { sender: webContents, senderFrame: mainFrame };
  expect(() =>
    press?.({ sender: {}, senderFrame: mainFrame }, true, 'en', 'account'),
  ).toThrow('Only the main window');
  expect(writes).toEqual([]);
  await press?.(own, true, 'en', 'account');
  await press?.(own, 'true', 'en', 'account');
  expect(writes.map(({ p_on: on }) => on)).toEqual([true, false]);
  dispose();
  expect(handlers.has(PLUS_TRIAL_CHANNELS.newsMail)).toBe(false);
});
