/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * A member's own community preset on the forum: taken out by closing its
 * post, shown again by reopening it, given a new sound by writing the new
 * code over the old one. Only ever the reader's own post — a press in
 * FluidEQ must never close somebody else's, whatever GitHub would allow a
 * moderator — and only signed in to GitHub.
 */

import type { TForumAuthState } from '../../../common/forum/forumTypes';
import type { IForumConfig } from '../../../main/forum/forumConfig';
import {
  createForumPresetPosts,
  withCode,
} from '../../../main/forum/forumPresetPosts';
import type { IForumSession } from '../../../main/forum/forumSession';

const CONFIG: IForumConfig = {
  owner: 'StartSWest',
  name: 'FluidEQ',
  feedUrl: 'https://example.test/discussions.json',
  issuesUrl: 'https://example.test/issues.json',
  presetsUrl: 'https://example.test/presets.json',
  gamingPresetsUrl: 'https://example.test/gaming-presets.json',
  clientId: 'Iv23liTestClient01',
  tokenUrl: 'https://example.test/github-token',
};

const SIGNED_IN: TForumAuthState = {
  status: 'signed-in',
  viewer: { login: 'night-owl', avatarUrl: '', url: '' },
};

const session = (auth: TForumAuthState): IForumSession => ({
  state: () => auth,
  accessToken: () => Promise.resolve('ghu_token'),
  signIn: () => Promise.reject(new Error('not in these tests')),
  cancelSignIn: () => undefined,
  signOut: () => Promise.resolve({ status: 'signed-out' }),
  invalidate: () => undefined,
});

const OLD = `FQP1.${'Ab3_-x'.repeat(10)}`;
const NEW = `FQP1.${'Zz9'.repeat(12)}`;
const BODY = `My car tuning.\n\`\`\`fluideq-preset\n${OLD}\n\`\`\`\nPaste it in FluidEQ.`;

/** GitHub, answering each GraphQL request in turn with `data`. */
const github = (...answers: unknown[]) => {
  const queue = [...answers];
  return jest.fn<Promise<Response>, Parameters<typeof fetch>>(() =>
    Promise.resolve(
      new Response(JSON.stringify({ data: queue.shift() }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );
};

const post = (fields: Record<string, unknown> = {}) => ({
  repository: {
    discussion: {
      id: 'D_kwDOtest',
      body: BODY,
      closed: false,
      viewerDidAuthor: true,
      viewerCanUpdate: true,
      category: { slug: 'presets' },
      ...fields,
    },
  },
});

const sent = (fetchImpl: jest.Mock, call: number) =>
  JSON.parse(String(fetchImpl.mock.calls[call][1]?.body)) as {
    query: string;
    variables: Record<string, unknown>;
  };

describe('taking a post out of Community and back', () => {
  it('closes the reader’s own post as outdated', async () => {
    const fetchImpl = github(post(), {
      closeDiscussion: { discussion: { closed: true } },
    });
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
    });
    await expect(posts.setClosed(41, true)).resolves.toEqual({ closed: true });
    expect(sent(fetchImpl, 0).variables).toMatchObject({
      owner: 'StartSWest',
      name: 'FluidEQ',
      number: 41,
    });
    expect(sent(fetchImpl, 1).query).toContain('closeDiscussion');
    expect(sent(fetchImpl, 1).query).toContain('OUTDATED');
    expect(sent(fetchImpl, 1).variables).toEqual({ id: 'D_kwDOtest' });
  });

  it('reopens a closed post of the reader’s', async () => {
    const fetchImpl = github(post({ closed: true }), {
      reopenDiscussion: { discussion: { closed: false } },
    });
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
    });
    await expect(posts.setClosed(41, false)).resolves.toEqual({
      closed: false,
    });
    expect(sent(fetchImpl, 1).query).toContain('reopenDiscussion');
  });

  it('asks nothing more of a post already as asked', async () => {
    const fetchImpl = github(post({ closed: true }));
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
    });
    await expect(posts.setClosed(41, true)).resolves.toEqual({ closed: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('never closes somebody else’s post', async () => {
    const fetchImpl = github(post({ viewerDidAuthor: false }));
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
    });
    await expect(posts.setClosed(41, true)).rejects.toMatchObject({
      failure: 'forbidden',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('says a post GitHub does not have is not found', async () => {
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl: github({ repository: { discussion: null } }),
    });
    await expect(posts.setClosed(41, true)).rejects.toMatchObject({
      failure: 'not_found',
    });
  });

  it('asks GitHub nothing signed out', async () => {
    const fetchImpl = github();
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session({ status: 'signed-out' }),
      fetchImpl,
    });
    await expect(posts.setClosed(41, true)).rejects.toMatchObject({
      failure: 'signed_out',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('giving a post the preset’s new sound', () => {
  it('writes the new code over the old one and keeps every word', async () => {
    const fetchImpl = github(post(), {
      updateDiscussion: { discussion: { id: 'D_kwDOtest' } },
    });
    const posts = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
    });
    await posts.replaceCode(41, NEW);
    expect(sent(fetchImpl, 1).variables).toEqual({
      id: 'D_kwDOtest',
      body: BODY.replace(OLD, NEW),
    });
  });

  it('refuses a post with no code to replace, and one it may not edit', async () => {
    const noCode = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl: github(post({ body: 'Just words' })),
    });
    await expect(noCode.replaceCode(41, NEW)).rejects.toMatchObject({
      failure: 'forbidden',
    });
    const locked = createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl: github(post({ viewerCanUpdate: false })),
    });
    await expect(locked.replaceCode(41, NEW)).rejects.toMatchObject({
      failure: 'forbidden',
    });
  });

  it('replaces only the first code a post carries', () => {
    expect(withCode(`${OLD} and ${OLD}`, NEW)).toBe(`${NEW} and ${OLD}`);
    expect(withCode('nothing', NEW)).toBeUndefined();
  });
});

