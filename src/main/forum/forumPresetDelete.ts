/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { OFFICIAL_SITE_URL } from '../../common/branding';
import ForumError from './forumError';

/**
 * A member's own preset post deleted through FluidEQ's site (Ivan,
 * 2026-12-01: "users should be able to delete their own presets from the
 * forums").
 *
 * GitHub lets the author of a discussion edit and close it, never delete it:
 * deleting one takes the repository's maintain or admin role, which no
 * member has and which the sign-in's GitHub App cannot lend them, since a
 * user's token carries only what that user may do. So the site deletes it
 * with a token of the repository's owner, kept as a secret on the site, and
 * only after asking GitHub — under the member's own token, sent here — that
 * the member wrote the post and that it is on the Presets board
 * (`api/routes/forum-preset-delete.mjs` in the site). The token is sent to
 * fluideq.com alone, over HTTPS, and the site keeps none of it.
 *
 * Closing was not enough: a closed post stays in the forum with its code,
 * readable and addable by anybody, which is not what "delete" means.
 */

export const PRESET_DELETE_URL = `${OFFICIAL_SITE_URL}/api/forum/preset-delete`;

/** The site's refusal words (`forum-preset-delete.mjs`), as the forum's. */
const failureFor = (status: number, word: string): ForumError => {
  if (status === 401) {
    return new ForumError('signed_out', 'GitHub no longer accepts the token.');
  }
  if (status === 403) {
    return new ForumError('forbidden', `The site refused: ${word}.`);
  }
  if (status === 404) {
    return new ForumError('not_found', 'The post is not on the forum.');
  }
  if (status === 503) {
    return new ForumError('unavailable', 'The site cannot delete posts now.');
  }
  return new ForumError(
    status >= 500 ? 'network' : 'rejected',
    `The site answered ${status}: ${word}.`,
  );
};

const wordOf = async (response: Response): Promise<string> => {
  try {
    const payload: unknown = await response.json();
    const error =
      typeof payload === 'object' && payload !== null
        ? (payload as Record<string, unknown>).error
        : undefined;
    return typeof error === 'string' ? error.slice(0, 60) : 'no reason';
  } catch {
    return 'no reason';
  }
};

/** Asks the site to delete post `number`, the reader's own, under `token`. */
export const deleteThroughSite = async ({
  number,
  token,
  url = PRESET_DELETE_URL,
  fetchImpl = fetch,
}: {
  number: number;
  token: string;
  url?: string;
  fetchImpl?: typeof fetch;
}): Promise<void> => {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ number }),
    });
  } catch (error) {
    throw new ForumError('network', `The site could not be reached: ${error}`);
  }
  if (response.status === 429) {
    const after = Number(response.headers.get('retry-after'));
    throw new ForumError('rate_limited', 'The site is limiting deletes.', {
      ...(Number.isFinite(after) && after > 0
        ? { retryAt: Date.now() + after * 1_000 }
        : {}),
    });
  }
  if (!response.ok) {
    throw failureFor(response.status, await wordOf(response));
  }
};
