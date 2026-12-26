/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A row of the Processes list, once shown, stands where it was until the list
 * closes: processes start and end all the time, and drawn straight from each
 * answer every row under one that came or went jumped by its height.
 */

import type { IAppProcess } from '../../../main/ipc/processes';
import { keepPlaces } from '../../../renderer/utils/processPlaces';

const process = (
  pid: number,
  role: IAppProcess['role'],
  detail?: string,
): IAppProcess => ({ pid, role, ...(detail ? { detail } : {}) });

const WINDOW = process(1, 'window');
const VOLUME = process(2, 'volume');
const NETWORK = process(3, 'network');

/** What stands where, an ended one in brackets. */
const standing = (places: ReturnType<typeof keepPlaces>) =>
  places.map(({ row, hasEnded }) => (hasEnded ? `(${row.pid})` : `${row.pid}`));

it('keeps the first answer’s own order', () => {
  expect(standing(keepPlaces([], [WINDOW, VOLUME, NETWORK]))).toEqual([
    '1',
    '2',
    '3',
  ]);
});

it('keeps the place of a process that ended, and the element drawn in it', () => {
  const first = keepPlaces([], [WINDOW, VOLUME, NETWORK]);
  const after = keepPlaces(first, [WINDOW, NETWORK]);
  expect(standing(after)).toEqual(['1', '(2)', '3']);
  expect(after.map(({ key }) => key)).toEqual(first.map(({ key }) => key));
});

it('gives the empty place to the next process that does the same job', () => {
  const ended = keepPlaces(keepPlaces([], [WINDOW, VOLUME, NETWORK]), [
    WINDOW,
    NETWORK,
  ]);
  const back = keepPlaces(ended, [WINDOW, process(9, 'volume'), NETWORK]);
  expect(standing(back)).toEqual(['1', '9', '3']);
  // The control: one that does another job goes last, where it moves nothing.
  const other = keepPlaces(ended, [WINDOW, process(9, 'games'), NETWORK]);
  expect(standing(other)).toEqual(['1', '(2)', '3', '9']);
});

it('tells Chromium’s helpers apart by their service', () => {
  const first = keepPlaces([], [process(1, 'helper', 'Storage Service')]);
  const after = keepPlaces(first, [process(2, 'helper', 'Data Decoder')]);
  expect(standing(after)).toEqual(['(1)', '2']);
});

it('does not take a reused id for the process that had it', () => {
  const first = keepPlaces([], [WINDOW, VOLUME]);
  const after = keepPlaces(first, [WINDOW, process(2, 'games')]);
  expect(after.map(({ row }) => row.role)).toEqual([
    'window',
    'volume',
    'games',
  ]);
  expect(standing(after)).toEqual(['1', '(2)', '2']);
});
