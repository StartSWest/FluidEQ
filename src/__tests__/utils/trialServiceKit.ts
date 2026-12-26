/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  createTrialRecords,
  type ITrialRecordFile,
} from '../../main/account/trialRecord';
import {
  createTrialService,
  type ITrialService,
} from '../../main/account/trialService';
import type { IEncryptedJsonStore } from '../../main/encryptedJsonStore';
import { ACCOUNT_ID, CONFIG, NOW, memoryLogger } from './plusSubscriptionKit';

/**
 * The free week's service as main builds it, over a server the test plays
 * and a file held in memory: hand the same `store` to two of them and the
 * second is the app started again.
 */

export const memoryStore = (): IEncryptedJsonStore<ITrialRecordFile> => {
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

export const trialServiceOver = (
  fetchImpl: typeof fetch,
  {
    version = () => '2.7.0',
    accountId = () => ACCOUNT_ID,
    now = () => NOW,
    store = memoryStore(),
  }: {
    version?: () => string;
    accountId?: () => string | undefined;
    now?: () => number;
    store?: IEncryptedJsonStore<ITrialRecordFile>;
  } = {},
) => {
  const { logger } = memoryLogger();
  let identity: () => void = () => undefined;
  const records = createTrialRecords({ store, logger });
  const trial: ITrialService = createTrialService({
    configured: () => true,
    accountId,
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
    now,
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
export const readOffer = (trial: ITrialService) =>
  new Promise<void>((resolve) => {
    const off = trial.onChange(() => {
      off();
      resolve();
    });
    trial.state();
  });
