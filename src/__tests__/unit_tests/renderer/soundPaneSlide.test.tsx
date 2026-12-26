/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

 * The sound panel and the page change places as two pictures, the window laid
 * out once and before either moves (Ivan, 2026-12-25: "when opening it draws
 * transparent on top", "I don't like the repaint glitch when it closes").
 */

import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { areLayoutsHeld } from 'renderer/utils/layoutHold';
import {
  resetSoundPaneForTesting,
  setSoundPaneFolded,
  slideSoundPane,
  useSoundPaneFolded,
  useSoundPaneSlide,
} from 'renderer/utils/soundPane';

let seen: { folded: boolean; sliding: boolean }[] = [];
const Shell = () => {
  const panel = useRef<HTMLDivElement>(null);
  const folded = useSoundPaneFolded();
  const sliding = useSoundPaneSlide(panel, !folded, false);
  seen.push({ folded, sliding });
  return (
    <>
      <div className="center-workspace" />
      <div className="right-content__panel" ref={panel} />
      <p>{folded ? 'folded' : 'open'}</p>
    </>
  );
};

interface IPicture {
  types: string[];
  finish: () => void;
}
let pictures: IPicture[] = [];
const root = document.documentElement;
const said = (name: string) => root.style.getPropertyValue(name);

/** The browser's part: the change made at once, and the end when told. */
const giveTransitions = () =>
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: ({ update, types }: { update: () => void; types: string[] }) => {
      update();
      let finish: () => void = () => undefined;
      const finished = new Promise<void>((resolve) => {
        finish = resolve;
      });
      pictures.push({ types, finish });
      return { ready: Promise.resolve(), finished };
    },
  });

beforeEach(() => {
  window.localStorage.clear();
  resetSoundPaneForTesting();
  seen = [];
  pictures = [];
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: false }),
  });
  // The page has the panel's width more once it is folded, and the panel's
  // left edge goes with it.
  jest
    .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
    .mockImplementation(() => (screen.queryByText('folded') ? 1_600 : 1_200));
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(
      () => ({ left: screen.queryByText('folded') ? 1_700 : 1_300 }) as DOMRect,
    );
});
afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  jest.restoreAllMocks();
});

describe('the sound panel folded by its button', () => {
  it('has the window laid out as it will stand, and says how far each picture goes', async () => {
    giveTransitions();
    render(<Shell />);
    act(() => slideSoundPane(true));
    expect(screen.queryByText('folded')).not.toBeNull();
    expect(pictures[0].types).toEqual(['sound-pane', 'sound-pane-fold']);
    expect(said('--sound-pane-page-was')).toBe('0.75');
    expect(said('--sound-pane-travel')).toBe('400px');
    // Moved by the pictures: never by its own slide as well, and nothing is
    // kept from being drawn meanwhile.
    expect(seen.some(({ sliding }) => sliding)).toBe(false);
    expect(areLayoutsHeld()).toBe(false);

    await act(async () => pictures[0].finish());
    expect(said('--sound-pane-page-was')).toBe('');
    expect(said('--sound-pane-travel')).toBe('');

    act(() => slideSoundPane(false));
    expect(pictures[1].types).toEqual(['sound-pane', 'sound-pane-unfold']);
    expect(screen.queryByText('open')).not.toBeNull();
  });

  it('folds with no picture where none can be taken: over a film, or a browser without them', () => {
    render(<Shell />);
    act(() => slideSoundPane(true));
    expect(screen.queryByText('folded')).not.toBeNull();

    giveTransitions();
    const film = document.createElement('webview');
    document.body.append(film);
    act(() => slideSoundPane(false));
    film.remove();
    expect(pictures).toHaveLength(0);
    expect(screen.queryByText('open')).not.toBeNull();
  });

  // The control: folded without the pictures it is the panel's style that
  // moves, as it was.
  it('slides by its own style when the pictures are not asked for', () => {
    giveTransitions();
    render(<Shell />);
    act(() => setSoundPaneFolded(true));
    expect(seen.some(({ sliding }) => sliding)).toBe(true);
    expect(pictures).toHaveLength(0);
  });
});
