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
