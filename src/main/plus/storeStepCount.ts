/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  readStoreStep,
  STORE_COUNT_TERMS,
  type IStoreStep,
} from '../../common/storeSteps';
import { localDay } from '../account/engineCount';
import writeFileAtomically from '../atomicWrite';
import { rpc } from './galleryApi';

/**
 * WHICH LOOKS AND SCENES ARE OPENED, TRIED AND GONE TO BUY, as anonymous
 * daily totals (premium 0194, `common/storeSteps.ts`).
 *
 * Each press adds one here, on this computer, and nothing is sent for it:
 * the counts go together, at most once a day, when somebody comes back to
 * FluidEQ (`comeBackSignals.ts`). The server is on the free plan and its
 * traffic is what runs out, so a request a press was never an option.
 *
 * The file holds looks, scenes and numbers: no account, no hour, no order.
 * The server reads nothing about who sent it either.
 *
 * Counted only for a signed-in account that has been shown the terms that
 * say so, and never for FluidEQ's maker, whose own visits to the Store would
 * read as interest. Nothing waits on any of it: a count that fails is only a
 * count that fails.
 */

const STEPS_FILE = 'store-steps.json';
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Refusals that say nothing about the counts: signed out, or too busy. */
const KEEPS_FOR_TOMORROW: ReadonlySet<number> = new Set([401, 408, 429]);

/** What the server takes in one call: this many entries, each up to this. */
const MAX_ENTRIES = 200;
const MAX_COUNT = 50;

export interface IStoreStepCount {
  /** One press, held until the next send. Never throws. */
  note(step: IStoreStep): void;
  /** Sends what is held, unless today's was already sent. Never throws. */
  sendIfDue(reason: string): Promise<void>;
}

export interface IStoreStepCountDeps {
  config: IAccountConfig;
  userDataDir: string;
  accountId: () => string | undefined;
  accessToken: () => Promise<string>;
  /** Whether the account has been shown terms revision `version`. */
  toldOf: (version: number) => boolean;
  /** The account is FluidEQ's maker, who owns everything. */
  isMaker: () => boolean;
  logger: { warn(message: string, ...args: unknown[]): void };
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

/** `<step> <item>` to how many: neither half ever holds a space. */
type THeld = ReadonlyMap<string, number>;

interface IStepsFile {
  /** The last day the server answered. */
  day?: string;
  held: THeld;
}

const keyOf = ({ item, step }: IStoreStep) => `${step} ${item}`;

const stepOf = (key: string): IStoreStep | undefined => {
  const [step, item] = key.split(' ');
  return readStoreStep({ step, item });
};

/** `look:x` and `scene:a:x` as the server takes them: a kind and an item. */
const entryOf = (key: string, n: number) => {
  const read = stepOf(key);
  if (!read) {
    return [];
  }
  const colon = read.item.indexOf(':');
  return [
    {
      kind: read.item.slice(0, colon),
      item: read.item.slice(colon + 1),
      step: read.step,
      n,
    },
  ];
};

const readFile = (file: string): IStepsFile => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // Never written, or unreadable: nothing is held.
    return { held: new Map() };
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { held: new Map() };
  }
  const day: unknown = Reflect.get(parsed, 'day');
  const held: unknown = Reflect.get(parsed, 'held');
  const counts = Object.entries(
    typeof held === 'object' && held !== null ? held : {},
  ).filter(
    (entry): entry is [string, number] =>
      stepOf(entry[0]) !== undefined &&
      Number.isInteger(entry[1]) &&
      entry[1] >= 1 &&
      entry[1] <= MAX_COUNT,
  );
  return {
    ...(typeof day === 'string' && DAY_PATTERN.test(day) ? { day } : {}),
    held: new Map(counts.slice(0, MAX_ENTRIES)),
  };
};

export const createStoreStepCount = ({
  config,
  userDataDir,
  accountId,
  accessToken,
  toldOf,
  isMaker,
  logger,
  fetchImpl = fetch,
  now = () => new Date(),
}: IStoreStepCountDeps): IStoreStepCount => {
  const file = path.join(userDataDir, STEPS_FILE);

  const write = ({ day, held }: IStepsFile) =>
    writeFileAtomically(
      file,
      JSON.stringify({
        ...(day ? { day } : {}),
        held: Object.fromEntries(held),
      }),
    );

  const mayCount = () =>
    accountId() !== undefined && toldOf(STORE_COUNT_TERMS) && !isMaker();

  /** What is still held once `sent` went: presses made meanwhile stay. */
  const without = (held: THeld, sent: THeld): THeld =>
    new Map(
      [...held].flatMap(([key, n]): [string, number][] => {
        const left = n - (sent.get(key) ?? 0);
        return left > 0 ? [[key, left]] : [];
      }),
    );

  const send = async (reason: string): Promise<void> => {
    if (!mayCount()) {
      return;
    }
    const today = localDay(now());
    const { day, held: sent } = readFile(file);
    if (day === today || sent.size === 0) {
      return;
    }
    let response: Response;
    try {
      const token = await accessToken();
      // After the token, which can take a refresh: another account may be
      // the one signed in now, and not yet shown the terms.
      if (!mayCount()) {
        return;
      }
      response = await rpc(
        { config, accessToken: token, fetchImpl },
        'count_store_steps',
        {
          p_app: 'fluideq',
          p_steps: [...sent].flatMap(([key, n]) => entryOf(key, n)),
        },
      );
    } catch (error) {
      // Offline, or signed out mid-way: tried again at the next event.
      logger.warn(`Store counts not sent (${reason}).`, error);
      return;
    }
    // The server answered, so today is done whatever it said. What it took
    // is let go of, and so is what it will never take (a server before 0194
    // answers 404); a lapsed sign-in, or a server too busy or failing,
    // keeps it for tomorrow.
    const settled =
      response.ok ||
      (response.status >= 400 &&
        response.status < 500 &&
        !KEEPS_FOR_TOMORROW.has(response.status));
    const { held } = readFile(file);
    write({ day: today, held: settled ? without(held, sent) : held });
    if (!response.ok) {
      logger.warn(`Store counts refused (${reason}): ${response.status}.`);
    }
  };

  // One at a time: two come-back events in a row must not both find today
  // unsent and count everything twice.
  let inFlight: Promise<void> | undefined;

  return {
    note: (step) => {
      try {
        if (!mayCount()) {
          return;
        }
        const { day, held } = readFile(file);
        const key = keyOf(step);
        const already = held.get(key) ?? 0;
        // Full, of this or of everything: the rest of the day is not worth
        // more room than the server takes in one call.
        if (already >= MAX_COUNT || (!already && held.size >= MAX_ENTRIES)) {
          return;
        }
        write({ day, held: new Map(held).set(key, already + 1) });
      } catch (error) {
        logger.warn('A Store count could not be kept.', error);
      }
    },
    sendIfDue: (reason) => {
      inFlight ??= send(reason)
        .catch((error: unknown) => {
          logger.warn(`Store counts could not be kept (${reason}).`, error);
        })
        .finally(() => {
          inFlight = undefined;
        });
      return inFlight;
    },
  };
};
