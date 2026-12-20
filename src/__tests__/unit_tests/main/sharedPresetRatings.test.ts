/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Reporting a shared preset to FluidEQ's server (premium 0128): the one call
 * of 0128's the app still makes, its likes and reviews being its forum
 * post's since 2026-11-30. The server's refusals are named, and anything else
 * reads as offline.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import reportPreset from '../../../main/sharedPresetRatings';

const config: IAccountConfig = {
  supabaseUrl: 'https://project.example',
  supabaseAnonKey: 'sb_publishable_test',
  apiUrl: 'https://project.example/functions/v1',
} as IAccountConfig;

const ID = 'Ab3dE6gH';

const answering = (status: number, body: unknown) =>
  jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );

describe('reporting a shared preset', () => {
  it('reports a preset by its link with the member token', async () => {
    const fetchImpl = answering(200, true);
    await expect(
      reportPreset(
        { config, fetchImpl, accessToken: 'token' },
        ID,
        'spam',
        null,
      ),
    ).resolves.toEqual({ ok: true });
    expect(fetchImpl.mock.calls[0][0]).toBe(
      'https://project.example/rest/v1/rpc/report_shared_preset',
    );
    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))).toEqual({
      p_id: ID,
      p_reason: 'spam',
      p_review: null,
    });
    const headers = fetchImpl.mock.calls[0][1]?.headers as Record<
      string,
      string
    >;
    expect(headers.Authorization).toBe('Bearer token');
    expect(headers.apikey).toBe('sb_publishable_test');
  });

  it('names what the server refused', async () => {
    const cases: Array<[string, string]> = [
      ['own_preset', 'own'],
      ['taken_down', 'taken-down'],
      ['rate_limited', 'rate-limited'],
      ['suspended', 'suspended'],
      ['signed_out', 'signed-out'],
      ['unknown_preset', 'missing'],
      ['something else', 'offline'],
    ];
    const outcomes = await Promise.all(
      cases.map(([message]) =>
        reportPreset(
          { config, fetchImpl: answering(400, { message }), accessToken: 't' },
          ID,
          'loud',
          null,
        ),
      ),
    );
    outcomes.forEach((outcome, index) =>
      expect(outcome).toEqual({ ok: false, reason: cases[index][1] }),
    );
  });

  it('reads a refused connection as offline', async () => {
    const fetchImpl = jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
      Promise.reject(new Error('down')),
    );
    await expect(
      reportPreset({ config, fetchImpl, accessToken: 't' }, ID, 'loud', null),
    ).resolves.toEqual({ ok: false, reason: 'offline' });
  });
});
