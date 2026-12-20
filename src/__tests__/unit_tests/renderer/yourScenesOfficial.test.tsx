/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Your scenes for an official publisher, once every publication waits for
 * review (server 0165): one of FluidEQ's own waits under the reserved creator,
 * not under the publisher, and is withdrawn by its look id, not its scene id.
 */
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FLUIDEQ_CREATOR_ID, type IPublishedScene } from 'common/plusGallery';
import type { ISceneSubmission } from 'common/plusReview';
import { premiumLookId } from 'common/scenePacks';
import type { TMineOutcome, TUnpublishOutcome } from 'main/ipc/plusPublishing';
import type { TMySubmissionsOutcome } from 'main/ipc/plusReview';
import {
  setGalleryNotice,
  useGalleryNotice,
} from 'renderer/plus/galleryActions';
import YourScenes from 'renderer/plus/YourScenes';

const ME = '7d0c2a4e-55f1-4b8a-9e43-2b1f0c9d6a10';
const SHA = 'c'.repeat(64);

const published = jest.fn<Promise<TMineOutcome>, []>();
const submitted = jest.fn<Promise<TMySubmissionsOutcome>, []>();
const reviewPicture = jest.fn<
  Promise<string | undefined>,
  [string, string, string]
>();
const unpublishScene = jest.fn<Promise<TUnpublishOutcome>, [string]>();

const waiting = (over: Partial<ISceneSubmission> = {}): ISceneSubmission => ({
  sceneId: 'aurora-field',
  names: { en: 'Aurora Field' },
  version: 1,
  category: 'space',
  swatch: ['#112233'],
  state: 'pending',
  submittedAt: '2026-12-15T12:00:00Z',
  sha256: SHA,
  ...over,
});

const officialScene: IPublishedScene = {
  sceneId: 'ember-hall',
  names: { en: 'Ember Hall' },
  version: 3,
  swatch: ['#331100'],
  category: 'abstract',
  likes: 0,
  adds: 0,
  publishedAt: '2026-11-01T12:00:00Z',
  updatedAt: '2026-11-01T12:00:00Z',
  blocked: false,
  official: true,
};

/** The gallery's one line, as the gallery's head shows it. */
function Notice() {
  const notice = useGalleryNotice();
  return (
    <output data-testid="notice">
      {notice ? `${notice.ok ? 'ok' : 'failed'}:${notice.key}` : ''}
    </output>
  );
}

const show = () =>
  render(
    <>
      <Notice />
      <YourScenes me={ME} />
    </>,
  );

/**
 * The waiting row's picture is asked for as the row appears; its answer must
 * land before the press, or it lands outside the test's hold.
 */
const pictureSettled = () =>
  waitFor(() =>
    expect(
      document.querySelector('.gallery-picture--loading'),
    ).not.toBeInTheDocument(),
  );

const withdrawRow = async (name: string) => {
  await screen.findByText(name);
  await pictureSettled();
  await userEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
  expect(screen.getByText('Withdraw it from review?')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
};

beforeEach(() => {
  setGalleryNotice(undefined);
  published.mockReset().mockResolvedValue({ ok: true, scenes: [], floors: [] });
  submitted.mockReset().mockResolvedValue({ ok: true, submissions: [] });
  reviewPicture.mockReset().mockResolvedValue(undefined);
  unpublishScene.mockReset().mockResolvedValue({ ok: true });
  window.electron = {
    ipcRenderer: {
      myPublishedScenes: published,
      mySceneSubmissions: submitted,
      reviewPicture,
      unpublishScene,
    },
  } as unknown as typeof window.electron;
});

test('one of FluidEQ’s own that waits shows the picture filed under FluidEQ', async () => {
  submitted.mockResolvedValue({
    ok: true,
    submissions: [waiting({ official: true })],
  });
  show();
  await screen.findByText('Aurora Field');
  await waitFor(() =>
    expect(reviewPicture).toHaveBeenCalledWith(
      FLUIDEQ_CREATOR_ID,
      'aurora-field',
      SHA,
    ),
  );
  expect(reviewPicture).not.toHaveBeenCalledWith(ME, 'aurora-field', SHA);
});

test('a member’s own scene that waits still shows the picture under its maker', async () => {
  submitted.mockResolvedValue({ ok: true, submissions: [waiting()] });
  show();
  await screen.findByText('Aurora Field');
  await waitFor(() =>
    expect(reviewPicture).toHaveBeenCalledWith(ME, 'aurora-field', SHA),
  );
});

test('withdrawing one of FluidEQ’s own asks the server by its look id', async () => {
  submitted.mockResolvedValue({
    ok: true,
    submissions: [waiting({ official: true })],
  });
  show();
  await withdrawRow('Aurora Field');
  await waitFor(() =>
    expect(screen.getByTestId('notice')).toHaveTextContent(
      'ok:review.withdrawn',
    ),
  );
  expect(unpublishScene).toHaveBeenCalledTimes(1);
  expect(unpublishScene).toHaveBeenCalledWith(premiumLookId('aurora-field'));
  expect(screen.queryByText('Aurora Field')).not.toBeInTheDocument();
});

test('a member’s withdrawal still asks by the plain scene id', async () => {
  submitted.mockResolvedValue({ ok: true, submissions: [waiting()] });
  show();
  await withdrawRow('Aurora Field');
  await waitFor(() =>
    expect(screen.getByTestId('notice')).toHaveTextContent(
      'ok:review.withdrawn',
    ),
  );
  expect(unpublishScene).toHaveBeenCalledWith('aurora-field');
});

test('a refused withdrawal never says withdrawn and keeps the row', async () => {
  unpublishScene.mockResolvedValue({ ok: false, reason: 'forbidden' });
  submitted.mockResolvedValue({
    ok: true,
    submissions: [waiting({ official: true })],
  });
  show();
  await withdrawRow('Aurora Field');
  await waitFor(() =>
    expect(screen.getByTestId('notice')).toHaveTextContent(
      'failed:plus.mine.failed',
    ),
  );
  expect(screen.getByText('Aurora Field')).toBeVisible();
});

test('a waiting update of FluidEQ’s own stands on its published row, with no Withdraw of its own', async () => {
  published.mockResolvedValue({
    ok: true,
    scenes: [officialScene],
    floors: [],
  });
  submitted.mockResolvedValue({
    ok: true,
    submissions: [
      waiting({
        sceneId: 'ember-hall',
        names: officialScene.names,
        version: 4,
        liveVersion: 3,
        official: true,
      }),
    ],
  });
  show();
  expect(await screen.findByText('Version 4 under review')).toBeVisible();
  expect(screen.getAllByText('Ember Hall')).toHaveLength(1);
  expect(
    screen.queryByRole('button', { name: 'Withdraw' }),
  ).not.toBeInTheDocument();
});

test('taking FluidEQ’s own down clears what it had waiting', async () => {
  published.mockResolvedValue({
    ok: true,
    scenes: [officialScene],
    floors: [],
  });
  submitted.mockResolvedValue({
    ok: true,
    submissions: [
      waiting({
        sceneId: 'ember-hall',
        names: officialScene.names,
        version: 4,
        liveVersion: 3,
        official: true,
      }),
    ],
  });
  show();
  await screen.findByText('Version 4 under review');
  await userEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  await userEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
  await waitFor(() =>
    expect(unpublishScene).toHaveBeenCalledWith(premiumLookId('ember-hall')),
  );
  await waitFor(() =>
    expect(screen.queryByText('Ember Hall')).not.toBeInTheDocument(),
  );
  expect(screen.queryByText('Version 4 under review')).not.toBeInTheDocument();
});
