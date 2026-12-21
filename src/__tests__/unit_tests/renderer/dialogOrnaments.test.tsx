/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a worn theme hangs on a dialog and on the window: beside the dialog,
 * which clips what is in it, tied to that dialog's own box, deaf to every
 * press; and nothing at all in the page with no theme that brings it.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import DialogFrame from 'renderer/components/DialogFrame';
import WindowOrnaments from 'renderer/ornaments/WindowOrnaments';
import drawThemeOrnaments from 'renderer/store/wornOrnaments';
import { packOf, themeFile } from '../../utils/lookPackKit';

const at = (place: string, more = {}) => ({
  place,
  picture: 'grain',
  width: 16,
  height: 16,
  ...more,
});

const wear = (...ornaments: unknown[]) =>
  act(() => drawThemeOrnaments(packOf(themeFile({ ornaments }))));

const ornamentsOn = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('.theme-ornament'));

const dialogs = () =>
  render(
    <>
      <DialogFrame title="One" titleId="one" icon={null}>
        first
      </DialogFrame>
      <DialogFrame title="Two" titleId="two" icon={null}>
        second
      </DialogFrame>
    </>,
  );

afterEach(() => {
  act(() => drawThemeOrnaments(undefined));
});

it('hangs nothing on a dialog with no theme, and the theme’s with one', () => {
  const { container } = dialogs();
  expect(ornamentsOn(container)).toHaveLength(0);
  wear(at('dialog-top', { lights: ['screw'] }), at('window-top'));
  const drawn = ornamentsOn(container);
  // One on each dialog, and the window's own on neither.
  expect(drawn.map((each) => each.dataset.place)).toEqual([
    'dialog-top',
    'dialog-top',
  ]);
  expect(drawn[0].querySelectorAll('.theme-ornament__light')).toHaveLength(1);
});

it('stands beside the dialog, never in it, and says nothing to a reader', () => {
  const { container } = dialogs();
  wear(at('dialog-top'));
  screen.getAllByRole('dialog').forEach((dialog) => {
    expect(ornamentsOn(dialog)).toHaveLength(0);
  });
  ornamentsOn(container).forEach((each) => {
    expect(each).toHaveAttribute('aria-hidden', 'true');
  });
});

it('leaves the window’s own string to a window with no outside', () => {
  const { container } = render(<WindowOrnaments />);
  wear(at('window-top'));
  expect(ornamentsOn(container)[0]).not.toHaveAttribute('data-yields');
  wear(at('window-top'), at('outside-top'));
  act(() => drawThemeOrnaments(undefined));
  wear(at('window-top'), at('outside-top'));
  expect(ornamentsOn(container)).toHaveLength(1);
  expect(ornamentsOn(container)[0]).toHaveAttribute('data-yields');
});
