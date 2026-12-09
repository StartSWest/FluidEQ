/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type {
  IForumPerson,
  IForumTopic,
  IForumTopicSummary,
  TForumResult,
} from '../../../common/forum/forumTypes';
import ForumPanel from '../../../renderer/forum/ForumPanel';
import { resetForumStore } from '../../../renderer/forum/forumStore';
import { forgetGamingPost } from '../../../renderer/games/people/gamingListing';

// Its own case is in gamingOwnPost.test.tsx; here, only that it is asked.
jest.mock('../../../renderer/games/people/gamingListing', () => ({
  forgetGamingPost: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

/**
 * A member deleting their own preset's post from the Forum (Ivan,
 * 2026-12-01): Delete stands beside Edit on their own preset post and on
 * nobody else's, asks first in the app's red dialog with the quiet answer
 * beside it, runs in place, and either takes the post off every list or says
 * why not with the question still standing.
 */

const me: IForumPerson = { login: 'night-owl', avatarUrl: null, url: null };
const other: IForumPerson = { login: 'day-lark', avatarUrl: null, url: null };

const summary = (number: number, author = me): IForumTopicSummary => ({
  id: `D${number}`,
  number,
  title: `Preset ${number}`,
  excerpt: 'excerpt',
  createdAt: '2026-11-30T00:00:00Z',
  updatedAt: '2026-11-30T00:00:00Z',
  url: `https://github.com/o/r/discussions/${number}`,
  board: 'presets',
  answered: false,
  locked: false,
  replyCount: 2,
  votes: 3,
  author,
});

/** A preset's post; `own` is what main says when the reader wrote it. */
const thread = (
  number: number,
  {
    own,
    author = me,
    canDelete = false,
  }: {
    own: boolean;
    author?: IForumPerson;
    canDelete?: boolean;
  },
): IForumTopic => ({
  ...summary(number, author),
  post: {
    id: `D${number}`,
    bodyHtml: '<p>My car tuning</p>',
    body: 'My car tuning',
    createdAt: '2026-11-30T00:00:00Z',
    url: '',
    author,
    authorRole: 'none',
    votes: 3,
    minimized: false,
    viewer: {
      canEdit: own,
      // A maintainer's GitHub would let them delete anybody's post: the
      // Forum still offers Delete on their own preset alone.
      canDelete,
      canVote: true,
      hasVoted: false,
      canMarkAnswer: false,
      canUnmarkAnswer: false,
    },
  },
  postKind: 'discussion',
  comments: [],
  commentTotal: 0,
  canEditTitle: own,
  ...(own ? { canDeleteOwnPreset: true } : {}),
});

const installBridge = (
  topic: IForumTopic,
  forumDeletePreset: jest.Mock = jest.fn(() =>
    Promise.resolve({ ok: true, value: undefined }),
  ),
) => {
  const bridge = {
    sendMessage: jest.fn(),
    forumState: jest.fn(() =>
      Promise.resolve({ status: 'signed-in', viewer: me }),
    ),
    onForumState: jest.fn(() => () => undefined),
    forumBoards: jest.fn(() =>
      Promise.resolve({
        ok: true,
        value: {
          boards: [
            {
              id: 'P',
              slug: 'presets',
              name: 'Presets',
              emoji: '',
              description: '',
              isAnswerable: false,
              topicCount: 2,
            },
          ],
          canStartIn: ['presets'],
        },
      }),
    ),
    forumTopics: jest.fn(() =>
      Promise.resolve({
        ok: true,
        value: {
          topics: [summary(topic.number, topic.author), summary(99, other)],
          total: 2,
        },
      }),
    ),
    forumTopic: jest.fn(() => Promise.resolve({ ok: true, value: topic })),
    forumDeletePreset,
  };
  Object.defineProperty(window, 'electron', {
    value: { ipcRenderer: bridge, platform: 'win32' },
    configurable: true,
  });
  return bridge;
};

const openThread = async (number: number) => {
  render(<ForumPanel />);
  fireEvent.click(await screen.findByText(`Preset ${number}`));
  return screen.findByText('My car tuning');
};

/** The dialog's quiet answer; the frame's × carries the same name. */
const quietCancel = (dialog: HTMLElement) => {
  const found = within(dialog)
    .getAllByRole('button', { name: 'forum.cancel' })
    .find((button) => button.classList.contains('subtle'));
  if (!found) {
    throw new Error('no quiet Cancel');
  }
  return found;
};

const openingActions = () => {
  const post = document.querySelector('.forum-post--opening');
  if (!(post instanceof HTMLElement)) {
    throw new Error('no opening post');
  }
  return within(post);
};

beforeEach(() => {
  resetForumStore();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Delete on a preset post', () => {
  it('stands beside Edit on the reader’s own preset post', async () => {
    installBridge(thread(41, { own: true }));
    await openThread(41);
    const actions = openingActions();
    expect(
      actions.getByRole('button', { name: 'forum.action.edit' }),
    ).toBeInTheDocument();
    expect(
      actions.getByRole('button', { name: 'forum.action.delete' }),
    ).toHaveClass('forum-post__action', 'forum-post__action--danger');
  });

  it('is not offered on somebody else’s, even where GitHub would let the reader', async () => {
    installBridge(thread(41, { own: false, author: other, canDelete: true }));
    await openThread(41);
    expect(
      openingActions().queryByRole('button', { name: 'forum.action.delete' }),
    ).not.toBeInTheDocument();
  });
});

describe('the confirmation', () => {
  it('asks first, red, with the quiet answer beside, and Cancel deletes nothing', async () => {
    const bridge = installBridge(thread(41, { own: true }));
    await openThread(41);
    fireEvent.click(
      openingActions().getByRole('button', { name: 'forum.action.delete' }),
    );
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('forum.presetDelete.title');
    expect(dialog).toHaveTextContent('forum.presetDelete.body:Preset 41');
    expect(dialog).toHaveTextContent('forum.presetDelete.kept');
    const confirm = within(dialog).getByRole('button', {
      name: 'forum.presetDelete.action',
    });
    const cancel = quietCancel(dialog);
    expect(confirm).toHaveClass('button', 'small', 'danger');
    expect(cancel).toHaveClass('button', 'small', 'subtle');
    fireEvent.click(cancel);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(bridge.forumDeletePreset).not.toHaveBeenCalled();
  });

  it('runs in place, then takes the post off the list and goes back to it', async () => {
    let finish: (result: TForumResult<void>) => void = () => undefined;
    const forumDeletePreset = jest.fn(
      () =>
        new Promise<TForumResult<void>>((resolve) => {
          finish = resolve;
        }),
    );
    installBridge(thread(41, { own: true }), forumDeletePreset);
    await openThread(41);
    fireEvent.click(
      openingActions().getByRole('button', { name: 'forum.action.delete' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'forum.presetDelete.action' }),
    );
    expect(forumDeletePreset).toHaveBeenCalledWith(41);
    const running = screen.getByRole('button', {
      name: 'forum.presetDelete.deleting',
    });
    expect(running).toHaveClass('is-running');
    expect(running).toHaveAttribute('aria-busy', 'true');
    expect(quietCancel(screen.getByRole('alertdialog'))).toBeDisabled();

    await act(async () => finish({ ok: true, value: undefined }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    // Back on the list, without the deleted post and with the other one.
    expect(await screen.findByText('Preset 99')).toBeInTheDocument();
    expect(screen.queryByText('Preset 41')).not.toBeInTheDocument();
    // And out of the Gaming Lab's Community too, whichever board it was on.
    expect(forgetGamingPost).toHaveBeenCalledWith(41);
  });

  it('says why it failed, keeps the question, and keeps the post', async () => {
    const forumDeletePreset = jest.fn(() =>
      Promise.resolve({ ok: false, failure: 'unavailable' }),
    );
    installBridge(thread(41, { own: true }), forumDeletePreset);
    await openThread(41);
    fireEvent.click(
      openingActions().getByRole('button', { name: 'forum.action.delete' }),
    );
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'forum.presetDelete.action' }),
      );
    });
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'forum.error.unavailable',
    );
    expect(
      within(dialog).getByRole('button', { name: 'forum.presetDelete.action' }),
    ).not.toHaveClass('is-running');
    expect(screen.getByText('My car tuning')).toBeInTheDocument();
  });
});
