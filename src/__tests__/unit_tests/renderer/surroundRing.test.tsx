/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the meter under the outputs is with channels to show, and that with
 * none it is the stereo one, whole: its half circle, its scale, and left and
 * right with nothing between them.
 */

import { render } from '@testing-library/react';
import type { IShownChannels } from 'renderer/audio/channelReader';
import StereoFieldMeter from 'renderer/graph/meter/StereoFieldMeter';

let mockShown: IShownChannels | undefined;

jest.mock('renderer/audio/shownChannels', () => ({
  ...jest.requireActual('renderer/audio/shownChannels'),
  __esModule: true,
  default: () => mockShown,
}));
jest.mock('renderer/audio/LiveAudioContext', () => ({
  useLiveAudioCapture: () => undefined,
  useLiveAudioFrames: () => ({ read: () => ({ outputLevels: [] }) }),
  useLiveAudioControl: () => ({ readFrame: () => undefined }),
  useLiveAudioFrameListener: () => undefined,
}));

const FIVE = ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'];
const shown = (
  source: IShownChannels['source'],
  names: readonly string[],
): IShownChannels => ({
  source,
  names,
  read: () => undefined,
  leave: () => undefined,
});

const meter = () => {
  const { container } = render(<StereoFieldMeter />);
  const textsOf = (selector: string) =>
    [...container.querySelectorAll(selector)].map((node) => node.textContent);
  return {
    speakers: textsOf('.surround-field__speaker'),
    low: textsOf('.surround-field__low'),
    source: textsOf('.surround-field__source > *'),
    scale: textsOf('.stereo-field__scale > span'),
    dials: container.querySelectorAll('.stereo-field__dial').length,
    sides: container.querySelectorAll('.stereo-field__channel').length,
    label: container.querySelector('.stereo-field')?.getAttribute('aria-label'),
  };
};

it('is the stereo meter with no channels to show', () => {
  mockShown = undefined;
  expect(meter()).toEqual({
    speakers: [],
    low: [],
    source: [],
    scale: ['-36', '-24', '-12', '0'],
    dials: 1,
    sides: 2,
    label: 'Where the sound is between left and right, and how loud',
  });
});

it('names every speaker of a 5.1 song, and keeps left and right', () => {
  mockShown = shown('song', FIVE);
  expect(meter()).toEqual({
    speakers: ['FL', 'C', 'FR', 'SL', 'SR'],
    low: ['LFE'],
    source: ['5.1', 'Song'],
    scale: [],
    dials: 0,
    sides: 2,
    label: 'How loud each speaker is, around you',
  });
});

it('says so of an output of eight, and counts one with no subwoofer', () => {
  mockShown = shown('output', [...FIVE, 'RL', 'RR']);
  expect(meter().source).toEqual(['7.1', 'Output']);
  mockShown = shown('song', ['FL', 'FR', 'SL', 'SR']);
  expect(meter()).toMatchObject({ source: ['4.0', 'Song'], low: [] });
});
