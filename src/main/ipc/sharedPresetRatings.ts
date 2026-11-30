/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcMain } from 'electron';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  RATE_SHARED_PRESET,
  REPORT_SHARED_PRESET,
  REVIEW_WORDS_MAX,
  SHARED_PRESET_RATING,
  UNRATE_SHARED_PRESET,
  cleanReviewWords,
  isPresetReportReason,
  isReviewId,
  isStars,
  type TPresetRatingAct,
  type TPresetRatingFetch,
} from '../../common/presetShare/presetRatings';
import { isSharedPresetId } from '../../common/presetShare/sharedPresetLink';
import type { IAccountSession } from '../account/session';
import {
  fetchPresetRating,
  ratePreset,
  reportPreset,
  unratePreset,
} from '../sharedPresetRatings';

/**
 * Shared preset ratings over IPC (`main/sharedPresetRatings.ts`): reading a
 * preset's stars and reviews, rating it, taking a rating back, reporting it
 * or one of its reviews.
 *
 * Nothing the window sends is trusted further than its shape: an id must be
 * exactly an id, stars a whole number from one to five, words cleaned as the
 * server cleans them and no longer than it keeps, a reason one of the four,
 * a review a positive number. The server checks them all again. The token
 * never leaves main.
 */

export interface ISharedPresetRatingsDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  logger?: { warn(message: string): void };
  fetchImpl?: typeof fetch;
}

const CHANNELS = [
  SHARED_PRESET_RATING,
  RATE_SHARED_PRESET,
  UNRATE_SHARED_PRESET,
  REPORT_SHARED_PRESET,
] as const;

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

  /** Runs `send` with the member's token, or answers signed out. */
  const asMember = async (
    send: (accessToken: string) => Promise<TPresetRatingAct>,
    what: string,
  ): Promise<TPresetRatingAct> => {
    const accessToken = await token();
    if (!accessToken) {
      return { ok: false, reason: 'signed-out' };
    }
    const outcome = await send(accessToken);
    if (!outcome.ok && outcome.reason !== 'signed-out') {
      logger?.warn(`A shared preset's ${what} was refused: ${outcome.reason}`);
    }
    return outcome;
  };

  ipcMain.handle(
    SHARED_PRESET_RATING,
    async (
      _event,
      id: unknown,
      reviews: unknown,
    ): Promise<TPresetRatingFetch> => {
      if (!isSharedPresetId(id)) {
        return { ok: false, problem: 'missing' };
      }
      return fetchPresetRating({
        config,
        id,
        reviews:
          typeof reviews === 'number' && Number.isFinite(reviews) ? reviews : 3,
        accessToken: await token(),
        fetchImpl,
      });
    },
  );

  ipcMain.handle(
    RATE_SHARED_PRESET,
    async (
      _event,
      id: unknown,
      stars: unknown,
      words: unknown,
    ): Promise<TPresetRatingAct> => {
      if (!isSharedPresetId(id) || !isStars(stars)) {
        return { ok: false, reason: 'missing' };
      }
      const clean = typeof words === 'string' ? cleanReviewWords(words) : '';
      if (Array.from(clean).length > REVIEW_WORDS_MAX) {
        return { ok: false, reason: 'too-long' };
      }
      return asMember(
        (accessToken) =>
          ratePreset(
            { config, fetchImpl, accessToken },
            id,
            stars,
            clean === '' ? null : clean,
          ),
        'rating',
      );
    },
  );

  ipcMain.handle(
    UNRATE_SHARED_PRESET,
    async (_event, id: unknown): Promise<TPresetRatingAct> =>
      isSharedPresetId(id)
        ? asMember(
            (accessToken) =>
              unratePreset({ config, fetchImpl, accessToken }, id),
            'unrating',
          )
        : { ok: false, reason: 'missing' },
  );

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
      const target = reviewId;
      return asMember(
        (accessToken) =>
          reportPreset({ config, fetchImpl, accessToken }, id, reason, target),
        'report',
      );
    },
  );

  return {
    dispose: () => {
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};

export default registerSharedPresetRatingsIpc;
