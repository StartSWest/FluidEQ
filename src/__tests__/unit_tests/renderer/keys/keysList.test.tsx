/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import HelpMenu from 'renderer/help/HelpMenu';
import KeysListPage from 'renderer/keys/keysListPage';
import { I18nProvider } from 'renderer/utils/I18nContext';
import { pressesOf } from '../../../utils/letterPresses';

/**
 * The list of every key, opened as it is in the app: by the Help menu that is
 * always mounted, on Ctrl+K or from its own row. What matters most is what
 * does NOT happen: a key pressed to ask what it does must not do it.
 */

// The first case draws the whole list, every shortcut there is with its keys:
// past Jest's five seconds beside a machine's other work.
jest.setTimeout(30_000);

// jsdom has no native dialog and no scrolling.
const shims = {
  showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  },
  close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  },
};
const scrolled = jest.fn();
beforeAll(async () => {
  Object.entries(shims).forEach(([name, value]) =>
    Object.defineProperty(HTMLDialogElement.prototype, name, {
      configurable: true,
      value,
    }),
  );
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value(this: HTMLElement) {
      scrolled(this.id);
    },
  });
  await KeysListPage.preload();
});
afterAll(() => {
  Object.keys(shims).forEach((name) =>
    Reflect.deleteProperty(HTMLDialogElement.prototype, name),
  );
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
});

const readEngineKey = jest.fn(async () => '');
const bridge = Object.getOwnPropertyDescriptor(window, 'electron');
beforeEach(() => {
  scrolled.mockClear();
  readEngineKey.mockResolvedValue('');
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      platform: 'win32',
      ipcRenderer: {
        readEngineKey,
        setAppLocale: async () => undefined,
        sendMessage: () => undefined,
        on: () => () => undefined,
        once: () => undefined,
      },
    },
  });
});
afterEach(() => {
  if (bridge) {
    Object.defineProperty(window, 'electron', bridge);
  } else {
    Reflect.deleteProperty(window, 'electron');
  }
});

const nothing = () => undefined;
const showHelp = () =>
  render(
    <I18nProvider>
      <HelpMenu
        onTour={nothing}
        onReleaseNotes={nothing}
        onTroubleshoot={nothing}
        onReport={nothing}
        onForum={nothing}
        onSupport={nothing}
        onAbout={nothing}
        forumOpen={false}
        tab="eq"
        showsGraph
      />
    </I18nProvider>,
  );

const CTRL_K = { key: 'k', code: 'KeyK', ctrlKey: true };
const openList = async () => {
  showHelp();
  fireEvent.keyDown(document.body, CTRL_K);
  const list = await screen.findByRole('dialog', { name: 'Keys' });
  // The on/off key has been read from main.
  await waitFor(() =>
    expect(within(list).getByText('Choose a key')).not.toHaveClass(
      'is-waiting',
    ),
  );
  return list;
};
const search = () => screen.getByRole('searchbox');
const readout = (list: HTMLElement) =>
  list.querySelector('.keys-readout')?.textContent;
const told = (list: HTMLElement) =>
  Array.from(list.querySelectorAll('.keys-row.is-told')).map(({ id }) => id);

it('opens on Ctrl+K and from the Help menu, and closes on Escape', async () => {
  const list = await openList();
  expect(search()).toHaveFocus();
  expect(within(list).getAllByText('Where you are').length).toBeGreaterThan(1);
  fireEvent.keyDown(search(), { key: 'Escape', code: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /^Help/ }));
  const row = screen.getByRole('menuitem', { name: /^Keys/ });
  expect(row).toHaveTextContent('Ctrl K');
  expect(
    screen.getByRole('menuitem', { name: /^User guide/ }),
  ).toHaveTextContent('F1');
  fireEvent.click(row);
  expect(await screen.findByRole('dialog', { name: 'Keys' })).toBeVisible();
});

it('does not come up showing Ctrl’s keys while the Ctrl of Ctrl+K is let go', async () => {
  const list = await openList();
  fireEvent.keyUp(search(), CTRL_K);
  expect(readout(list)).toMatch(/^Lit: the keys that work here/);
  fireEvent.keyUp(search(), { key: 'Control', code: 'ControlLeft' });
  expect(readout(list)).toMatch(/^Lit: the keys that work here/);
});

it('says what a key does without doing it', async () => {
  const heard = jest.fn();
  // The app's own shortcuts listen on the window, some on the way down.
  window.addEventListener('keydown', heard);
  window.addEventListener('keydown', heard, true);
  const list = await openList();
  heard.mockClear();
  fireEvent.keyDown(search(), { key: 'w', code: 'KeyW', ctrlKey: true });
  expect(told(list)).toContain('keys-row-keys.graph.contents');
  expect(readout(list)).toContain('Change what it shows');
  expect(scrolled).toHaveBeenLastCalledWith('keys-row-keys.graph.contents');
  expect(heard).not.toHaveBeenCalled();

  // The guide's key is asked about too, and the guide stays shut.
  fireEvent.keyDown(search(), { key: 'F1', code: 'F1' });
  expect(told(list)).toEqual(['keys-row-keys.all.guide']);
  expect(screen.getAllByRole('dialog')).toHaveLength(1);

  // Shut, the window's shortcuts hear the keyboard again.
  fireEvent.keyDown(search(), { key: 'Escape', code: 'Escape' });
  heard.mockClear();
  fireEvent.keyDown(document.body, { key: 'w', code: 'KeyW', ctrlKey: true });
  expect(heard).toHaveBeenCalledTimes(2);
  window.removeEventListener('keydown', heard);
  window.removeEventListener('keydown', heard, true);
});

