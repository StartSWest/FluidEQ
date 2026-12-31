/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What each sleep gave back, in one line of the log (`main/sleepWeights.ts`):
 * read before the page is let go and once the window sleeps.
 */

import {
  createSleepWeights,
  type IWeighedProcess,
} from '../../../main/sleepWeights';

const MB = 1024;
const process = (type: string, pid: number, mb: number): IWeighedProcess => ({
  type,
  pid,
  memory: { privateBytes: mb * MB, workingSetSize: 1 },
});

const rig = () => {
  const state = {
    processes: [
      process('Browser', 1, 99),
      process('Tab', 2, 917),
      // A page of Online Media's: in the whole, and not the window's own.
      process('Tab', 7, 40),
      process('GPU', 3, 958),
    ],
    page: 2 as number | undefined,
  };
  const log = jest.fn<void, [string]>();
  const weights = createSleepWeights({
    processes: () => state.processes,
    pagePid: () => state.page,
    log,
  });
  return { weights, state, log };
};

it('says what the page, the graphics and all of it held, and hold now', () => {
  const { weights, state, log } = rig();
  weights.leaving();
  // A small page in a process of its own stands in the app's place.
  state.processes = [
    process('Browser', 1, 90),
    process('Tab', 9, 23),
    process('Tab', 7, 40),
    process('GPU', 12, 71),
  ];
  state.page = 9;
  weights.asleep();
  expect(log.mock.calls).toEqual([
    [
      'MB held as the window slept: page 917, graphics 958, all 2014; now page 23, graphics 71, all 224.',
    ],
  ]);
});

it('says each sleep once, and each with its own reading', () => {
  const { weights, state, log } = rig();
  weights.leaving();
  weights.asleep();
  // Ended late, for a window it waited on: that sleep has been told.
  weights.asleep();
  expect(log).toHaveBeenCalledTimes(1);
  state.processes = [process('Tab', 2, 400), process('GPU', 3, 100)];
  weights.leaving();
  state.processes = [process('Tab', 2, 20), process('GPU', 3, 90)];
  weights.asleep();
  expect(log).toHaveBeenLastCalledWith(
    'MB held as the window slept: page 400, graphics 100, all 500; now page 20, graphics 90, all 110.',
  );
});

it('says nothing of a window that starts asleep', () => {
  const { weights, log } = rig();
  weights.asleep();
  expect(log).not.toHaveBeenCalled();
});

it('goes by what is in memory where nobody says what is a process’s own', () => {
  const { weights, state, log } = rig();
  state.processes = [
    { type: 'Tab', pid: 2, memory: { workingSetSize: 300 * MB } },
  ];
  weights.leaving();
  weights.asleep();
  expect(log).toHaveBeenCalledWith(
    'MB held as the window slept: page 300, graphics 0, all 300; now page 300, graphics 0, all 300.',
  );
});
