/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A review notice shows the scene it is about in its own picture (Ivan,
 * 2026-12-16: "show thumbnails on this messages too"): the gallery's picture
 * of the version members have, asked under the maker (or FluidEQ's reserved
 * creator for one of its own). A first version sent back has none in the
 * gallery, and keeps the mark alone.
 */

import '@testing-library/jest-dom';
import { render, waitFor } from '@testing-library/react';
import { FLUIDEQ_CREATOR_ID } from '../../../common/plusGallery';
import type { TSceneReviewNotice } from '../../../common/sceneReviewNotice';
import SceneReviewNotice from '../../../renderer/components/SceneReviewNotice';

const mockReview: { notice?: TSceneReviewNotice } = {};
const ME = '11111111-2222-4333-8444-555555555555';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string) => key,
  }),
}));
jest.mock('../../../renderer/plus/sceneReviewStore', () => ({
  useSceneReview: () => ({ notice: mockReview.notice }),
  markSceneReviewSeen: () => Promise.resolve(),
}));
jest.mock('../../../renderer/utils/noticeTurn', () => ({
  useNoticeTurn: (_claim: string, wants: boolean) => wants,
}));
jest.mock('../../../renderer/account/accountStore', () => ({
  useAccount: () => ({ identity: { id: ME } }),
}));

const galleryPicture = jest.fn(
  async (_author: string, sceneId: string, version: number) =>
    `data:image/png;base64,${sceneId}${version}`,
);

// A notice is always on screen: its picture is asked for at once.
class OnScreen {
  private readonly told: (entries: { isIntersecting: boolean }[]) => void;

  constructor(told: (entries: { isIntersecting: boolean }[]) => void) {
    this.told = told;
  }

  observe() {
    this.told([{ isIntersecting: true }]);
  }

  disconnect() {
    this.told([]);
  }
}

beforeAll(() => {
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    value: OnScreen,
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { galleryPicture } },
  });
});

beforeEach(() => galleryPicture.mockClear());

const approved = (
  more: Partial<Extract<TSceneReviewNotice, { kind: 'approved' }>> = {},
): TSceneReviewNotice => ({
  kind: 'approved',
  sceneId: 'chladni',
  version: 3,
  names: { en: 'Chladni Plate' },
  swatch: ['#112233', '#445566'],
  update: false,
  keys: ['answer:chladni@3:approved:x'],
  ...more,
});

it('shows the approved scene in its picture, the mark on its corner', async () => {
  mockReview.notice = approved();
  const { container } = render(<SceneReviewNotice />);
  // The box stands from the first frame, in the scene's own colours.
  expect(container.querySelector('.scene-notice-picture')).not.toBeNull();
  await waitFor(() =>
    expect(
      container.querySelector('.scene-notice-picture__image'),
    ).toHaveAttribute('src', 'data:image/png;base64,chladni3'),
  );
  expect(galleryPicture).toHaveBeenCalledWith(ME, 'chladni', 3, undefined);
  expect(
    container.querySelector('.scene-notice-picture__mark svg'),
  ).not.toBeNull();
});

it('asks FluidEQ’s own under the reserved creator', async () => {
  mockReview.notice = approved({ official: true });
  render(<SceneReviewNotice />);
  await waitFor(() => expect(galleryPicture).toHaveBeenCalled());
  expect(galleryPicture.mock.calls[0][0]).toBe(FLUIDEQ_CREATOR_ID);
});

it('shows the version members keep when an update was sent back', async () => {
  mockReview.notice = {
    kind: 'rejected',
    sceneId: 'reef',
    version: 4,
    names: { en: 'Reef' },
    swatch: ['#112233'],
    reason: 'rights',
    liveVersion: 3,
    keys: ['answer:reef@4:rejected:x'],
  };
  render(<SceneReviewNotice />);
  await waitFor(() =>
    expect(galleryPicture).toHaveBeenCalledWith(ME, 'reef', 3, undefined),
  );
});

it('control: a first version sent back has no picture, and keeps the mark alone', () => {
  mockReview.notice = {
    kind: 'rejected',
    sceneId: 'reef',
    version: 1,
    names: { en: 'Reef' },
    swatch: ['#112233'],
    reason: 'rights',
    keys: ['answer:reef@1:rejected:x'],
  };
  const { container } = render(<SceneReviewNotice />);
  expect(container.querySelector('.scene-notice-picture')).toBeNull();
  expect(container.querySelector('.dialog-frame__tile svg')).not.toBeNull();
  expect(galleryPicture).not.toHaveBeenCalled();
});
