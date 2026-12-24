/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The wave in the middle of the window, and what the bar lets go of for it
 * (Ivan, 2026-12-24). jsdom lays nothing out: the two ends answer with
 * English's widths as measured in the window, by what the bar says is gone.
 */

import {
  centredWave,
  createTitlebarCentre,
  fullWaveWidth,
} from '../../../renderer/utils/titlebarCentre';

const WORDS = { left: 755, right: 935 };
const NAME = 190;
const PET = 50;
const TOOLS = 170;

const mount = (windowWidth: number, named = NAME) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: windowWidth,
  });
  const bar = document.createElement('header');
  bar.style.paddingLeft = '18px';
  bar.style.paddingRight = '18px';
  bar.style.columnGap = '16px';
  Object.defineProperty(bar, 'clientWidth', { value: windowWidth });
  document.body.append(bar);
  const gone = () => (bar.getAttribute('data-centred') ?? '').split(' ');
  const ends = () => {
    const out = gone();
    const isGlyphs = out.includes('words');
    return {
      left: (isGlyphs ? 460 : WORDS.left) - (out.includes('name') ? named : 0),
      right:
        (isGlyphs ? 640 : WORDS.right) -
        (out.includes('pet') ? PET : 0) -
        (out.includes('tools') ? TOOLS : 0),
    };
  };
  const centre = createTitlebarCentre(bar);
  return { bar, centre, ends, gone };
};

const endOf = (bar: HTMLElement) =>
  Number.parseFloat(bar.style.getPropertyValue('--titlebar-end'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the wave in the middle of the title bar', () => {
  it('gives both ends the width of the wider one', () => {
    const { bar, centre, ends } = mount(2560);
    expect(centre.settle(ends)).toBe(false);
    expect(endOf(bar)).toBe(WORDS.right);
    expect(bar.hasAttribute('data-centred')).toBe(false);
  });

  it('spends the words first, at 125 % of a 2K screen', () => {
    const { bar, centre, ends } = mount(2048);
    centre.settle(ends);
    expect(bar.getAttribute('data-centred')).toBe('words');
    // What it was done for: the whole wave, between two equal ends.
    expect(centredWave(2048 - 2 * 18 - 2 * 16, ends())).toBeGreaterThanOrEqual(
      fullWaveWidth(2048),
    );
  });

  it('spends the words before the bar settles what else it holds', () => {
    const { bar, centre, ends } = mount(2048);
    centre.spendWords(ends);
    expect(bar.getAttribute('data-centred')).toBe('words');
    centre.settle(ends);
    expect(bar.getAttribute('data-centred')).toBe('words');
    // The control: a window with room for them keeps them.
    const wide = mount(2560);
    wide.centre.spendWords(wide.ends);
    expect(wide.bar.hasAttribute('data-centred')).toBe(false);
  });

  it('never takes the name out where it is the right end that is wide', () => {
    const { bar, centre, ends } = mount(1240);
    expect(centre.settle(ends)).toBe(true);
    expect(bar.getAttribute('data-centred')).toBe('words pet tools');
  });

  it('takes the name out where it is what makes the left end the wider', () => {
    const { bar, centre, gone } = mount(1366);
    centre.settle(() => ({
      left: gone().includes('name') ? 380 : 700,
      right: 400,
    }));
    expect(bar.getAttribute('data-centred')).toBe('words pet name');
  });

  it('leaves the bar as it was where no step gives the wave its least', () => {
    const { bar, centre, ends } = mount(1024);
    expect(centre.settle(ends)).toBe(false);
    expect(bar.hasAttribute('data-centred')).toBe(false);
    expect(bar.style.getPropertyValue('--titlebar-end')).toBe('');
  });

  it('gives everything back when the window has the room again', () => {
    const { bar, centre, ends } = mount(1240);
    centre.settle(ends);
    centre.release();
    expect(bar.hasAttribute('data-centred')).toBe(false);
    expect(bar.style.getPropertyValue('--titlebar-end')).toBe('');
  });
});
