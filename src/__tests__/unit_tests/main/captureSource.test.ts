/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The picture handed over with the system's sound. Listing the windows of the
 * desktop takes over two seconds, and the graph stood still for them at each
 * return to the window; a page in sight is given its own window unasked.
 */

import type { BrowserWindow, WebFrameMain } from 'electron';
import { PRODUCT_NAME } from '../../../common/branding';
import pickCapturePicture from '../../../main/captureSource';

const mockGetSources = jest.fn();
jest.mock('electron', () => ({
  desktopCapturer: {
    getSources: (...given: unknown[]) => mockGetSources(...given),
  },
}));

const window = {
  getMediaSourceId: () => 'window:42:0',
} as unknown as BrowserWindow;
const page = (visibilityState: 'visible' | 'hidden') =>
  ({ visibilityState }) as unknown as WebFrameMain;
const other = { id: 'window:7:0', name: 'Notes' };

beforeEach(() => mockGetSources.mockReset());

it('is its own window for a page in sight, with no list asked for', async () => {
  await expect(pickCapturePicture(window, page('visible'))).resolves.toEqual({
    id: 'window:42:0',
    name: PRODUCT_NAME,
  });
  expect(mockGetSources).not.toHaveBeenCalled();
});

describe('a page nobody can see, whose window gives no picture', () => {
  it.each([
    [
      'one of FluidEQ by its title',
      [other, { id: 'window:8:0', name: `${PRODUCT_NAME} Karaoke` }],
      'window:8:0',
    ],
    ['any window at all', [other], 'window:7:0'],
  ])('gets %s', async (_which, sources, id) => {
    mockGetSources.mockResolvedValue(sources);
    await expect(
      pickCapturePicture(window, page('hidden')),
    ).resolves.toMatchObject({ id });
  });

  it('gets the page itself when there is no window, or no list', async () => {
    const hidden = page('hidden');
    mockGetSources.mockResolvedValueOnce([]);
    await expect(pickCapturePicture(window, hidden)).resolves.toBe(hidden);
    mockGetSources.mockRejectedValueOnce(new Error('no list'));
    await expect(pickCapturePicture(window, hidden)).resolves.toBe(hidden);
    expect(mockGetSources).toHaveBeenCalledTimes(2);
  });
});
