/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's columns sized by hand (Ivan, 2026-12-25: "add column
 * resizes to those processes"): a drag changes its own column and nothing
 * else, never under what its widest figure needs, and the next opening finds
 * it as it was left.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import ProcessesTable from '../../../renderer/components/ProcessesTable';
import { isSettingKey } from '../../../renderer/utils/settingsReset';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, string>) =>
      params ? `${key}(${Object.values(params).join(',')})` : key,
  }),
}));

const KEY = 'fluideq.processes.columnWidths';
/** What each column stands at with nobody's hand on it; the rest take 80. */
const OWN: Record<string, number> = { who: 340.5, memory: 86 };
const ROOM = 60;

beforeEach(() => {
  window.localStorage.clear();
  Element.prototype.setPointerCapture = jest.fn();
  Element.prototype.releasePointerCapture = jest.fn();
  // The page is not laid out here: each head is as wide as it is told to be,
  // or its own width, and what it makes room for is 60.
  jest
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockImplementation(function measured(this: Element) {
      const { column = '' } = (this as HTMLElement).dataset;
      const told = Number.parseFloat((this as HTMLElement).style.width);
      const width = this.classList.contains('processes__own')
        ? ROOM
        : told || (OWN[column] ?? 80);
      return { left: 0, right: width, width } as DOMRect;
    });
});
afterEach(() => {
  jest.restoreAllMocks();
});

const open = () => render(<ProcessesTable places={[]} total={{}} />);
const head = (column: string) =>
  screen.getByRole('columnheader', { name: `app.processes.${column}` });
const line = (column: string) =>
  screen.getByRole('separator', {
    name: `app.processes.resize(app.processes.${column})`,
  });
const widthsOnScreen = () =>
  Object.fromEntries(
    screen
      .getAllByRole<HTMLElement>('columnheader')
      .filter(({ style }) => style.width !== '')
      .map(({ dataset, style }) => [dataset.column, style.width]),
  );
const kept = () => JSON.parse(window.localStorage.getItem(KEY) ?? 'null');

/** The test's document has no pointer event that says where the pointer is. */
const point = (
  column: string,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  at = 0,
) =>
  fireEvent(
    line(column),
    new MouseEvent(type, { bubbles: true, button: 0, clientX: 500 + at }),
  );

/** A hand that takes a line, moves it `by` each of these and lets go. */
const dragLine = (column: string, by: number[]) => {
  point(column, 'pointerdown');
  by.forEach((at) => point(column, 'pointermove', at));
  point(column, 'pointerup');
};

it('sizes its own column, the name standing where it stood', () => {
  open();
  expect(widthsOnScreen()).toEqual({});
  point('memory', 'pointerdown');
  point('memory', 'pointermove', 20);
  // At each step of the hand, and kept only once it lets go.
  expect(widthsOnScreen()).toEqual({ who: '340.5px', memory: '106px' });
  expect(kept()).toBeNull();
  point('memory', 'pointermove', 40);
  point('memory', 'pointerup');
  expect(widthsOnScreen()).toEqual({ who: '340.5px', memory: '126px' });
  expect(kept()).toEqual({ who: 340.5, memory: 126 });
});

it('never goes under what the widest figure needs', () => {
  open();
  dragLine('memory', [-200]);
  expect(widthsOnScreen().memory).toBe(`${ROOM}px`);
  // The name's least is one it can be read in.
  dragLine('process', [-1000]);
  expect(widthsOnScreen().who).toBe('220px');
});

it('is found as it was left, and forgotten with every other setting', () => {
  const first = open();
  dragLine('memory', [40]);
  first.unmount();
  open();
  expect(widthsOnScreen()).toEqual({ who: '340.5px', memory: '126px' });
  expect(isSettingKey(KEY)).toBe(true);
});

it('goes back to its own width on a double click, and no other with it', () => {
  open();
  dragLine('memory', [40]);
  dragLine('io', [20]);
  fireEvent.doubleClick(line('memory'));
  expect(widthsOnScreen()).toEqual({ who: '340.5px', io: '100px' });
  expect(kept()).toEqual({ who: 340.5, io: 100 });
});

it('is moved and kept by the arrow keys', () => {
  open();
  fireEvent.keyDown(line('cpu'), { key: 'ArrowRight' });
  expect(kept()).toEqual({ who: 340.5, cpu: 104 });
  fireEvent.keyDown(line('cpu'), { key: 'ArrowLeft' });
  expect(kept()).toEqual({ who: 340.5, cpu: 80 });
});

it('sizes nothing for a press that does not move', () => {
  open();
  dragLine('memory', [0]);
  expect(widthsOnScreen()).toEqual({});
  expect(kept()).toBeNull();
  // The control: taken out and put back is a size of its own.
  dragLine('memory', [10, 0]);
  expect(kept()).toEqual({ who: 340.5, memory: 86 });
});

it.each([
  ['nothing it knows', '{"colour":120}', {}],
  ['a width no column has', '{"memory":-5,"cpu":99999,"io":"90"}', {}],
  ['not even a list', '7', {}],
  ['the control: a width', '{"memory":120}', { memory: '120px' }],
])('opens with %s kept', (_what, stored, shown) => {
  window.localStorage.setItem(KEY, stored);
  open();
  expect(widthsOnScreen()).toEqual(shown);
  expect(head('memory')).toBeInTheDocument();
});
