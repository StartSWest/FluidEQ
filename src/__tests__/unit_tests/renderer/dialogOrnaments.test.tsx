/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a worn theme hangs on a dialog and on the window: beside the dialog,
 * which clips what is in it, tied to that dialog's own box, deaf to every
 * press; and nothing at all in the page with no theme that brings it.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import CompactFrame from 'renderer/components/CompactFrame';
import DialogFrame from 'renderer/components/DialogFrame';
import GraphOrnaments from 'renderer/ornaments/GraphOrnaments';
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
  wear(at('dialog-top'), at('window-top'));
  const drawn = ornamentsOn(container);
  // One on each dialog, and the window's own on neither.
  expect(drawn.map((each) => each.dataset.place)).toEqual([
    'dialog-top',
    'dialog-top',
  ]);
});

// Ivan, 2026-12-25: off every window, "los lights feos esos".
it('hangs no lights on a dialog, whichever theme brings them, and still on the graph', () => {
  const { container } = dialogs();
  const graph = render(<GraphOrnaments />);
  wear(
    at('dialog-top', { lights: ['screw'] }),
    at('dialog-foot'),
    at('graph-top', { lights: ['screw'] }),
  );
  expect(ornamentsOn(container).map((each) => each.dataset.place)).toEqual([
    'dialog-foot',
    'dialog-foot',
  ]);
  expect(
    graph.container.querySelectorAll('.theme-ornament__light'),
  ).toHaveLength(1);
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

// Ivan, 2026-12-21: the lights go on "todas las modals". The small questions
// are drawn by another frame, which the notices share.
it('hangs on a question too, and never on a notice', () => {
  const { container } = render(
    <>
      <CompactFrame title="Empty EQ?" titleId="ask" icon={null} />
      <CompactFrame
        title="News"
        titleId="news"
        icon={null}
        role="status"
        aria-modal={undefined}
      />
      <CompactFrame
        title="More news"
        titleId="more"
        icon={null}
        role="dialog"
        aria-modal="false"
      />
    </>,
  );
  wear(at('dialog-top'));
  expect(ornamentsOn(container)).toHaveLength(1);
  expect(screen.getByRole('alertdialog').nextElementSibling).toHaveClass(
    'theme-ornament',
  );
});

// The card of a look just worn never said it was none, and was hung with
// Christmas lights wider than itself (Ivan, 2026-12-25).
it('takes a card for a notice by its role, though it does not say it is not modal', () => {
  const { container } = render(
    <CompactFrame
      title="You are wearing Arcade"
      titleId="worn"
      icon={null}
      role="status"
    />,
  );
  wear(at('dialog-top'));
  expect(ornamentsOn(container)).toHaveLength(0);
  expect(screen.getByRole('status')).not.toHaveAttribute('aria-modal');
});

it('hangs what goes on the graph there, and nowhere else', () => {
  const graph = render(<GraphOrnaments />);
  const bar = render(<WindowOrnaments />);
  wear(at('graph-top'));
  expect(ornamentsOn(graph.container)).toHaveLength(1);
  expect(ornamentsOn(bar.container)).toHaveLength(0);
});
