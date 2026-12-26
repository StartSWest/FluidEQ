/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { isAccountId } from '../../common/memberScenes';
import {
  emptyTrialMemory,
  isTrialExitReason,
  type ITrialMemory,
} from '../../common/plusTrial';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';

/**
 * What this computer remembers of each account's week of Plus
 * (`plus-trial.json`, kept like Plus's own record): which reminder, which
 * ending and which "why not Plus" were put away or answered.
 *
 * Nothing in it decides who may have a trial: the server does. A file that
 * does not read starts again, which can only show a reminder or an ending
 * once more, never a trial. Where this computer cannot keep a file safely,
 * it is kept for the run alone.
 */

export const TRIAL_FILE = 'plus-trial.json';

export interface ITrialRecordFile {
  version: 1;
  accounts: Record<string, unknown>;
}

export interface ITrialRecords {
  memory(accountId: string): ITrialMemory;
  update(
    accountId: string,
    change: (memory: ITrialMemory) => ITrialMemory,
  ): void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isTrialRecordFile = (value: unknown): value is ITrialRecordFile =>
  isRecord(value) && value.version === 1 && isRecord(value.accounts);

const instant = (value: unknown): string | undefined =>
  typeof value === 'string' && Number.isFinite(Date.parse(value))
    ? value
    : undefined;

/** One account's memory as read, every field checked. */
export const readTrialMemory = (value: unknown): ITrialMemory => {
  if (!isRecord(value)) {
    return emptyTrialMemory();
  }
  const reminderDismissed = instant(value.reminderDismissed);
  const endedDismissed = instant(value.endedDismissed);
  const exitAnswered = instant(value.exitAnswered);
  const exitPending = isTrialExitReason(value.exitPending)
    ? value.exitPending
    : undefined;
  const newsToldAt = instant(value.newsToldAt);
  return {
    ...(newsToldAt ? { newsToldAt } : {}),
    ...(value.newsOff === true ? { newsOff: true as const } : {}),
    ...(reminderDismissed ? { reminderDismissed } : {}),
    ...(endedDismissed ? { endedDismissed } : {}),
    ...(exitAnswered ? { exitAnswered } : {}),
    ...(exitAnswered && exitPending ? { exitPending } : {}),
  };
};

export const createTrialRecords = ({
  store,
  logger,
}: {
  store: IEncryptedJsonStore<ITrialRecordFile>;
  logger?: { warn(message: string): void };
}): ITrialRecords => {
  let accounts = new Map<string, ITrialMemory>();
  let loaded = false;

  const load = () => {
    if (loaded) {
      return;
    }
    loaded = true;
    if (!store.available()) {
      return;
    }
    const file = store.read();
    if (!file) {
      return;
    }
    accounts = new Map(
      Object.entries(file.accounts)
        .filter(([id]) => isAccountId(id))
        .map(([id, raw]) => [id, readTrialMemory(raw)]),
    );
  };

  const save = () => {
    if (!store.available()) {
      return;
    }
    try {
      store.write({ version: 1, accounts: Object.fromEntries(accounts) });
    } catch (error) {
      // Kept for this run all the same.
      logger?.warn(`The trial record could not be saved: ${String(error)}`);
    }
  };

  return {
    memory: (accountId) => {
      load();
      return accounts.get(accountId) ?? emptyTrialMemory();
    },
    update: (accountId, change) => {
      if (!isAccountId(accountId)) {
        return;
      }
      load();
      accounts.set(
        accountId,
        change(accounts.get(accountId) ?? emptyTrialMemory()),
      );
      save();
    },
  };
};
