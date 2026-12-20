/**
 * @jest-environment jsdom
 *
 * Featured's window themes in Plus as a cover flow, for somebody without Plus
 * (Ivan, 2026-12-16: "A converflow"): the front theme moves by the arrows, the
 * arrow keys, a press on a theme at the side or a dot, and by itself only on
 * the end of its dot's fill, held while someone is on the flow.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import ThemesCoverFlow, { flowDistance } from 'renderer/store/ThemesCoverFlow';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));

const theme = (id: string): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [{ sha12: 'aaaaaaaaaaaa', width: 1920, height: 1080 }],
  parts: ['colours'],
  owned: false,
  onSale: true,
});
const THEMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(theme);

afterEach(cleanup);

const front = () =>
  document
    .querySelector('.themes-flow__card[aria-current="true"]')
    ?.getAttribute('aria-label');

/** The front dot's fill ends, as its animation would. */
const fillEnds = () => {
  const wait = document.querySelector('.themes-flow__wait');
  if (!wait) {
    throw new Error('no fill');
  }
  const event = new Event('animationend', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: 'themes-flow-wait' });
  act(() => {
    wait.dispatchEvent(event);
  });
};

describe('where a theme stands', () => {
  it('is the shorter way round the ring', () => {
    expect(flowDistance(0, 0, 10)).toBe(0);
    expect(flowDistance(1, 0, 10)).toBe(1);
    expect(flowDistance(9, 0, 10)).toBe(-1);
    expect(flowDistance(0, 9, 10)).toBe(1);
    expect(flowDistance(5, 0, 10)).toBe(5);
    expect(flowDistance(6, 0, 10)).toBe(-4);
  });
});

describe('the flow', () => {
  it('starts on the first theme, and the arrows step both ways round', () => {
    render(<ThemesCoverFlow themes={THEMES} onOpen={jest.fn()} />);
    expect(front()).toBe('a');
    fireEvent.click(
      screen.getByRole('button', { name: 'lookStore.band.next' }),
    );
    expect(front()).toBe('b');
    fireEvent.click(
      screen.getByRole('button', { name: 'lookStore.band.previous' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'lookStore.band.previous' }),
    );
    expect(front()).toBe('j');
  });

  it('moves by the arrow keys while focus is in it', () => {
    render(<ThemesCoverFlow themes={THEMES} onOpen={jest.fn()} />);
    const flow = document.querySelector('.themes-flow');
    if (!flow) {
      throw new Error('no flow');
    }
    fireEvent.keyDown(flow, { key: 'ArrowRight' });
    fireEvent.keyDown(flow, { key: 'ArrowRight' });
    expect(front()).toBe('c');
    fireEvent.keyDown(flow, { key: 'ArrowLeft' });
    expect(front()).toBe('b');
  });

  it('turns by itself only when the front dot fills, never on its own clock', () => {
    render(<ThemesCoverFlow themes={THEMES} onOpen={jest.fn()} />);
    expect(front()).toBe('a');
    fillEnds();
    expect(front()).toBe('b');
    fillEnds();
    expect(front()).toBe('c');
  });

  it('holds while someone is on it: the fill is told to wait', () => {
    render(<ThemesCoverFlow themes={THEMES} onOpen={jest.fn()} />);
    const flow = document.querySelector('.themes-flow');
    if (!flow) {
      throw new Error('no flow');
    }
    fireEvent.pointerEnter(flow);
    expect(flow).toHaveClass('is-held');
    fireEvent.pointerLeave(flow);
    expect(flow).not.toHaveClass('is-held');
  });

  it('a dot or a side theme comes to the front; only the front one opens', () => {
    const onOpen = jest.fn();
    render(<ThemesCoverFlow themes={THEMES} onOpen={onOpen} />);
    const dots = document.querySelectorAll('.themes-flow__dot');
    fireEvent.click(dots[4]);
    expect(front()).toBe('e');
    fireEvent.click(screen.getByRole('button', { name: 'f' }));
    expect(front()).toBe('f');
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'f' }));
    expect(onOpen).toHaveBeenCalledWith('f');
  });

  it('shows four either side of the front; the others are put away', () => {
    render(<ThemesCoverFlow themes={THEMES} onOpen={jest.fn()} />);
    // 'a' in front: b..e to its right, g..j to its left, 'f' (five away) hidden.
    const hidden = [
      ...document.querySelectorAll('.themes-flow__card[aria-hidden="true"]'),
    ].map((card) => card.getAttribute('aria-label'));
    expect(hidden).toEqual(['f']);
  });
});
