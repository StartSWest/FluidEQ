/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IForumConfig } from './forumConfig';
import ForumError from './forumError';
import { bool, rec, str } from './forumRead';
import type { IForumSession } from './forumSession';
import { createGithubApi, type IGithubApi } from './githubApi';

/**
 * A member's own community preset on the forum (Ivan, 2026-11-30: Community
 * is the forum's Presets board): taken out by closing its post, shown again
 * by reopening it, and brought up to the preset's current sound by writing
 * the new code over the old one in the post.
 *
 * Only ever the signed-in reader's own post: GitHub decides who may close
 * what, and a moderator could close anybody's; this refuses anything the
 * reader did not write, so a press in FluidEQ never closes somebody else's
 * preset. Everything goes under the reader's own token, to GitHub.
 */

/** The fenced code the app's posts carry, or a bare one (`presets-feed.cjs`). */
const CODE = /FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000}/;

const POST_STATE = `
query ForumPresetPost($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    discussion(number: $number) {
      id body closed viewerDidAuthor viewerCanUpdate
      category { slug }
    }
  }
}
`;

// Outdated, of GitHub's three reasons: the preset is not resolved or a
// duplicate, its author took it back.
const CLOSE_POST = `
mutation ForumClosePresetPost($id: ID!) {
  closeDiscussion(input: { discussionId: $id, reason: OUTDATED }) { discussion { closed } }
}
`;

const REOPEN_POST = `
mutation ForumReopenPresetPost($id: ID!) {
  reopenDiscussion(input: { discussionId: $id }) { discussion { closed } }
}
`;

const UPDATE_BODY = `
mutation ForumUpdatePresetPost($id: ID!, $body: String!) {
  updateDiscussion(input: { discussionId: $id, body: $body }) { discussion { id } }
}
`;

export interface IForumPresetPosts {
  /** The reader's own post closed (out of Community) or reopened. */
  setClosed(number: number, closed: boolean): Promise<{ closed: boolean }>;
  /** The reader's own post's code replaced by `code`, the rest kept. */
  replaceCode(number: number, code: string): Promise<void>;
}

export interface IForumPresetPostsDeps {
  config: IForumConfig;
  session: IForumSession;
  fetchImpl?: typeof fetch;
}

interface IPostState {
  id: string;
  body: string;
  closed: boolean;
  canUpdate: boolean;
}

/** Where a post's code is replaced: the first code in it, the rest as written. */
export const withCode = (body: string, code: string): string | undefined =>
  CODE.test(body) ? body.replace(CODE, code) : undefined;

export const createForumPresetPosts = ({
  config,
  session,
  fetchImpl = fetch,
}: IForumPresetPostsDeps): IForumPresetPosts => {
  const api: IGithubApi = createGithubApi({
    accessToken: () => session.accessToken(),
    onUnauthorized: () => session.invalidate(),
    fetchImpl,
  });

  /** The post, if it is the reader's own and still a preset's. */
  const ownPost = async (number: number): Promise<IPostState> => {
    if (session.state().status !== 'signed-in') {
      throw new ForumError('signed_out', 'Sign in to GitHub first.');
    }
    const data = rec(
      await api.graphql(POST_STATE, {
        owner: config.owner,
        name: config.name,
        number,
      }),
    );
    const post = rec(rec(data.repository).discussion);
    const id = str(post.id);
    if (!id) {
      throw new ForumError('not_found', `GitHub has no topic ${number}.`);
    }
    if (!bool(post.viewerDidAuthor)) {
      throw new ForumError('forbidden', `Topic ${number} is somebody else's.`);
    }
    return {
      id,
      body: str(post.body),
      closed: bool(post.closed),
      canUpdate: bool(post.viewerCanUpdate),
    };
  };

  return {
    setClosed: async (number, closed) => {
      const post = await ownPost(number);
      if (post.closed === closed) {
        return { closed };
      }
      const data = rec(
        await api.graphql(closed ? CLOSE_POST : REOPEN_POST, { id: post.id }),
      );
      const done = rec(
        rec(closed ? data.closeDiscussion : data.reopenDiscussion).discussion,
      );
      return { closed: bool(done.closed) };
    },

    replaceCode: async (number, code) => {
      const post = await ownPost(number);
      const body = withCode(post.body, code);
      if (!post.canUpdate || body === undefined) {
        throw new ForumError(
          'forbidden',
          `Topic ${number} cannot take a new code.`,
        );
      }
      if (body === post.body) {
        return;
      }
      const data = rec(await api.graphql(UPDATE_BODY, { id: post.id, body }));
      if (!str(rec(rec(data.updateDiscussion).discussion).id)) {
        throw new ForumError('rejected', 'GitHub did not keep the new code.');
      }
    },
  };
};