it('shows what goes with a key for as long as it is held', async () => {
  const list = await openList();
  const rowOf = (id: string) => list.querySelector(`[id="keys-row-${id}"]`);
  fireEvent.keyDown(search(), {
    key: 'Control',
    code: 'ControlLeft',
    ctrlKey: true,
  });
  expect(readout(list)).toContain('the keys that go with Ctrl');
  expect(rowOf('keys.graph.next')).toHaveClass('is-away');
  expect(rowOf('keys.graph.grid')).not.toHaveClass('is-away');
  fireEvent.keyUp(search(), { key: 'Control', code: 'ControlLeft' });
  expect(list.querySelector('.is-away')).toBeNull();

  // On the drawn keyboard a press holds it, until the next.
  const board = within(screen.getByRole('group', { name: 'Keyboard' }));
  fireEvent.click(board.getAllByText('Shift')[0]);
  expect(readout(list)).toContain('the keys that go with Shift');
  fireEvent.click(board.getAllByText('Shift')[0]);
  expect(readout(list)).toMatch(/^Lit: the keys that work here/);
});

it('searches as it is typed in, and Escape clears before it closes', async () => {
  const list = await openList();
  const all = list.querySelectorAll('.keys-row').length;
  fireEvent.change(search(), { target: { value: 'grid' } });
  expect(list.querySelectorAll('.keys-row').length).toBeLessThan(all);
  expect(readout(list)).toMatch(/^\d+ actions/);
  // A letter, a paste and an arrow are the field's.
  [
    { key: 'g', code: 'KeyG' },
    { key: 'v', code: 'KeyV', ctrlKey: true },
    { key: 'ArrowLeft', code: 'ArrowLeft' },
  ].forEach((press) => expect(fireEvent.keyDown(search(), press)).toBe(true));
  // Whatever alphabet the keyboard types: with Russian active Ctrl+V said
  // what the Karaoke Maker does with it, and pasted nothing.
  pressesOf('v')
    .filter(({ isIt }) => isIt)
    .forEach(({ layout, key, code }) => {
      expect([
        layout,
        fireEvent.keyDown(search(), { key, code, ctrlKey: true }),
      ]).toEqual([layout, true]);
    });
  expect(search()).toHaveValue('grid');

  fireEvent.change(search(), { target: { value: 'no such thing' } });
  expect(within(list).getByText(/No key does that/)).toBeVisible();
  fireEvent.keyDown(search(), { key: 'Escape', code: 'Escape' });
  expect(search()).toHaveValue('');
  expect(list.querySelectorAll('.keys-row')).toHaveLength(all);
  fireEvent.keyDown(search(), { key: 'Escape', code: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('keeps a key’s answer when the list scrolls under a resting pointer', async () => {
  const list = await openList();
  const rows = list.querySelector('.keys-list__rows') as HTMLElement;
  const row = (id: string) =>
    list.querySelector(`[id="keys-row-${id}"]`) as HTMLElement;
  fireEvent.pointerMove(row('keys.graph.grid'));
  expect(told(list)).toEqual(['keys-row-keys.graph.grid']);
  fireEvent.pointerLeave(rows);
  expect(told(list)).toEqual([]);

  fireEvent.keyDown(search(), { key: 'F1', code: 'F1' });
  // Another row comes to be under the pointer, which has not moved.
  fireEvent.pointerEnter(row('keys.bands.none'));
  fireEvent.pointerLeave(rows);
  expect(told(list)).toEqual(['keys-row-keys.all.guide']);
  // Moved again, it points as before.
  fireEvent.pointerMove(row('keys.graph.grid'));
  expect(told(list)).toEqual(['keys-row-keys.graph.grid']);
});

it('leaves a button its own keys', async () => {
  const list = await openList();
  const place = within(list).getByRole('button', { name: /^Library/ });
  place.focus();
  expect(fireEvent.keyDown(place, { key: 'Enter', code: 'Enter' })).toBe(true);
  expect(fireEvent.keyDown(place, { key: ' ', code: 'Space' })).toBe(true);
  expect(told(list)).toEqual([]);
  fireEvent.click(place);
  expect(scrolled).toHaveBeenLastCalledWith('keys-place-library');
});

it('offers to pick the on/off key, and shows the one picked', async () => {
  const list = await openList();
  fireEvent.click(within(list).getByText('Choose a key'));
  // In the list's place: a dialog on the page is under a native one.
  expect(screen.queryByRole('dialog', { name: 'Keys' })).toBeNull();
  expect(
    await screen.findByRole('alertdialog', { name: 'On/off key' }),
  ).toBeVisible();
});

it('writes the on/off key its owner has', async () => {
  readEngineKey.mockResolvedValue('Control+Shift+F9');
  showHelp();
  fireEvent.keyDown(document.body, CTRL_K);
  const list = await screen.findByRole('dialog', { name: 'Keys' });
  await waitFor(() =>
    expect(
      list.querySelector('[id="keys-row-keys.all.engine"]'),
    ).toHaveTextContent('CtrlShiftF9'),
  );
  expect(within(list).queryByText('Choose a key')).toBeNull();
});

it('opens where the keyboard types no K, and never on another Ctrl', async () => {
  showHelp();
  await act(async () => {
    fireEvent.keyDown(document.body, { ...CTRL_K, shiftKey: true });
    fireEvent.keyDown(document.body, { ...CTRL_K, altKey: true });
    // A Dvorak keyboard has its T there.
    fireEvent.keyDown(document.body, { ...CTRL_K, key: 't' });
  });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.keyDown(document.body, { ...CTRL_K, key: 'л' });
  expect(await screen.findByRole('dialog', { name: 'Keys' })).toBeVisible();
});
