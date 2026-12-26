/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  getThemeShade,
  setThemeShade,
  setThemeShadeInBothWindows,
  setThemeShadeSide,
  subscribeTheme,
} from 'renderer/utils/theme';
import { tellOnceWritten, writeThenTell } from 'renderer/utils/windowWrites';

/**
 * A theme put on is told once, with all of it on. Told as its Brightness was
 * written, whoever reads the colours back read them, and again after the
 * rest: one theme restyled the whole window seven times.
 */
describe('a new Brightness', () => {
  const heard = jest.fn();
  let stop: () => void;
  beforeEach(() => {
    setThemeShadeSide('both');
    setThemeShade(20);
    heard.mockClear();
    stop = subscribeTheme(heard);
  });
  afterEach(() => stop());

  it('is told once, after everything that goes on with the side', () => {
    const order: string[] = [];
    heard.mockImplementation(() => order.push(`told ${getThemeShade()}`));
    setThemeShadeSide('light', {
      move: (update) => update(),
      alongside: () => {
        setThemeShadeInBothWindows(94);
        order.push('the grounds');
      },
    });
    expect(order.filter((step) => step === 'the grounds')).toHaveLength(1);
    expect(order[order.length - 1]).toBe('told 94');
    expect(order.slice(order.indexOf('the grounds') + 1)).toEqual(['told 94']);
  });

  it('is told once however deep it is written', () => {
    writeThenTell(() => {
      setThemeShade(30);
      writeThenTell(() => setThemeShade(40));
      expect(heard).not.toHaveBeenCalled();
    });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('and whatever else was written with it, each once and after all of it', () => {
    const order: string[] = [];
    const stops = () => order.push('stops');
    heard.mockImplementation(() => order.push('theme'));
    writeThenTell(() => {
      tellOnceWritten(stops);
      setThemeShade(35);
      tellOnceWritten(stops);
      order.push('written');
    });
    expect(order).toEqual(['written', 'stops', 'theme']);
    tellOnceWritten(stops);
    expect(order).toHaveLength(4);
  });

  it('is told at once on its own, as a slider moves it', () => {
    setThemeShade(50);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('is told even where what goes on with it fails', () => {
    expect(() =>
      writeThenTell(() => {
        setThemeShade(60);
        throw new Error('no picture');
      }),
    ).toThrow('no picture');
    expect(heard).toHaveBeenCalledTimes(1);
    setThemeShade(61);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('is not told of where nothing changed', () => {
    writeThenTell(() => undefined);
    expect(heard).not.toHaveBeenCalled();
  });
});
