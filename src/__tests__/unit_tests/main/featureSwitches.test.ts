/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  FEATURES_FILE,
  FEATURES_GET_CHANNEL,
  FEATURES_SET_CHANNEL,
} from 'common/features';

type THandler = (...args: unknown[]) => unknown;
const mockHandlers = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, fn: THandler) => mockHandlers.set(channel, fn),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import { registerFeatureSwitches, turned } from 'main/featureSwitches';
/* eslint-enable import/first */

let dir: string;
const logger = { error: jest.fn() };

const ask = (channel: string, ...args: unknown[]) => {
  const handler = mockHandlers.get(channel);
  if (!handler) {
    throw new Error(`${channel} is not registered`);
  }
  return handler({}, ...args);
};

beforeEach(() => {
  mockHandlers.clear();
  logger.error.mockClear();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-features-'));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('the parts switched off, as main keeps them', () => {
  it('starts with everything on when nothing was ever chosen', () => {
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    expect(features.off()).toEqual([]);
    expect(features.isOn('library')).toBe(true);
    expect(ask(FEATURES_GET_CHANNEL)).toEqual([]);
    features.dispose();
  });

  it('writes a change down, so the next launch starts nothing it switched off', () => {
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    expect(ask(FEATURES_SET_CHANNEL, ['share', 'library'])).toEqual([
      'library',
      'share',
    ]);
    features.dispose();

    const next = registerFeatureSwitches({ userDataDir: dir, logger });
    expect(next.isOn('library')).toBe(false);
    expect(next.isOn('share')).toBe(false);
    expect(next.isOn('dsp')).toBe(true);
    next.dispose();
  });

  it('tells every part what changed, once, and nothing when nothing did', () => {
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    const listener = jest.fn();
    features.onChange(listener);

    ask(FEATURES_SET_CHANNEL, ['dsp']);
    ask(FEATURES_SET_CHANNEL, ['dsp']);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(['dsp'], []);
    features.dispose();
  });

  it('ignores what is not a part, and reads a broken file as everything on', () => {
    fs.writeFileSync(path.join(dir, FEATURES_FILE), '{"off": ["dsp", "eq"');
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    expect(features.off()).toEqual([]);
    expect(ask(FEATURES_SET_CHANNEL, ['eq', 'engine', 'mic', 42])).toEqual([
      'mic',
    ]);
    features.dispose();
  });

  it('puts everything back on for the main menu reset', () => {
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    ask(FEATURES_SET_CHANNEL, ['video', 'karaoke']);
    features.reset();
    expect(features.off()).toEqual([]);
    expect(
      JSON.parse(fs.readFileSync(path.join(dir, FEATURES_FILE), 'utf8')),
    ).toEqual({ off: [] });
    features.dispose();
  });

  it('keeps telling the other parts when one of them fails to follow', () => {
    const features = registerFeatureSwitches({ userDataDir: dir, logger });
    const after = jest.fn();
    features.onChange(() => {
      throw new Error('no engine');
    });
    features.onChange(after);
    ask(FEATURES_SET_CHANNEL, ['mic']);
    expect(after).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      'A part could not follow its switch',
      expect.any(Error),
    );
    features.dispose();
  });
});

describe('which way one part was switched', () => {
  it('says off, on, or nothing', () => {
    expect(turned('dsp', ['dsp'], [])).toBe('off');
    expect(turned('dsp', [], ['dsp'])).toBe('on');
    expect(turned('dsp', ['mic'], [])).toBeUndefined();
  });
});
