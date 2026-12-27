/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window comes back unseen and is shown whole (`main/windowReturn.ts`):
 * cloaked as it is opened where its page is not whole, uncloaked on the
 * page's word, and never left unseen in front of its listener.
 */

import {
  aboutToOpen,
  createWindowReturn,
  registerWindowOpening,
} from '../../../main/windowReturn';

const coming = ({ takes = true, isAway = true } = {}) => {
  const cloak = jest.fn((isOn: boolean) => isOn && takes);
  const log = jest.fn<void, [string]>();
  const at = { now: 1000, isAway };
  const back = createWindowReturn({
    cloak,
    isAway: () => at.isAway,
    now: () => at.now,
    log,
  });
  return { back, cloak, log, at };
};

it('opens a window whose page was never away as it always did', () => {
  const { back, cloak } = coming();
  // At the launch, and after any minimise with its page kept.
  back.opening();
  expect(cloak).not.toHaveBeenCalled();
});

it('cloaks a window whose page was replaced as it is opened, and shows it on the page’s word', () => {
  const { back, cloak } = coming();
  back.left();
  back.opening();
  expect(cloak.mock.calls).toEqual([[true]]);

  back.settled([]);
  expect(cloak.mock.calls).toEqual([[true], [false]]);

  // Whole now: minimised and opened again with its page kept, it is not cloaked.
  back.opening();
  expect(cloak).toHaveBeenCalledTimes(2);
});

it('cloaks once for one opening, however often it is asked', () => {
  const { back, cloak } = coming();
  back.left();
  // Our own hand before a `restore()`, then Windows asking the window to open.
  back.opening();
  back.opening();
  expect(cloak).toHaveBeenCalledTimes(1);
});

it('never takes a window in sight off the screen', () => {
  // The tray's icon pressed with the window open and its page still arriving.
  const { back, cloak, at } = coming({ isAway: false });
  back.left();
  back.opening();
  expect(cloak).not.toHaveBeenCalled();

  // Control: the same page, its window put away, is cloaked.
  at.isAway = true;
  back.opening();
  expect(cloak.mock.calls).toEqual([[true]]);
});

describe('nothing leaves a window unseen in front of its listener', () => {
  it('shows it as it is at the first thing its listener does, and says so', () => {
    const { back, cloak, log } = coming();
    back.left();
    back.opening();
    back.show('a key pressed');
    expect(cloak.mock.calls).toEqual([[true], [false]]);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('a key pressed'));
  });

  it('does not cloak again a page that had to be shown without its word', () => {
    const { back, cloak } = coming();
    back.left();
    back.opening();
    // The impatient second click: minimised again, then opened once more.
    back.show('minimised again');
    back.opening();
    expect(cloak.mock.calls).toEqual([[true], [false]]);

    // Control: a new page in the window is given its chance again.
    back.left();
    back.opening();
    expect(cloak).toHaveBeenLastCalledWith(true);
  });

  it('says nothing and changes nothing when the window is in sight anyway', () => {
    const { back, cloak, log } = coming();
    back.left();
    // Keys are pressed and the window left all day long.
    back.show('a key pressed');
    back.show('the window left');
    expect(cloak).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    // And none of it counts against the page: put away, it is still cloaked.
    back.opening();
    expect(cloak.mock.calls).toEqual([[true]]);
  });

  it('never cloaks a page that went wrong, whenever it did', () => {
    const { back, cloak, log } = coming();
    back.left();
    // In the tray, with nobody there: nothing to show, nothing to say.
    back.failed('its page went');
    expect(log).not.toHaveBeenCalled();
    back.opening();
    expect(cloak).not.toHaveBeenCalled();

    // And one that goes wrong while it is waited for is shown at once.
    back.left();
    back.opening();
    back.failed('its page did not load');
    expect(cloak.mock.calls).toEqual([[true], [false]]);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('its page did not load'),
    );
  });
});

it('comes back as it always did where the cloak does not take', () => {
  const { back, cloak } = coming({ takes: false });
  back.left();
  back.opening();
  expect(cloak.mock.calls).toEqual([[true]]);
  // No cloak was put on, so none is taken off.
  back.show('a key pressed');
  back.settled([]);
  expect(cloak).toHaveBeenCalledTimes(1);
});

describe('every return is written down', () => {
  it('says how long the window was waited for and what its page was made of', () => {
    const { back, log, at } = coming();
    back.left();
    back.opening();
    at.now = 1840;
    back.settled([
      ['letters', 410],
      ['state', 702],
      ['whole', 815],
    ]);
    expect(log).toHaveBeenCalledWith(
      'The window is whole, 840 ms after it was asked for. Its page: letters 410, state 702, whole 815.',
    );
  });

  it('counts from the last asking, not from one whose page never spoke', () => {
    const { back, log, at } = coming();
    back.left();
    back.opening();
    back.show('the window left');
    // Hours later, another page in the window, asked for again.
    back.left();
    at.now = 500000;
    back.opening();
    at.now = 500900;
    back.settled([['whole', 870]]);
    expect(log).toHaveBeenLastCalledWith(
      expect.stringContaining('900 ms after it was asked for'),
    );
  });

  it('says only what the page was made of where nobody asked for the window', () => {
    const { back, log } = coming();
    // The launch.
    back.left();
    back.settled([['whole', 1203]]);
    expect(log).toHaveBeenCalledWith(
      'The window is whole. Its page: whole 1203.',
    );
  });
});

it('is reached by the window alone, by whoever is about to show it', () => {
  const opening = jest.fn();
  const window = {};
  // Nothing kept for it: nothing happens, and nothing breaks.
  aboutToOpen(window);
  registerWindowOpening(window, opening);
  aboutToOpen(window);
  aboutToOpen({});
  expect(opening).toHaveBeenCalledTimes(1);
});
