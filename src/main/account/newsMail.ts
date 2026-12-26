/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  isNewsMailPlace,
  parseNewsMail,
  type INewsMail,
} from '../../common/plusNews';
import { isCheckoutLocale } from '../../common/sceneStore';
import type { IGalleryAuth } from '../plus/galleryAccess';
import { rpc } from '../plus/galleryApi';

/**
 * The account's yes or no to emails about what is new in Plus, on the server
 * and nowhere else: it is the server that writes, and an unsubscribe pressed
 * in an email has to hold on every computer. Nothing is kept on disk here.
 *
 * The language goes with the answer, because the server knows no other: an
 * account says none when it is made, and an email in the wrong language is
 * one nobody asked for.
 */

/** The app the answer is recorded from. */
const NEWS_MAIL_APP = 'fluideq';

export interface INewsMailAnswer {
  /** What the server said last, for that account; undefined for no emails. */
  of(accountId: string): INewsMail | undefined;
  /** Asks the server again. Never throws: unread, no box asks. */
  read(accountId: string, token: IGalleryAuth): Promise<void>;
  /** Says yes or no; whether the server kept it. Never throws. */
  write(
    accountId: string | undefined,
    on: unknown,
    locale: unknown,
    place: unknown,
  ): Promise<boolean>;
}

export const createNewsMailAnswer = ({
  isStill,
  authFor,
  onChange,
  logger,
}: {
  /** The account is still the one signed in. */
  isStill: (accountId: string) => boolean;
  authFor: (accountId: string) => Promise<IGalleryAuth | undefined>;
  onChange: () => void;
  logger?: { warn(message: string): void };
}): INewsMailAnswer => {
  let kept: { accountId: string; mail: INewsMail | undefined } | undefined;

  const ask = async (
    token: IGalleryAuth,
    name: string,
    body: Record<string, unknown>,
  ): Promise<INewsMail | undefined> => {
    const response = await rpc(token, name, body);
    if (response.status === 404) {
      // A server before these emails: none are offered.
      return undefined;
    }
    if (!response.ok) {
      throw new Error(`${name} answered ${response.status}`);
    }
    return parseNewsMail(await response.json());
  };

  return {
    of: (accountId) => (kept?.accountId === accountId ? kept.mail : undefined),
    read: async (accountId, token) => {
      try {
        const mail = await ask(token, 'plus_news_mail', {});
        if (isStill(accountId)) {
          kept = { accountId, mail };
        }
      } catch (error) {
        logger?.warn(`The news emails could not be read: ${String(error)}`);
      }
    },
    write: async (accountId, on, locale, place) => {
      if (
        !accountId ||
        typeof on !== 'boolean' ||
        !isCheckoutLocale(locale) ||
        !isNewsMailPlace(place)
      ) {
        return false;
      }
      try {
        const token = await authFor(accountId);
        if (!token) {
          return false;
        }
        const mail = await ask(token, 'set_plus_news_mail', {
          p_on: on,
          p_locale: locale,
          p_app: NEWS_MAIL_APP,
          p_place: place,
        });
        if (isStill(accountId)) {
          kept = { accountId, mail };
          onChange();
        }
        // Said no and offered nothing more reads as none at all, which is no.
        return (mail?.on ?? false) === on;
      } catch (error) {
        logger?.warn(`The news emails were not changed: ${String(error)}`);
        return false;
      }
    },
  };
};