describe('deleting the reader’s own preset post', () => {
  const SITE = 'https://example.test/api/forum/preset-delete';
  const LINKED = `${BODY}\n[Open in FluidEQ](https://fluideq.com/p/Ab12Cd34)`;

  /**
   * GitHub for the post's read, then the site: each request answered in
   * turn — a GraphQL `data`, or a site answer as `{ site: status, body }`.
   */
  const world = (...answers: unknown[]) => {
    const queue = [...answers];
    return jest.fn<Promise<Response>, Parameters<typeof fetch>>(() => {
      const next = queue.shift() as Record<string, unknown> | undefined;
      if (next && typeof next.site === 'number') {
        return Promise.resolve(
          new Response(JSON.stringify(next.body ?? {}), {
            status: next.site,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: next }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
  };

  const make = (
    fetchImpl: jest.Mock,
    extra: { withdrawShortLink?: (id: string) => Promise<boolean> } = {},
  ) =>
    createForumPresetPosts({
      config: CONFIG,
      session: session(SIGNED_IN),
      fetchImpl,
      deleteUrl: SITE,
      ...extra,
    });

  it('asks the site, with the reader’s own token, when GitHub will not let them delete', async () => {
    const fetchImpl = world(post({ viewerCanDelete: false }), {
      site: 200,
      body: { ok: true },
    });
    await make(fetchImpl).deletePost(41);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[1];
    expect(url).toBe(SITE);
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      'Bearer ghu_token',
    );
    expect(JSON.parse(String(init?.body))).toEqual({ number: 41 });
  });

  it('deletes on GitHub itself where GitHub lets the reader (the owner)', async () => {
    const fetchImpl = world(post({ viewerCanDelete: true }), {
      deleteDiscussion: { discussion: { id: 'D_kwDOtest' } },
    });
    await make(fetchImpl).deletePost(41);
    expect(sent(fetchImpl, 1).query).toContain('deleteDiscussion');
    expect(sent(fetchImpl, 1).variables).toEqual({ id: 'D_kwDOtest' });
    expect(fetchImpl.mock.calls.every(([url]) => url !== SITE)).toBe(true);
  });

  it('never deletes somebody else’s post, even where GitHub would let a maintainer', async () => {
    const fetchImpl = world(
      post({ viewerDidAuthor: false, viewerCanDelete: true }),
    );
    await expect(make(fetchImpl).deletePost(41)).rejects.toMatchObject({
      failure: 'forbidden',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('never deletes the reader’s post on another board', async () => {
    const fetchImpl = world(post({ category: { slug: 'general' } }));
    await expect(make(fetchImpl).deletePost(41)).rejects.toMatchObject({
      failure: 'forbidden',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([
    [401, 'signed_out'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [429, 'rate_limited'],
    [503, 'unavailable'],
    [500, 'network'],
  ])('says the site’s %i as %s', async (status, failure) => {
    const fetchImpl = world(post(), {
      site: status,
      body: { error: 'x' },
    });
    await expect(make(fetchImpl).deletePost(41)).rejects.toMatchObject({
      failure,
    });
  });

  it('takes the post’s short link back once the post is gone', async () => {
    const withdrawShortLink = jest.fn(() => Promise.resolve(true));
    const fetchImpl = world(post({ body: LINKED }), { site: 200 });
    await make(fetchImpl, { withdrawShortLink }).deletePost(41);
    expect(withdrawShortLink).toHaveBeenCalledWith('Ab12Cd34');
  });

  it('leaves the link alone when the delete fails, and asks nothing of a post with none', async () => {
    const withdrawShortLink = jest.fn(() => Promise.resolve(true));
    const refused = world(post({ body: LINKED }), { site: 503 });
    await expect(
      make(refused, { withdrawShortLink }).deletePost(41),
    ).rejects.toMatchObject({ failure: 'unavailable' });
    const plain = world(post(), { site: 200 });
    await make(plain, { withdrawShortLink }).deletePost(41);
    expect(withdrawShortLink).not.toHaveBeenCalled();
  });

  it('counts the delete done though the link could not be taken back', async () => {
    const fetchImpl = world(post({ body: LINKED }), { site: 200 });
    await expect(
      make(fetchImpl, {
        withdrawShortLink: () => Promise.reject(new Error('offline')),
      }).deletePost(41),
    ).resolves.toBeUndefined();
  });
});
