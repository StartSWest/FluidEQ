/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * "Out of sight" in the main menu (`OutOfSightRow.tsx`,
 * `OutOfSightDialog.tsx`): the row that opens the panel, the panel's three
 * rows, and each player's choice shown as it is kept and changed from there.
 * The menu holds the panel (`ActionsMenu.tsx`); here a stand-in for it does.
 */

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import OutOfSightDialog from 'renderer/components/OutOfSightDialog';
import OutOfSightRow from 'renderer/components/OutOfSightRow';
import {
  OUT_OF_SIGHT_KEY,
  readOutOfSight,
  setOutOfSight,
} from 'renderer/utils/outOfSight';
import { SETTING_STEMS } from 'renderer/utils/settingsReset';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

/** The row and its panel, held as the menu holds them. */
const Menu = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <OutOfSightRow onOpen={() => setIsOpen(true)} />
      {isOpen && <OutOfSightDialog onClose={() => setIsOpen(false)} />}
    </>
  );
};

const open = () => {
  render(<Menu />);
  fireEvent.click(screen.getByRole('button', { name: 'outOfSight.menu' }));
  return screen.getByRole('dialog');
};
/** Which answer each player's row shows as chosen. */
const chosenIn = (dialog: HTMLElement, player: string) =>
  within(within(dialog).getByRole('group', { name: player }))
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);

beforeEach(() => {
  act(() => {
    setOutOfSight('video', 'ask');
    setOutOfSight('karaoke', 'ask');
  });
});

it('is one row in the menu, and opens its panel', () => {
  render(<Menu />);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'outOfSight.menu' }));
  expect(screen.getByRole('dialog')).toBeTruthy();
});

it('says first what always plays, with nothing there to switch', () => {
  const dialog = open();
  expect(within(dialog).getByText('outOfSight.system.name')).toBeTruthy();
  expect(within(dialog).getByText('outOfSight.always')).toBeTruthy();
  // Two players to choose for, three answers each, and no seventh key for it.
  expect(within(dialog).getAllByRole('group')).toHaveLength(2);
  expect(
    within(dialog)
      .getAllByRole('group')
      .flatMap((group) => within(group).getAllByRole('button')),
  ).toHaveLength(6);
});

it('names each player by its own tab and shows what was chosen for it', () => {
  act(() => setOutOfSight('karaoke', 'free'));
  const dialog = open();
  expect(chosenIn(dialog, 'tabs.media')).toEqual(['outOfSight.ask']);
  expect(chosenIn(dialog, 'tabs.karaoke')).toEqual(['outOfSight.free']);
});

it('changes one player’s choice and leaves the other’s', () => {
  const dialog = open();
  fireEvent.click(
    within(within(dialog).getByRole('group', { name: 'tabs.media' })).getByRole(
      'button',
      { name: 'outOfSight.keep' },
    ),
  );
  expect(readOutOfSight()).toEqual({ video: 'keep', karaoke: 'ask' });
  expect(chosenIn(dialog, 'tabs.media')).toEqual(['outOfSight.keep']);
  expect(chosenIn(dialog, 'tabs.karaoke')).toEqual(['outOfSight.ask']);
  // Kept for the next launch, under the name Reset all settings forgets.
  expect(
    JSON.parse(window.localStorage.getItem(OUT_OF_SIGHT_KEY) ?? '{}'),
  ).toEqual({
    video: 'keep',
    karaoke: 'ask',
  });
  expect(SETTING_STEMS).toContain(OUT_OF_SIGHT_KEY);
});

it('closes on Escape and on a press beside it, and its row stays', () => {
  open();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'outOfSight.menu' }));
  const backdrop = screen.getByRole('dialog').parentElement as HTMLElement;
  fireEvent.click(backdrop);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'outOfSight.menu' })).toBeTruthy();
});
