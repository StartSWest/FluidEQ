/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The reviewer's suggestion with an approval on a published scene's row, in
 * Your scenes and on the account's page: a "Suggestion" tag beside a line the
 * row already has, and the suggestion behind it in a floating panel, so the
 * row is never taller for it (Ivan, 2026-12-20, option B).
 */
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { IPublishedScene } from 'common/plusGallery';
import type { ISceneSubmission } from 'common/plusReview';
import type { TMineOutcome } from 'main/ipc/plusPublishing';
import type { TMySubmissionsOutcome } from 'main/ipc/plusReview';
import AccountPublished from 'renderer/account/AccountPublished';
import YourScenes from 'renderer/plus/YourScenes';

const IDEA = 'The boats could rock a little with the bass.';

const published = jest.fn<Promise<TMineOutcome>, []>();
const submitted = jest.fn<Promise<TMySubmissionsOutcome>, []>();

const scene: IPublishedScene = {
  sceneId: 'neon-harbour',
  names: { en: 'Neon Harbour' },
  version: 4,
  swatch: ['#112233'],
  category: 'cities',
  likes: 212,
  adds: 1480,
  publishedAt: '2026-11-01T12:00:00Z',
  updatedAt: '2026-12-19T12:00:00Z',
  blocked: false,
};

const approval = (over: Partial<ISceneSubmission> = {}): ISceneSubmission => ({
  sceneId: 'neon-harbour',
  names: { en: 'Neon Harbour' },
  version: 4,
  category: 'cities',
  swatch: ['#112233'],
  state: 'approved',
  submittedAt: '2026-12-18T12:00:00Z',
  decidedAt: '2026-12-19T12:00:00Z',
  sha256: 'a'.repeat(64),
  approvalNotes: { en: IDEA, de: 'Die Boote könnten mit dem Bass schaukeln.' },
  ...over,
});

beforeEach(() => {
  published
    .mockReset()
    .mockResolvedValue({ ok: true, scenes: [scene], floors: [] });
  submitted.mockReset().mockResolvedValue({ ok: true, submissions: [] });
  window.electron = {
    ipcRenderer: {
      myPublishedScenes: published,
      mySceneSubmissions: submitted,
    },
  } as unknown as typeof window.electron;
});

const opensTheSuggestion = async () => {
  const tag = screen.getByRole('button', { name: 'Suggestion' });
  expect(tag).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText(IDEA)).not.toBeInTheDocument();
  await userEvent.click(tag);
  const panel = screen.getByRole('dialog', {
    name: 'A suggestion from the review',
  });
  expect(within(panel).getByText(IDEA)).toBeVisible();
  expect(
    within(panel).getByText(
      'Your scene is in the gallery as it is. This is only an idea for a next version.',
    ),
  ).toBeVisible();
};

describe('Your scenes', () => {
  it('puts the suggestion behind a tag beside the scene’s name', async () => {
    submitted.mockResolvedValue({ ok: true, submissions: [approval()] });
    render(<YourScenes me="maker" />);
    const name = await screen.findByText('Neon Harbour');
    // Beside the name, on the line it already has: never a line of its own.
    expect(name.parentElement).toContainElement(
      screen.getByRole('button', { name: 'Suggestion' }),
    );
    await opensTheSuggestion();
  });

  it('shows no tag for an approval without a suggestion', async () => {
    submitted.mockResolvedValue({
      ok: true,
      submissions: [approval({ approvalNotes: undefined })],
    });
    render(<YourScenes me="maker" />);
    await screen.findByText('Neon Harbour');
    expect(
      screen.queryByRole('button', { name: 'Suggestion' }),
    ).not.toBeInTheDocument();
  });
});

describe('the account’s page', () => {
  const show = (sent: ISceneSubmission[]) =>
    render(
      <AccountPublished
        me="maker"
        mine={{ state: 'ready', scenes: [scene], sent }}
        onLeave={jest.fn()}
      />,
    );

  it('puts the suggestion behind a word beside where the scene stands', async () => {
    show([approval()]);
    const standing = screen.getByText('In the gallery');
    expect(standing.parentElement).toContainElement(
      screen.getByRole('button', { name: 'Suggestion' }),
    );
    await opensTheSuggestion();
  });

  it('shows no word once a newer version waits for review', () => {
    // Control: the same approval alone shows the tag.
    const { unmount } = show([approval()]);
    expect(
      screen.getByRole('button', { name: 'Suggestion' }),
    ).toBeInTheDocument();
    unmount();
    show([
      approval(),
      approval({ state: 'pending', version: 5, approvalNotes: undefined }),
    ]);
    expect(
      screen.queryByRole('button', { name: 'Suggestion' }),
    ).not.toBeInTheDocument();
  });
});
