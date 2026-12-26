/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ILookListing } from 'common/lookStore';
import * as player from 'renderer/themeShow/showPlayer';
import {
  addToShow,
  readShowAgain,
  setShowByHand,
  themeShow,
} from 'renderer/themeShow/showStore';
import ThemeShowAdd from 'renderer/themeShow/ThemeShowAdd';
import ThemeShowKey from 'renderer/themeShow/ThemeShowKey';
import ThemeShowList from 'renderer/themeShow/ThemeShowList';
import ThemeShowPanel from 'renderer/themeShow/ThemeShowPanel';
import { showLeftText, showTimeText } from 'renderer/themeShow/themeShowWords';
import * as before from 'renderer/themeShow/windowBefore';
import { I18nProvider } from 'renderer/utils/I18nContext';

/** What the show looks like to its owner: its key, its panel, its button. */

const mock: { listing: ILookListing[] } = { listing: [] };
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  listedLook: (id: string) => mock.listing.find((each) => each.id === id),
  ownedLookPack: () => undefined,
  useLookStore: () => ({
    known: true,
    listing: mock.listing,
    packs: [],
    newer: [],
    plusMember: false,
  }),
}));
jest.mock('renderer/store/lookFetch', () => ({
  ...jest.requireActual('renderer/store/lookFetch'),
  bringLook: jest.fn(),
}));
jest.mock('renderer/plus/GetPlusButton', () => ({
  __esModule: true,
  default: ({ label }: { label: string }) => (
    <button type="button">{label}</button>
  ),
}));

const look = (id: string, owned = true): ILookListing => ({
  id,
  kind: 'theme',
  version: 1,
  price: 3,
  names: { en: `The ${id}` },
  previews: [],
  parts: [],
  owned,
  onSale: true,
});
const add = (id: string) =>
  act(() => addToShow({ id, names: { en: `The ${id}` } }));
const show = async (what: React.ReactNode) => {
  await act(async () => {
    render(<I18nProvider>{what}</I18nProvider>);
  });
};
const rows = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((row) => row.querySelector('b')?.textContent);

beforeEach(() => {
  window.localStorage.clear();
  act(() => readShowAgain());
  mock.listing = ['cathedral', 'synthwave', 'jade'].map((id) => look(id));
});
afterEach(() => {
  act(() => player.pauseShow());
  cleanup();
});

describe('the key in the title bar', () => {
  // Ivan, 2026-12-22: "the show button has to be out always, so that people
  // know it is a feature".
  // And 2026-12-23: "on click, instead of play and pause, it needs to open the
  // dropdown".
  it('is always there, one button that opens the panel', async () => {
    await show(<ThemeShowKey />);
    await userEvent.click(screen.getByRole('button', { name: 'Theme show' }));
    expect(
      within(screen.getByRole('dialog', { name: 'Theme show' })).getByRole(
        'button',
        { name: 'Choose themes' },
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Theme show' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    add('cathedral');
    add('synthwave');
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'Theme show' }),
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Theme show' }));
    expect(
      screen.getByRole('button', { name: 'Play the theme show' }),
    ).toBeInTheDocument();
  });

  it('has the wait’s line once two themes can play, and not with one the account cannot wear', async () => {
    const line = () =>
      screen
        .getByRole('button', { name: 'Theme show' })
        .querySelector('.theme-show__line');
    mock.listing = [look('cathedral'), look('synthwave', false), look('jade')];
    await show(<ThemeShowKey />);
    add('cathedral');
    add('synthwave');
    expect(line()).toBeNull();
    add('jade');
    expect(line()).toBeInTheDocument();
  });

  it('opens the panel', async () => {
    await show(<ThemeShowKey />);
    add('cathedral');
    add('synthwave');
    await userEvent.click(screen.getByRole('button', { name: 'Theme show' }));
    expect(
      screen.getByRole('dialog', { name: 'Theme show' }),
    ).toBeInTheDocument();
  });
});

