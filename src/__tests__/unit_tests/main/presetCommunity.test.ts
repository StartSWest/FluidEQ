/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Featured and Community against FluidEQ's server (premium 0135). Each list
 * is a stranger's text: an answer that is not exactly what the database
 * sends reads as offline as a whole, never as a list with some rows trusted;
 * a server without the lists (404) is "unavailable", which hides the groups;
 * and what the window asks for is clamped before it leaves main.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import {
  cleanCommunityQuery,
  readCommunityPage,
  readFeaturedPresets,
  readPresetListing,
} from '../../../common/presetShare/presetCommunity';
import {
  fetchCommunityPage,
  fetchFeaturedPresets,
  fetchPresetListing,
  listPreset,
} from '../../../main/presetCommunity';

const config: IAccountConfig = {
  supabaseUrl: 'https://project.example',
  supabaseAnonKey: 'sb_publishable_test',
  apiUrl: 'https://project.example/functions/v1',
} as IAccountConfig;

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

const entry = (fields: Record<string, unknown> = {}) => ({
  id: 'Ab3dE6gH',
  name: 'Night Drive',
  code: `FQP1.${'A'.repeat(40)}`,
  author: 'Night Owl',
  at: '2026-11-28T12:00:00Z',
  likes: 312,
  featured: false,
  ...fields,
});

describe('reading a listing', () => {
  it('takes a well-formed page whole', () => {
    expect(
      readCommunityPage({
        total: 2,
        presets: [entry(), entry({ id: 'Zz9yY8xX' })],
      }),
    ).toEqual({
      total: 2,
      presets: [entry(), entry({ id: 'Zz9yY8xX' })],
    });
  });

  it('refuses the whole answer for one bad entry, never part of it', () => {
    const bad = [
      entry({ id: 'too-long-id' }),
      entry({ code: 'FQP2.AAAAAAAAAAAA' }),
      entry({ code: `FQP1.${'A'.repeat(4001)}` }),
      entry({ name: '' }),
      entry({ name: 'x'.repeat(41) }),
      entry({ at: 'yesterday' }),
      entry({ likes: -1 }),
      entry({ likes: 1.5 }),
      entry({ featured: 'yes' }),
    ];
    bad.forEach((one) =>
      expect(
        readCommunityPage({ total: 2, presets: [entry(), one] }),
      ).toBeUndefined(),
    );
    // POSITIVE CONTROL: the same two-entry answer with a good second one.
    expect(
      readCommunityPage({ total: 2, presets: [entry(), entry()] }),
    ).toBeDefined();
  });

  it('refuses a page longer than the server serves, or than its total', () => {
    expect(
      readCommunityPage({ total: 100, presets: Array(61).fill(entry()) }),
    ).toBeUndefined();
    expect(
      readCommunityPage({ total: 1, presets: [entry(), entry()] }),
    ).toBeUndefined();
  });

  it('cleans names and authors of invisible characters, and keeps no empty author', () => {
    const [read] =
      readFeaturedPresets([
        entry({
          name: `Night${char(0x202e)} Drive`,
          author: `${char(0x200b)}`,
          featured: true,
        }),
      ]) ?? [];
    expect(read?.name).toBe('Night Drive');
    expect(read?.author).toBeNull();
  });

  it('reads the author’s own listing, and null for a preset not theirs', () => {
    expect(
      readPresetListing({ listed: true, featured: false, visible: true }),
    ).toEqual({ listed: true, featured: false, visible: true });
    expect(readPresetListing(null)).toBeNull();
    expect(readPresetListing({ listed: 'yes' })).toBeUndefined();
  });
});

describe('what the window may ask for', () => {
  it('is one of the three orders, a cleaned filter of 40 characters and a whole offset', () => {
    expect(cleanCommunityQuery('top', '  night  ', 30)).toEqual({
      sort: 'top',
      query: 'night',
      offset: 30,
    });
    expect(cleanCommunityQuery('hot', '', 0)).toBeUndefined();
    expect(cleanCommunityQuery('new', 'x'.repeat(80), -5)).toEqual({
      sort: 'new',
      query: 'x'.repeat(40),
      offset: 0,
    });
    expect(cleanCommunityQuery('week', 7, 1e9)?.offset).toBe(10000);
    expect(cleanCommunityQuery('week', 7, 2.5)?.offset).toBe(0);
  });
});

describe('the server’s answers', () => {
  it('asks Community with the public key and the clamped query', async () => {
    const fetchImpl = answering(200, { total: 1, presets: [entry()] });
    const answer = await fetchCommunityPage(
      { config, fetchImpl },
      { sort: 'week', query: '', offset: 30 },
    );
    expect(answer).toEqual({
      ok: true,
      page: { total: 1, presets: [entry()] },
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toBe(
      'https://project.example/rest/v1/rpc/community_shared_presets',
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      p_sort: 'week',
      p_query: null,
      p_limit: 30,
      p_offset: 30,
    });
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      'Bearer sb_publishable_test',
    );
  });

  it('calls a server without the lists unavailable, and anything malformed offline', async () => {
    expect(
      await fetchFeaturedPresets({ config, fetchImpl: answering(404, {}) }),
    ).toEqual({ ok: false, problem: 'unavailable' });
    expect(
      await fetchFeaturedPresets({
        config,
        fetchImpl: answering(200, [entry({ id: 'nope' })]),
      }),
    ).toEqual({ ok: false, problem: 'offline' });
    expect(
      await fetchFeaturedPresets({ config, fetchImpl: answering(500, {}) }),
    ).toEqual({ ok: false, problem: 'offline' });
    expect(
      await fetchFeaturedPresets({
        config,
        fetchImpl: () => Promise.reject(new Error('no network')),
      }),
    ).toEqual({ ok: false, problem: 'offline' });
    // POSITIVE CONTROL: the same call answered well.
    expect(
      await fetchFeaturedPresets({
        config,
        fetchImpl: answering(200, [entry({ featured: true })]),
      }),
    ).toEqual({ ok: true, presets: [entry({ featured: true })] });
  });

  it('reads the listing with the member’s token, null included', async () => {
    const fetchImpl = answering(200, null);
    expect(
      await fetchPresetListing(
        { config, fetchImpl, accessToken: 'member-token' },
        'Ab3dE6gH',
      ),
    ).toEqual({ ok: true, listing: null });
    const [, init] = fetchImpl.mock.calls[0];
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      'Bearer member-token',
    );
  });

  it('lists a preset, and says why the server refused', async () => {
    expect(
      await listPreset(
        { config, fetchImpl: answering(200, true), accessToken: 't' },
        'Ab3dE6gH',
        true,
      ),
    ).toEqual({ ok: true, listed: true });
    const refusals: Array<[string, string]> = [
      ['taken_down', 'taken-down'],
      ['unknown_preset', 'missing'],
      ['suspended', 'suspended'],
      ['something_else', 'offline'],
    ];
    await Promise.all(
      refusals.map(async ([message, reason]) =>
        expect(
          await listPreset(
            {
              config,
              fetchImpl: answering(400, { message }),
              accessToken: 't',
            },
            'Ab3dE6gH',
            true,
          ),
        ).toEqual({ ok: false, reason }),
      ),
    );
    expect(
      await listPreset(
        { config, fetchImpl: answering(404, {}), accessToken: 't' },
        'Ab3dE6gH',
        false,
      ),
    ).toEqual({ ok: false, reason: 'unavailable' });
  });
});
