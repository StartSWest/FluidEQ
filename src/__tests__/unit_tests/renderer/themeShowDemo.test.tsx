/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import TourLiveFigure from 'renderer/components/featureTour/TourLiveFigure';
import ThemeShowDrawing from 'renderer/help/live/themeShowFigure';
import { SHOW_LIST_KEY, SHOW_PLAY_KEY } from 'renderer/themeShow/showStore';

/**
 * The theme show to be tried in What's New (Ivan, 2026-12-25: "make like
 * small demo on theme switching inside the whats new", "and the show
 * feature"): everything on its panel works, on a show of its own.
 */

const figure = () => {
  const { container } = render(<ThemeShowDrawing />);
  const one = (selector: string): HTMLElement => {
    const found = container.querySelector<HTMLElement>(selector);
    if (!found) {
      throw new Error(`no ${selector}`);
    }
    return found;
  };
  return {
    container,
    one,
    on: () => one('.theme-show-row[aria-current] b').textContent,
    rows: () =>
      [...container.querySelectorAll('.theme-show-row b')].map(
        (name) => name.textContent,
      ),
    wait: () => one('.theme-show-stage__line > span'),
    edge: () =>
      container.querySelector<HTMLElement>('.theme-show-figure__edge'),
  };
};

describe('the theme show, tried in What’s New', () => {
  it('goes to the next theme when its line has run out, and on no other animation', () => {
    const demo = figure();
    const [first, second, third] = demo.rows();
    expect(demo.on()).toBe(first);
    expect(demo.edge()).toBeNull();

    fireEvent.animationEnd(demo.wait());
    expect(demo.on()).toBe(second);
    const edge = demo.edge();
    expect(edge).not.toBeNull();
    if (edge) {
      // The sweep's own end is not the wait's.
      fireEvent.animationEnd(edge);
    }
    expect(demo.on()).toBe(second);

    fireEvent.animationEnd(demo.wait());
    expect(demo.on()).toBe(third);
  });

  it('sweeps on from one side, and back from the other', () => {
    const demo = figure();
    const names = demo.rows();
    fireEvent.click(screen.getByRole('button', { name: 'Next theme' }));
    expect(demo.on()).toBe(names[1]);
    expect(demo.edge()?.style.getPropertyValue('--slide-from')).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Previous theme' }));
    expect(demo.on()).toBe(names[0]);
    expect(demo.edge()?.style.getPropertyValue('--slide-from')).toBe('-1');
  });

  it('goes straight to a theme that is pressed, and leaves one when it is taken out', () => {
    const demo = figure();
    const names = demo.rows();
    const fifth = names[4] ?? '';
    fireEvent.click(screen.getByText(fifth));
    expect(demo.on()).toBe(fifth);
    fireEvent.click(
      screen.getByRole('button', { name: `Take ${fifth} out of the show` }),
    );
    expect(demo.rows()).toEqual(names.filter((name) => name !== fifth));
    expect(demo.on()).toBe(names[5]);
  });

  it('keeps two themes at the least, or there would be nothing to change to', () => {
    const demo = figure();
    for (let left = demo.rows().length; left > 0; left -= 1) {
      const row = demo.one('.theme-show-row');
      fireEvent.click(within(row).getByRole('button', { name: /^Take / }));
    }
    expect(demo.rows()).toHaveLength(2);
    expect(demo.rows()).toContain(demo.on());
  });

  it('stands while it is paused, and touches no show of the person’s', () => {
    const demo = figure();
    expect(demo.one('.theme-show-figure')).toHaveClass('is-playing');
    fireEvent.click(
      screen.getByRole('button', { name: 'Pause the theme show' }),
    );
    expect(demo.one('.theme-show-figure')).not.toHaveClass('is-playing');
    fireEvent.click(screen.getByRole('radio', { name: 'Shuffle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next theme' }));
    expect(window.localStorage.getItem(SHOW_LIST_KEY)).toBeNull();
    expect(window.localStorage.getItem(SHOW_PLAY_KEY)).toBeNull();
  });
});

describe('a figure of What’s New', () => {
  const Drawing = () => <button type="button">A key</button>;

  it('is a picture nobody can press, unless it is named to be tried', () => {
    const { container, rerender } = render(
      <TourLiveFigure Drawing={Drawing} width={100} height={50} />,
    );
    const frame = () => container.querySelector('.tour-live__frame');
    expect(frame()).toHaveAttribute('inert');
    expect(frame()).toHaveAttribute('aria-hidden', 'true');
    rerender(
      <TourLiveFigure
        Drawing={Drawing}
        width={100}
        height={50}
        tryName="Theme show"
      />,
    );
    expect(frame()).not.toHaveAttribute('inert');
    expect(frame()).not.toHaveAttribute('aria-hidden');
    expect(frame()).toHaveAttribute('aria-label', 'Theme show');
  });
});
