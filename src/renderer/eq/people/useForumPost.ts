/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useEffect, useState } from 'react';
import type { IForumTopic } from '../../../common/forum/forumTypes';
import type { IForumPresetComment } from '../../../common/presetShare/presetCommunity';
import { useForum, watchForumAuth } from '../../forum/forumStore';
import { refreshPostCounts, usePeoplePresets } from './peoplePresets';

/** Comments a preset's notes show: the newest, as the file carries them. */
const LATEST = 3;

/** A preset's post as its notes show it: its likes, comments and the newest. */
export interface IForumPostView {
  votes: number;
  replies: number;
  latest: readonly IForumPresetComment[];
  /** The listener's 👍 is on it; undefined when that cannot be known. */
  hasVoted?: boolean;
  /** The listener may cast or take back a 👍 here, in FluidEQ. */
  canVote: boolean;
  /** Its node id on GitHub, which a 👍 is addressed to. */
  nodeId?: string;
}

export type TForumPostState =
  | { state: 'loading' }
  | { state: 'ready'; view: IForumPostView }
  /** Not in the file (yet) and nothing live to ask: counts unknown. */
  | { state: 'unknown' }
  /** GitHub says the post is not there. */
  | { state: 'gone' };

/** A post's HTML as plain words: GitHub's own rendering, never run. */
const textOf = (html: string): string =>
  (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim();

/** What GitHub answered of a topic, read as the notes show it. */
export const viewOfTopic = (topic: IForumTopic): IForumPostView => ({
  votes: topic.post.votes,
  replies: topic.commentTotal,
  latest: topic.comments
    .filter((comment) => !comment.minimized)
    .slice(-LATEST)
    .reverse()
    .map((comment) => ({
      author: comment.author.login,
      at: comment.createdAt,
      text: textOf(comment.bodyHtml),
    }))
    .filter((comment) => comment.text !== ''),
  hasVoted: topic.post.viewer?.hasVoted,
  canVote: topic.post.viewer?.canVote === true,
  nodeId: topic.post.id,
});

/**
 * A community preset's post, for its notes: its likes, its comments and the
 * newest of them. Signed in to GitHub in the Forum, GitHub itself is asked
 * (under the listener's token: free, live, and carrying whether their 👍
 * is on it, so Like can be pressed here); signed out, the community file
 * the window already holds answers. `like` casts or takes back the 👍.
 */
const useForumPost = (post: number) => {
  const { auth } = useForum();
  const people = usePeoplePresets();
  const isSignedIn = auth.status === 'signed-in';
  const [live, setLive] = useState<TForumPostState | undefined>(undefined);
  const [asked, setAsked] = useState(0);

  useEffect(() => watchForumAuth(), []);

  useEffect(() => {
    const ask = window.electron?.ipcRenderer?.forumTopic;
    if (!isSignedIn || !ask) {
      setLive(undefined);
      return undefined;
    }
    let current = true;
    setLive({ state: 'loading' });
    ask(post)
      .then((answer) => {
        if (!current) {
          return undefined;
        }
        if (answer.ok) {
          const view = viewOfTopic(answer.value);
          refreshPostCounts(post, view);
          setLive({ state: 'ready', view });
        } else {
          // Not there for GitHub is gone; anything else falls back to the
          // file, which is a better answer than an error in every notes.
          setLive(
            answer.failure === 'not_found' ? { state: 'gone' } : undefined,
          );
        }
        return undefined;
      })
      .catch(() => {
        if (current) {
          setLive(undefined);
        }
      });
    return () => {
      current = false;
    };
  }, [post, isSignedIn, asked]);

  const held = people.presets.find((preset) => preset.post === post);
  let shown: TForumPostState;
  if (live) {
    shown = live;
  } else if (held) {
    shown = {
      state: 'ready',
      view: {
        votes: held.votes,
        replies: held.replies,
        latest: held.latest,
        canVote: false,
      },
    };
  } else {
    shown =
      people.state === 'loading' ? { state: 'loading' } : { state: 'unknown' };
  }

  /** The 👍 cast or taken back; false when it could not be, here. */
  const like = useCallback(async (): Promise<boolean> => {
    const vote = window.electron?.ipcRenderer?.forumVote;
    if (live?.state !== 'ready' || !live.view.nodeId || !vote) {
      return false;
    }
    const answer = await vote(live.view.nodeId, live.view.hasVoted !== true);
    if (!answer.ok) {
      return false;
    }
    const view = {
      ...live.view,
      votes: answer.value.votes,
      hasVoted: answer.value.hasVoted,
    };
    refreshPostCounts(post, view);
    setLive({ state: 'ready', view });
    return true;
  }, [live, post]);

  return {
    shown,
    isSignedIn,
    like,
    reload: () => setAsked((count) => count + 1),
  };
};

export default useForumPost;
