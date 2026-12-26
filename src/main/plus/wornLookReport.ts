/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isAccountConfigured,
  type IAccountConfig,
} from '../../common/accountConfig';
import { sameWornLooks, type TWornLooks } from '../../common/wornLooks';
import type { IAccountSession } from '../account/session';
import { rpc } from './galleryApi';
import type { IWornLooksSent } from './wornLooksSent';

/**
 * THE LOOKS A SIGNED-IN MEMBER WEARS, TOLD TO THE SERVER (premium 0179) for
 * FluidEQ's maker, the way a scene added is (`recordAdd`). The
 * window says what it wears in every place each time it changes; this sends
 * it only when it differs from what the server last accepted for the
 * account on this computer (`wornLooksSent.ts`), so a launch, a second
 * window or the Store answering again sends nothing.
 *
 * One report on its way at a time: what the window says meanwhile is held,
 * and only the newest of it goes once the first is answered. A report that
 * fails is not retried here; the next change, or the next launch's first
 * word from the window, carries the whole state again. Wearing a look never
 * waits on any of it: the window does not hear back.
 *
 * Signed out, or with no account configured, nothing is sent.
 */

export interface IWornLookReporter {
  /** What the window wears now; resolves once it is told, or not, to the server. */
  report(worn: TWornLooks): Promise<void>;
  /** Another account, or none: what the window said was the last account's. */
  forgetWindow(): void;
}

export interface IWornLookReporterDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  sent: IWornLooksSent;
  fetchImpl?: typeof fetch;
  logger?: { warn(message: string): void };
}

export const createWornLookReporter = ({
  config,
  session,
  sent,
  fetchImpl = fetch,
  logger,
}: IWornLookReporterDeps): IWornLookReporter => {
  /**
   * The newest the window said, with the account it was said under: the
   * window's looks are that account's packs, never the next one's.
   */
  let latest: { accountId: string; worn: TWornLooks } | undefined;
  let running: Promise<void> | undefined;

  const accountId = () => session.state().identity?.id;

  const sendOne = async (
    forAccount: string,
    worn: TWornLooks,
  ): Promise<boolean> => {
    let accessToken: string | undefined;
    try {
      accessToken = await session.accessToken();
    } catch {
      return false;
    }
    // After the token, which can take a refresh: another account signed in
    // meanwhile must not be told the last one's looks.
    if (!accessToken || accountId() !== forAccount) {
      return false;
    }
    try {
      const response = await rpc(
        { config, accessToken, fetchImpl },
        'record_worn_looks',
        {
          p_worn: worn,
        },
      );
      if (!response.ok) {
        logger?.warn(`The looks worn were not kept: ${response.status}`);
      }
      return response.ok;
    } catch (error) {
      logger?.warn(`The looks worn could not be told: ${String(error)}`);
      return false;
    }
  };

  /** Sends the newest; again only if newer came while it was on its way. */
  const flush = async (): Promise<void> => {
    const asked = latest;
    if (asked === undefined || !isAccountConfigured(config)) {
      return;
    }
    const held = sent.read(asked.accountId);
    if (held && sameWornLooks(held, asked.worn)) {
      return;
    }
    if (await sendOne(asked.accountId, asked.worn)) {
      try {
        sent.write(asked.accountId, asked.worn);
      } catch (error) {
        logger?.warn(
          `The looks worn were kept but not noted: ${String(error)}`,
        );
      }
    }
    // Only for something newer the window said meanwhile, so never a retry
    // of the same report: one refused stays refused until the window changes.
    if (latest !== asked) {
      await flush();
    }
  };

  return {
    report: (worn) => {
      const id = accountId();
      if (id === undefined) {
        return Promise.resolve();
      }
      latest = { accountId: id, worn };
      running ??= flush().finally(() => {
        running = undefined;
      });
      return running;
    },
    forgetWindow: () => {
      latest = undefined;
    },
  };
};
