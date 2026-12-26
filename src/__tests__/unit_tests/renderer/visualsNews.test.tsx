/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The visualizers' What's New is on its way before the press on it is let go
 * (`VisualsNews.tsx`): read on the pointer going down, and never for one only
 * passing over the row.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { VisualsNewsEntry } from '../../../renderer/community/VisualsNews';

const mockPreload = jest.fn(() => Promise.resolve());
const mockRequest = jest.fn();

jest.mock('../../../renderer/components/featureTour/featureTourPage', () => ({
  FeatureTourPage: { preload: () => mockPreload() },
}));
jest.mock(
  '../../../renderer/components/featureTour/featureTourRequests',
  () => ({ requestFeatureTour: (part: string) => mockRequest(part) }),
);
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

beforeEach(() => jest.clearAllMocks());

it('is brought as the press goes down and opened as it is let go', () => {
  render(<VisualsNewsEntry />);
  const row = screen.getByRole('button');
  fireEvent.pointerEnter(row);
  fireEvent.pointerMove(row);
  expect(mockPreload).not.toHaveBeenCalled();
  fireEvent.pointerDown(row);
  expect(mockPreload).toHaveBeenCalledTimes(1);
  expect(mockRequest).not.toHaveBeenCalled();
  fireEvent.click(row);
  expect(mockRequest).toHaveBeenCalledWith('visuals');
});

it('leaves a failure to bring it to the opening, which says so', async () => {
  mockPreload.mockReturnValueOnce(Promise.reject(new Error('gone')));
  render(<VisualsNewsEntry />);
  // A rejection nobody hears would fail this test by itself.
  fireEvent.pointerDown(screen.getByRole('button'));
  await Promise.resolve();
  expect(mockRequest).not.toHaveBeenCalled();
});