describe('the panel', () => {
  it('asks for themes while there are none, then for one more', async () => {
    await show(<ThemeShowPanel />);
    expect(screen.getByText('Your show is empty')).toBeInTheDocument();
    add('cathedral');
    expect(
      screen.getByText(
        'The cathedral is in. With another one, the show can start.',
      ),
    ).toBeInTheDocument();
  });

  it('lists the themes, moves one with the keys and takes one out', async () => {
    await show(<ThemeShowPanel />);
    ['cathedral', 'synthwave', 'jade'].forEach(add);
    expect(rows()).toEqual(['The cathedral', 'The synthwave', 'The jade']);
    screen.getByRole('button', { name: 'Move The jade' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(rows()).toEqual(['The cathedral', 'The jade', 'The synthwave']);
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Take The cathedral out of the show',
      }),
    );
    expect(rows()).toEqual(['The jade', 'The synthwave']);
  });

  it('goes to a theme that is pressed, and to none that waits for Plus', async () => {
    const jump = jest.spyOn(player, 'jumpInShow').mockImplementation(jest.fn());
    mock.listing = [look('cathedral'), look('jade'), look('synthwave', false)];
    await show(<ThemeShowPanel />);
    ['cathedral', 'jade', 'synthwave'].forEach(add);
    await userEvent.click(screen.getByRole('button', { name: 'The jade' }));
    expect(jump.mock.calls).toEqual([['jade']]);
    expect(
      screen.getByRole('button', { name: /^The synthwave/ }),
    ).toBeDisabled();
    jump.mockRestore();
  });

  it('offers the window back under the list, never over it', async () => {
    // Over it, the offer pushed the rows down as the first one was pressed,
    // and left another theme under the pointer.
    const kept = jest
      .spyOn(before, 'useWindowBefore')
      .mockReturnValue({} as before.IWindowBefore);
    await show(<ThemeShowPanel />);
    ['cathedral', 'jade'].forEach(add);
    const back = screen.getByRole('button', { name: 'Put mine back' });
    const placeFrom = (element: Element) =>
      element.compareDocumentPosition(back);
    expect(placeFrom(screen.getByRole('list'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(placeFrom(screen.getByRole('button', { name: 'Add themes' }))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    kept.mockRestore();
  });

  it('keeps a theme that needs Plus, marked, and offers Plus', async () => {
    mock.listing = [look('cathedral'), look('jade'), look('synthwave', false)];
    await show(<ThemeShowPanel />);
    ['cathedral', 'jade', 'synthwave'].forEach(add);
    expect(screen.getByText('With Plus')).toBeInTheDocument();
    expect(
      screen.getByText('Waiting for Plus: 1. The show goes on with the rest.'),
    ).toBeInTheDocument();
  });

  it('takes a number as it is typed and holds it to the least when left', async () => {
    await show(<ThemeShowPanel />);
    ['cathedral', 'synthwave'].forEach(add);
    const field = screen.getByRole('textbox', { name: /Change every/ });
    await userEvent.clear(field);
    await userEvent.type(field, '45');
    expect(themeShow().every).toBe(30);
    await userEvent.tab();
    expect(themeShow().every).toBe(45);
    await userEvent.clear(field);
    await userEvent.type(field, '3{Enter}');
    expect(themeShow().every).toBe(10);
    expect(field).toHaveValue('10');
  });

  it('says why it stopped for a theme put on by hand, and can take it in', async () => {
    await show(<ThemeShowPanel />);
    ['cathedral', 'synthwave'].forEach(add);
    act(() => setShowByHand('jade'));
    expect(
      screen.getByText(
        'The show is paused to leave you The jade. Press Play to go on.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add it' }));
    expect(themeShow().items.map(({ id }) => id)).toContain('jade');
  });
});

it('puts a theme in the show from its card and takes it out again', async () => {
  await show(<ThemeShowAdd look={look('cathedral')} place="card" />);
  const button = screen.getByRole('button', {
    name: 'The cathedral in your show',
  });
  expect(button).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(button);
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(button).toHaveTextContent('In your show');
  await userEvent.click(button);
  expect(themeShow().items).toEqual([]);
});

it('writes times in the language’s own words', () => {
  expect(showTimeText('es', { every: 1, unit: 'days' })).toBe('1 día');
  expect(showTimeText('ru', { every: 3, unit: 'days' })).toBe('3 дня');
  expect(showLeftText('en', 17_200)).toBe('0:18');
  expect(showLeftText('en', 754_000)).toBe('12:34');
  expect(showLeftText('en', 2.5 * 3_600_000)).toBe('3 hours');
  expect(showLeftText('en', 1.2 * 86_400_000)).toBe('2 days');
});

it('opens the list on the theme that is on, until a hand is on it', async () => {
  const ROW = 50;
  const SEEN = 200;
  const tall = (name: string, get: (this: HTMLElement) => number) =>
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get,
    });
  const kept = ['offsetTop', 'offsetHeight', 'clientHeight'].map(
    (name) =>
      [
        name,
        Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
      ] as const,
  );
  tall('offsetTop', function top(this: HTMLElement) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * ROW;
  });
  tall('offsetHeight', () => ROW);
  tall('clientHeight', () => SEEN);
  const names = Array.from({ length: 20 }, (_, at) => `theme-${at}`);
  names.forEach(add);
  await show(<ThemeShowList current="theme-12" />);
  const list = screen.getByRole('list');
  expect(list.scrollTop).toBe(12 * ROW - (SEEN - ROW) / 2);
  kept.forEach(([name, was]) => {
    if (was) {
      Object.defineProperty(HTMLElement.prototype, name, was);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  });
});
