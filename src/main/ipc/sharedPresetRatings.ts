/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcMain } from 'electron';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  REPORT_SHARED_PRESET,
  isPresetReportReason,
  isReviewId,
  type TPresetRatingAct,
} from '../../common/presetShare/presetRatings';
import { isSharedPresetId } from '../../common/presetShare/sharedPresetLink';
import type { IAccountSession } from '../account/session';
import reportPreset from '../sharedPresetRatings';

/**
 * Reports on a shared preset over IPC (`main/sharedPresetRatings.ts`). Its
 * stars and reviews moved to the forum (2026-11-30): only the report is
 * still FluidEQ's server's.
 *
 * Nothing the window sends is trusted further than its shape: an id must be
 * exactly an id, a reason one of the four, a review a positive number or
 * null. The server checks them all again. The token never leaves main.
 */

export interface ISharedPresetRatingsDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  logger?: { warn(message: string): void };
  fetchImpl?: typeof fetch;
}

const registerSharedPresetRatingsIpc = ({
  config,
  session,
  logger,
  fetchImpl = fetch,
}: ISharedPresetRatingsDeps): { dispose(): void } => {
  const token = async (): Promise<string | undefined> => {
    if (!session.state().identity) {
      return undefined;
    }
    try {
      return await session.accessToken();
    } catch {
      return undefined;
    }
  };

  ipcMain.handle(
    REPORT_SHARED_PRESET,
    async (
      _event,
      id: unknown,
      reason: unknown,
      review: unknown,
    ): Promise<TPresetRatingAct> => {
      // Null names the preset itself; anything else must be a review number.
      let reviewId: number | null | undefined;
      if (review === null) {
        reviewId = null;
      } else if (isReviewId(review)) {
        reviewId = review;
      }
      if (
        !isSharedPresetId(id) ||
        !isPresetReportReason(reason) ||
        reviewId === undefined
      ) {
        return { ok: false, reason: 'missing' };
      }
      const accessToken = await token();
      if (!accessToken) {
        return { ok: false, reason: 'signed-out' };
      }
      const outcome = await reportPreset(
        { config, fetchImpl, accessToken },
        id,
        reason,
        reviewId,
      );
      if (!outcome.ok && outcome.reason !== 'signed-out') {
        logger?.warn(`A shared preset's report was refused: ${outcome.reason}`);
      }
      return outcome;
    },
  );

  return {
    dispose: () => {
      ipcMain.removeHandler(REPORT_SHARED_PRESET);
    },
  };
};

export default registerSharedPresetRatingsIpc;
