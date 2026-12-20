/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { readWornLooks, type TWornLooks } from '../../common/wornLooks';
import writeFileAtomically from '../atomicWrite';

/**
 * The looks the server last accepted as worn, per account on this computer
 * (`wornLookReport.ts`). Kept between sessions so a launch reports nothing:
 * the server is told only when a member changes what they wear, never on
 * the way in (the server is on the free plan). Only look ids the server
 * already holds for this account, so plain JSON, like the review notice's.
 */

const SENT_FILE = 'worn-looks-sent.json';

/** More accounts than one computer ever signs into; a bound, not a feature. */
const MAX_ACCOUNTS = 64;

const readAll = (filePath: string): Map<string, TWornLooks> => {
  const all = new Map<string, TWornLooks>();
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    // Never written, or unreadable: nothing was sent, which at worst tells
    // the server once more what it may already have.
    return all;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return all;
  }
  Object.entries(parsed).forEach(([accountId, value]) => {
    const worn = readWornLooks(value);
    if (accountId.length > 0 && accountId.length <= 128 && worn) {
      all.set(accountId, worn);
    }
  });
  return all;
};

export interface IWornLooksSent {
  read(accountId: string): TWornLooks | undefined;
  write(accountId: string, worn: TWornLooks): void;
}

export const createWornLooksSent = (userDataDir: string): IWornLooksSent => {
  const filePath = path.join(userDataDir, SENT_FILE);
  return {
    read: (accountId) => readAll(filePath).get(accountId),
    write: (accountId, worn) => {
      const all = readAll(filePath);
      // Written last, so the accounts longest away are the ones forgotten.
      all.delete(accountId);
      all.set(accountId, worn);
      writeFileAtomically(
        filePath,
        JSON.stringify(Object.fromEntries([...all].slice(-MAX_ACCOUNTS))),
      );
    },
  };
};
