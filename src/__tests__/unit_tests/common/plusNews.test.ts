/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookListing } from '../../../common/lookStore';
import {
  PLUS_NEWS_APART_MS,
  joinedPlusSince,
  parseNewsMail,
  plusNewsSince,
} from '../../../common/plusNews';
import {
  DAY_MS,
  isTrialDismissal,
  trialView,
  type ITrialFacts,
} from '../../../common/plusTrial';

/**
 * When somebody whose free week ended is told what is new in Plus (Ivan,
 * 2026-12-25): only of looks that joined since they last had word of it, a
 * fortnight apart at the least, and never again once they say so.
 */

const NOW = Date.parse('2027-01-20T12:00:00.000Z');
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe('the moment what is new is counted from', () => {
  it('is the end of the week, once a fortnight has passed and not before', () => {
    const due = ago(PLUS_NEWS_APART_MS);
    expect(plusNewsSince(due, {}, NOW)).toBe(due);
    expect(plusNewsSince(ago(PLUS_NEWS_APART_MS - 1), {}, NOW)).toBeUndefined();
  });

  it('is the last reminder after one, and a fortnight from that', () => {
    const ended = ago(60 * DAY_MS);
    const told = ago(20 * DAY_MS);
    expect(plusNewsSince(ended, { newsToldAt: told }, NOW)).toBe(told);
    expect(
      plusNewsSince(ended, { newsToldAt: ago(3 * DAY_MS) }, NOW),
    ).toBeUndefined();
  });

  it('is never, for somebody who asked for no more', () => {
    expect(
      plusNewsSince(ago(60 * DAY_MS), { newsOff: true }, NOW),
    ).toBeUndefined();
  });
});

describe('the looks that joined Plus since', () => {
  const SINCE = NOW - 20 * DAY_MS;
  const look = (
    id: string,
    more: Partial<ILookListing> = {},
  ): ILookListing => ({
    id,
    kind: 'theme',
    version: 1,
    price: 5,
    names: { en: id },
    previews: [],
    parts: [],
    owned: false,
    onSale: true,
    plusFrom: NOW - DAY_MS,
    ...more,
  });
  const ids = (...looks: ILookListing[]) =>
    joinedPlusSince(looks, SINCE, NOW).map(({ id }) => id);

  it('are whole themes first, and the newest of each first', () => {
    expect(
      ids(
        look('new-knob', { kind: 'knob', plusFrom: NOW - 1 }),
        look('older', { plusFrom: NOW - 9 * DAY_MS }),
        look('newer', { plusFrom: NOW - 2 * DAY_MS }),
      ),
    ).toEqual(['newer', 'older', 'new-knob']);
  });

  it('leave out what joined before, joins later, or never does', () => {
    expect(
      ids(
        look('in'),
        look('before', { plusFrom: SINCE }),
        look('tomorrow', { plusFrom: NOW + DAY_MS }),
        look('credits-only', { plusFrom: undefined }),
      ),
    ).toEqual(['in']);
  });

  it('leave out what they have, what is not sold and what this app cannot draw', () => {
    expect(
      ids(
        look('in'),
        look('theirs', { owned: true }),
        look('withdrawn', { onSale: false }),
        look('not-open-yet', { opensAt: NOW + DAY_MS }),
        look('needs-an-update', { kind: 'newer' }),
      ),
    ).toEqual(['in']);
  });
});

describe('what the server says of the emails', () => {
  it('is read whole, or as none at all', () => {
    expect(parseNewsMail({ enabled: true, on: false })).toEqual({
      enabled: true,
      on: false,
    });
    [undefined, null, 'on', {}, { enabled: 'yes', on: true }].forEach((odd) =>
      expect(parseNewsMail(odd)).toBeUndefined(),
    );
  });

  it('switched off, still shows to one who said yes, so they can take it back', () => {
    expect(parseNewsMail({ enabled: false, on: true })).toEqual({
      enabled: false,
      on: true,
    });
    expect(parseNewsMail({ enabled: false, on: false })).toBeUndefined();
  });
});

describe('the state the window is given', () => {
  const ENDED = ago(30 * DAY_MS);
  const view = (more: Partial<ITrialFacts> = {}, endsAt = ENDED) =>
    trialView({
      signedIn: true,
      offer: {
        enabled: true,
        days: 7,
        state: 'ended',
        startedAt: new Date(Date.parse(endsAt) - 7 * DAY_MS).toISOString(),
        endsAt,
        termsVersion: 16,
      },
      termsVersion: 20,
      member: false,
      memberIsTrial: false,
      memory: {},
      mail: { enabled: true, on: false },
      now: NOW,
      ...more,
    });

  it('carries the news and the word on the emails', () => {
    expect(view()).toMatchObject({
      spent: 'ended',
      news: { since: ENDED },
      mail: { enabled: true, on: false },
    });
  });

  it('carries none while the switch is off, or the server knows nothing of it', () => {
    expect(view({ mail: { enabled: false, on: true } }).news).toBeUndefined();
    const before = view({ mail: undefined });
    expect(before.news).toBeUndefined();
    expect(before).not.toHaveProperty('mail');
  });

  it('carries none to a member, nor beside the question the week ends with', () => {
    expect(view({ member: true }).news).toBeUndefined();
    const asked = view({}, ago(DAY_MS));
    expect(asked.ended).toBeDefined();
    expect(asked.news).toBeUndefined();
  });
});

it('puts away a card of news and every such card, and nothing it does not know', () => {
  expect(
    ['reminder', 'ended', 'news', 'news-off'].every(isTrialDismissal),
  ).toBe(true);
  expect(isTrialDismissal('everything')).toBe(false);
});
