/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A scene's version on its page: the one it is at, its date and what is new
 * in it, and nothing else (Ivan, 2026-11-28: "only last version can be
 * loaded", "solo muestra current version", "and its notes"). No list of
 * earlier versions, no Save and no Play, whatever the server's history holds.
 */

import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import type { IGalleryScene } from '../../../common/plusGallery';
import SceneVersions from '../../../renderer/plus/SceneVersions';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

const scene = {
  authorId: '00000000-0000-4000-8000-000000000001',
  sceneId: 'alpine',
  lookId: 'premium:alpine',
  version: 4,
  updatedAt: '2026-10-15T10:00:00Z',
  versionNote: 'Snow on the peaks.',
} as unknown as IGalleryScene;

const history = (versions: number[]) =>
  jest.fn(async () => ({
    ok: true,
    versions: versions.map((version) => ({
      version,
      note: `Note ${version}.`,
      publishedAt: '2026-09-02T10:00:00Z',
    })),
  }));

let galleryVersions = history([4, 3, 2, 1]);

beforeEach(() => {
  galleryVersions = history([4, 3, 2, 1]);
  window.electron = {
    ipcRenderer: { galleryVersions },
  } as unknown as typeof window.electron;
});

it('shows the current version, its date and what is new in it', async () => {
  render(<SceneVersions scene={scene} inLooks={4} onNewerVersion={() => {}} />);
  expect(screen.getByText(/^plus\.version\.pageLine:4,/)).toBeInTheDocument();
  expect(screen.getByText('plus.version.whatsNew:4')).toBeInTheDocument();
  expect(screen.getByText('Snow on the peaks.')).toBeInTheDocument();
  await waitFor(() => expect(galleryVersions).toHaveBeenCalled());
});

it('lists no earlier version and offers no way to save or play one', async () => {
  render(<SceneVersions scene={scene} inLooks={4} onNewerVersion={() => {}} />);
  await waitFor(() => expect(galleryVersions).toHaveBeenCalled());
  // The history the server answered is there to be shown, and is not.
  ['Note 3.', 'Note 2.', 'Note 1.'].forEach((note) =>
    expect(screen.queryByText(note)).not.toBeInTheDocument(),
  );
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByText(/server/i)).not.toBeInTheDocument();
});

it('says which version an owner has when a newer one is out', () => {
  render(<SceneVersions scene={scene} inLooks={3} onNewerVersion={() => {}} />);
  expect(screen.getByText('plus.version.youHaveOut:3,4')).toBeInTheDocument();
});

it('says nothing of the version an owner has when it is the current one', () => {
  render(<SceneVersions scene={scene} inLooks={4} onNewerVersion={() => {}} />);
  expect(
    screen.queryByText(/^plus\.version\.youHaveOut/),
  ).not.toBeInTheDocument();
});

it('asks the page to refresh when the server is past the version it was handed', async () => {
  galleryVersions = history([5, 4, 3]);
  window.electron = {
    ipcRenderer: { galleryVersions },
  } as unknown as typeof window.electron;
  const newer = jest.fn();
  render(<SceneVersions scene={scene} inLooks={4} onNewerVersion={newer} />);
  await waitFor(() => expect(newer).toHaveBeenCalledTimes(1));
});

it('does not when the server is at the same version', async () => {
  const newer = jest.fn();
  render(<SceneVersions scene={scene} inLooks={4} onNewerVersion={newer} />);
  await waitFor(() => expect(galleryVersions).toHaveBeenCalled());
  await Promise.resolve();
  expect(newer).not.toHaveBeenCalled();
});
