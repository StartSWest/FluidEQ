/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Shared preset ratings against FluidEQ's server (premium 0128). The answer is
 * a stranger's text: anything that is not exactly what the database sends
 * reads as offline, never as a partly trusted rating; and the window learns
 * before it sends that the server would refuse an address in a review.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import {
  readPresetRating,
  reviewWordsProblem,
} from '../../../common/presetShare/presetRatings';
import {
  fetchPresetRating,
  ratePreset,
  reportPreset,
  unratePreset,
} from '../../../main/sharedPresetRatings';

const config: IAccountConfig = {
  supabaseUrl: 'https://project.example',
  supabaseAnonKey: 'sb_publishable_test',
  apiUrl: 'https://project.example/functions/v1',
} as IAccountConfig;

const ID = 'Ab3dE6gH';
const char = (code: number) => String.fromCharCode(code);

const answering = (status: number, body: unknown) =>
  jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );

const review = (fields: Record<string, unknown> = {}) => ({
  id: 31,
  stars: 5,
  words: 'Exactly the warmth my old deck had',
  name: 'dj_tomas',
  at: '2026-11-26T10:00:00Z',
  reported: false,
  mine: false,
  ...fields,
});

const answer = (fields: Record<string, unknown> = {}) => ({
  count: 128,
  average: 4.6,
  stars: [2, 3, 8, 23, 92],
  reviewCount: 41,
  reviews: [review()],
  mine: null,
  own: false,
  reported: false,
  ...fields,
});

const headerOf = (fetchImpl: jest.Mock, name: string) =>
  (fetchImpl.mock.calls[0][1]?.headers as Record<string, string>)[name];

describe('reading a rating', () => {
  it('asks with the public key alone when signed out, and reads the answer', async () => {
    const fetchImpl = answering(200, answer());
    const outcome = await fetchPresetRating({
      config,
      id: ID,
      reviews: 3,
      fetchImpl,
    });
    expect(outcome).toEqual({
      ok: true,
      rating: expect.objectContaining({
        count: 128,
        average: 4.6,
        reviewCount: 41,
      }),
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(
      'https://project.example/rest/v1/rpc/shared_preset_rating',
    );
    expect(JSON.parse(String(init?.body))).toEqual({ p_id: ID, p_reviews: 3 });
    expect(headerOf(fetchImpl, 'Authorization')).toBe(
      'Bearer sb_publishable_test',
    );
  });

  it('asks with the member token when there is one, and never for more than fifty reviews', async () => {
    const fetchImpl = answering(200, answer());
    await fetchPresetRating({
      config,
      id: ID,
      reviews: 5000,
      accessToken: 'token',
      fetchImpl,
    });
    expect(headerOf(fetchImpl, 'Authorization')).toBe('Bearer token');
    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body)).p_reviews).toBe(
      50,
    );
  });

  it('reads null as a preset no longer shared, and a failure or a bent answer as offline', async () => {
    await expect(
      fetchPresetRating({
        config,
        id: ID,
        reviews: 3,
        fetchImpl: answering(200, null),
      }),
    ).resolves.toEqual({ ok: false, problem: 'missing' });
    await expect(
      fetchPresetRating({
        config,
        id: ID,
        reviews: 3,
        fetchImpl: answering(404, { code: 'PGRST202' }),
      }),
    ).resolves.toEqual({ ok: false, problem: 'unavailable' });
    const outcomes = await Promise.all(
      [
        answering(500, answer()),
        answering(200, answer({ average: 9 })),
        answering(200, []),
      ].map((fetchImpl) =>
        fetchPresetRating({ config, id: ID, reviews: 3, fetchImpl }),
      ),
    );
    outcomes.forEach((outcome) =>
      expect(outcome).toEqual({ ok: false, problem: 'offline' }),
    );
  });
});

