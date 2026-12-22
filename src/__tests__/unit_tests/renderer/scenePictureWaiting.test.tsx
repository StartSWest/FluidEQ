/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';
import { ScenePicture } from '../../../renderer/plus/GalleryParts';
import { resetScenePictures } from '../../../renderer/plus/scenePictures';

const scene = {
  lookId: 'member:somebody:tide',
  authorId: 'somebody',
  sceneId: 'tide',
  version: 1,
};

/** Tells the card it has come near the screen. */
let come: () => void = () => undefined;
const galleryPicture = jest.fn<Promise<string>, unknown[]>();
let answer: (url: string) => void = () => undefined;

beforeEach(() => {
  resetScenePictures();
  galleryPicture.mockReset().mockImplementation(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
  );
  window.electron = {
    ipcRenderer: { galleryPicture },
  } as unknown as typeof window.electron;
  window.IntersectionObserver = jest.fn(
    (seen: IntersectionObserverCallback) => {
      const observer = { observe: jest.fn(), disconnect: jest.fn() };
      come = () =>
        seen(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          observer as unknown as IntersectionObserver,
        );
      return observer;
    },
  ) as unknown as typeof window.IntersectionObserver;
});

afterEach(() => {
  Reflect.deleteProperty(window, 'IntersectionObserver');
});

/**
 * Every card of the gallery's page shimmered from the moment it was laid out,
 * the ones far below the screen for as long as nobody scrolled to them: with
 * the whole gallery listed, 3,700 repaints a second of what nobody could see.
 */
it('stands still until its card is near the screen, and shimmers only while it comes', async () => {
  const { container } = render(<ScenePicture scene={scene} />);
  const picture = container.firstElementChild;
  expect(picture).toHaveClass('gallery-picture--waiting');
  expect(picture).not.toHaveClass('gallery-picture--loading');
  expect(galleryPicture).not.toHaveBeenCalled();

  act(() => come());
  expect(picture).toHaveClass('gallery-picture--loading');
  expect(galleryPicture).toHaveBeenCalledTimes(1);

  await act(async () => answer('fluideq-media://picture/gallery-ab'));
  expect(picture).toHaveClass('gallery-picture--ready');
  expect(container.querySelector('img')).toHaveAttribute(
    'src',
    'fluideq-media://picture/gallery-ab',
  );
});
