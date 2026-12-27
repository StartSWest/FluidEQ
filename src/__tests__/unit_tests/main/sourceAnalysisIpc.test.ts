/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The output is told that the Library's sound has ended when the page that
 * plays it goes, and is not when its song goes on without the page.
 */

import { EventEmitter } from 'events';
import type { BrowserWindow } from 'electron';
import { SOURCE_ANALYSIS_CHANNEL } from '../../../common/dsp/sourceAnalysis';
import { registerSourceAnalysisIpc } from '../../../main/ipc/sourceAnalysis';
import type { ISourceAnalysisPublisher } from '../../../main/sourceAnalysis';

const mockHandlers = new Map<
  string,
  (event: unknown, args: unknown) => Promise<void>
>();
jest.mock('../../../main/ipc/windowMessages', () => ({
  __esModule: true,
  default: (
    channel: string,
    listener: (event: unknown, args: unknown) => Promise<void>,
  ) => {
    mockHandlers.set(channel, listener);
    return () => mockHandlers.delete(channel);
  },
}));

const frame = {};
let page: EventEmitter;
let isPlayingOn = false;
const release = jest.fn(() => Promise.resolve());

const navigates = (inPlace = false, mainFrame = true) =>
  page.emit('did-start-navigation', {}, 'app://page', inPlace, mainFrame);

beforeEach(async () => {
  isPlayingOn = false;
  release.mockClear();
  page = Object.assign(new EventEmitter(), { mainFrame: frame });
  registerSourceAnalysisIpc(
    () => ({ webContents: page }) as unknown as BrowserWindow,
    {
      publish: () => Promise.resolve(),
      release,
    } as unknown as ISourceAnalysisPublisher,
    () => isPlayingOn,
  );
  await mockHandlers.get(SOURCE_ANALYSIS_CHANNEL)?.(
    { sender: page, senderFrame: frame, reply: jest.fn() },
    ['publish', {}],
  );
});

it('ends the sound with the page that plays it', () => {
  navigates(true);
  navigates(false, false);
  expect(release).not.toHaveBeenCalled();
  navigates();
  expect(release).toHaveBeenCalledTimes(1);
});

it('leaves it as it is for a song that goes on without the page', () => {
  isPlayingOn = true;
  navigates();
  expect(release).not.toHaveBeenCalled();
});