describe('what a rating may be', () => {
  it('takes exactly what the server sends', () => {
    const rating = readPresetRating(
      answer({ mine: { stars: 4, words: 'Nice', hidden: false } }),
    );
    expect(rating?.mine).toEqual({ stars: 4, words: 'Nice', hidden: false });
    expect(rating?.reviews[0]).toEqual(review());
  });

  it('refuses an average under three ratings, out of range stars and bent reviews', () => {
    [
      answer({ count: 2, average: 4 }),
      answer({ average: 0.5 }),
      answer({ stars: [1, 2, 3, 4] }),
      answer({ reviews: [review({ stars: 6 })] }),
      answer({ reviews: [review({ words: 'x'.repeat(281) })] }),
      answer({ reviews: [review({ at: 'yesterday' })] }),
      answer({ reviews: Array.from({ length: 51 }, () => review()) }),
      answer({ mine: { stars: 0 } }),
      answer({ count: -1 }),
    ].forEach((bent) => expect(readPresetRating(bent)).toBeUndefined());
  });

  it('takes the invisible characters out of a review and its writer', () => {
    const rating = readPresetRating(
      answer({
        reviews: [
          review({
            words: `Ni${char(0x202e)}ce`,
            name: `Mal${char(0x200b)}lory`,
          }),
        ],
      }),
    );
    expect(rating?.reviews[0].words).toBe('Nice');
    expect(rating?.reviews[0].name).toBe('Mallory');
  });
});

describe('review words', () => {
  it('refuses an address, written out or bare, and keeps a full stop between words', () => {
    [
      'see https://spam.example',
      'at www.example.org',
      'visit evil.ru now',
      'cheap at spam.store',
    ].forEach((advert) => expect(reviewWordsProblem(advert)).toBe('has-link'));
    expect(reviewWordsProblem('Great preset. Really warm.')).toBeUndefined();
    expect(reviewWordsProblem('a'.repeat(280))).toBeUndefined();
    expect(reviewWordsProblem('a'.repeat(281))).toBe('too-long');
  });
});

describe('rating, unrating and reporting', () => {
  it('sends stars and words with the member token', async () => {
    const fetchImpl = answering(200, true);
    await expect(
      ratePreset({ config, fetchImpl, accessToken: 'token' }, ID, 4, 'Lovely'),
    ).resolves.toEqual({ ok: true });
    expect(fetchImpl.mock.calls[0][0]).toBe(
      'https://project.example/rest/v1/rpc/rate_shared_preset',
    );
    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))).toEqual({
      p_id: ID,
      p_stars: 4,
      p_words: 'Lovely',
    });
    expect(headerOf(fetchImpl, 'Authorization')).toBe('Bearer token');
  });

  it('names what the server refused', async () => {
    const cases: Array<[string, string]> = [
      ['has_link', 'has-link'],
      ['own_preset', 'own'],
      ['taken_down', 'taken-down'],
      ['rate_limited', 'rate-limited'],
      ['suspended', 'suspended'],
      ['unknown_preset', 'missing'],
      ['something else', 'offline'],
    ];
    const outcomes = await Promise.all(
      cases.map(([message]) =>
        ratePreset(
          { config, fetchImpl: answering(400, { message }), accessToken: 't' },
          ID,
          5,
          null,
        ),
      ),
    );
    outcomes.forEach((outcome, index) =>
      expect(outcome).toEqual({ ok: false, reason: cases[index][1] }),
    );
  });

  it('takes a rating back, and reports a preset or one review by its number', async () => {
    const unrate = answering(200, true);
    await expect(
      unratePreset({ config, fetchImpl: unrate, accessToken: 't' }, ID),
    ).resolves.toEqual({ ok: true });
    expect(JSON.parse(String(unrate.mock.calls[0][1]?.body))).toEqual({
      p_id: ID,
    });

    const report = answering(200, true);
    await reportPreset(
      { config, fetchImpl: report, accessToken: 't' },
      ID,
      'spam',
      31,
    );
    expect(report.mock.calls[0][0]).toBe(
      'https://project.example/rest/v1/rpc/report_shared_preset',
    );
    expect(JSON.parse(String(report.mock.calls[0][1]?.body))).toEqual({
      p_id: ID,
      p_reason: 'spam',
      p_review: 31,
    });
  });

  it('reads a refused connection as offline', async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
      Promise.reject(new Error('down')),
    );
    await expect(
      ratePreset({ config, fetchImpl, accessToken: 't' }, ID, 5, null),
    ).resolves.toEqual({
      ok: false,
      reason: 'offline',
    });
  });
});
