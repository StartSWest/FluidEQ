/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The graphics process given back each time the window sleeps
 * (`main/graphicsRest.ts`): when it is ended, when it is left alone, and
 * when it waits for another window to leave.
 */

import {
  createGraphicsRest,
  type IGraphicsRestDeps,
  pageNameOf,
} from '../../../main/graphicsRest';

const rig = (overrides: Partial<IGraphicsRestDeps> = {}) => {
  const state = {
    pid: 4242 as number | undefined,
    isSleeping: true,
    other: undefined as string | undefined,
  };
  const end = jest.fn((_pid: number) => undefined);
  const log = jest.fn();
  const onReplaced = jest.fn();
  const graphics = createGraphicsRest({
    platform: 'win32',
    graphicsPid: () => state.pid,
    end,
    isSleeping: () => state.isSleeping,
    keepsPrograms: () => true,
    isDrawnByTheCard: () => true,
    otherWindowInSight: () => state.other,
    onReplaced,
    log,
    ...overrides,
  });
  return { graphics, state, end, log, onReplaced };
};

it('ends the graphics process of a window that sleeps, and says so', () => {
  const { graphics, end, log } = rig();
  expect(graphics.rest()).toBe(true);
  expect(end.mock.calls).toEqual([[4242]]);
  expect(log).toHaveBeenCalledWith(
    expect.stringContaining('the graphics process is ended'),
  );
});

it('ends it every time the window goes to sleep, the one running then', () => {
  const { graphics, state, end } = rig();
  graphics.rest();
  state.pid = 5151;
  graphics.rest();
  state.pid = 6262;
  graphics.rest();
  expect(end.mock.calls).toEqual([[4242], [5151], [6262]]);
});

it('leaves it to a page on its way back, which is nothing to say', () => {
  const { graphics, state, end, log } = rig();
  state.isSleeping = false;
  expect(graphics.rest()).toBe(false);
  expect(end).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
});

it('tells once another is up in the place of the one it ended, and once', () => {
  const { graphics, state, onReplaced } = rig();
  // Electron has news of the graphics from the launch on.
  graphics.news();
  graphics.rest();
  // Still listed as it goes, and then none at all.
  graphics.news();
  state.pid = undefined;
  graphics.news();
  expect(onReplaced).not.toHaveBeenCalled();
  state.pid = 5151;
  graphics.news();
  graphics.news();
  expect(onReplaced).toHaveBeenCalledTimes(1);
});

describe('left alone, it says why', () => {
  const says = (overrides: Partial<IGraphicsRestDeps>): string[] => {
    const { graphics, end, log } = rig(overrides);
    expect(graphics.rest()).toBe(false);
    expect(end).not.toHaveBeenCalled();
    return log.mock.calls.map(([message]) => String(message));
  };
  const line = (why: string) => [
    `The window sleeps and its graphics process is left alone: ${why}.`,
  ];

  it('with an Electron that keeps no drawing programs', () => {
    expect(says({ keepsPrograms: () => false })).toEqual(
      line('Chromium keeps no drawing programs on disk'),
    );
  });

  it('while Chromium draws in software', () => {
    expect(says({ isDrawnByTheCard: () => false })).toEqual(
      line('Chromium is not drawing with the card'),
    );
  });

  it('for another window, by its page’s name', () => {
    expect(says({ otherWindowInSight: () => 'game-toast.html' })).toEqual(
      line('game-toast.html is in sight, and it is ended as that leaves'),
    );
  });

  it('where there is none to end', () => {
    expect(says({ graphicsPid: () => undefined })).toEqual(
      line('there is none'),
    );
  });

  it('once one has gone by itself', () => {
    const { graphics, log } = rig();
    graphics.wentByItself();
    graphics.rest();
    expect(log.mock.calls).toEqual([line('one went by itself in this run')]);
  });

  it('and nothing at every sleep where it was never meant to', () => {
    expect(says({ platform: 'darwin' })).toEqual([]);
  });
});

it('names a window by the app’s own page, and never by an address', () => {
  expect(
    pageNameOf('file:///C:/Program%20Files/FluidEQ/assets/tray-menu.html?x=1'),
  ).toBe('tray-menu.html');
  expect(pageNameOf('https://accounts.example/o?login=somebody')).toBe(
    'a window with a web page',
  );
  expect(pageNameOf('')).toBe('a window with a web page');
});

describe('another window of FluidEQ’s in sight', () => {
  it('is waited for: ended as it leaves, and once', () => {
    const { graphics, state, end } = rig();
    state.other = 'away-card.html';
    graphics.rest();
    expect(end).not.toHaveBeenCalled();
    // One of two leaves: the other would still stand empty.
    graphics.otherWindowLeft();
    expect(end).not.toHaveBeenCalled();
    state.other = undefined;
    graphics.otherWindowLeft();
    expect(end).toHaveBeenCalledTimes(1);
    // Nothing is owed any more: the tray's menu closing later ends nothing.
    graphics.otherWindowLeft();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('leaves nothing owed once the window has woken', () => {
    const { graphics, state, end } = rig();
    state.other = 'away-card.html';
    graphics.rest();
    state.isSleeping = false;
    state.other = undefined;
    graphics.otherWindowLeft();
    expect(end).not.toHaveBeenCalled();
    // Asleep again, and another menu closing: this sleep owes nothing yet.
    state.isSleeping = true;
    graphics.otherWindowLeft();
    expect(end).not.toHaveBeenCalled();
  });

  it('ends nothing as it leaves where nothing waited for it', () => {
    const { graphics, end } = rig();
    graphics.otherWindowLeft();
    expect(end).not.toHaveBeenCalled();
  });
});

it('never ends it again in a run in which it went by itself', () => {
  const { graphics, end } = rig();
  graphics.wentByItself();
  graphics.rest();
  expect(end).not.toHaveBeenCalled();
});

it('leaves it alone where a new one would have every drawing program to build again', () => {
  // The window would come back whole, and frozen for a second and a half.
  const { graphics, end } = rig({ keepsPrograms: () => false });
  graphics.rest();
  expect(end).not.toHaveBeenCalled();
});

it('leaves it alone while Chromium is not drawing with the card', () => {
  const { graphics, end } = rig({ isDrawnByTheCard: () => false });
  graphics.rest();
  expect(end).not.toHaveBeenCalled();
});

it('does nothing where it was never measured', () => {
  (['darwin', 'linux'] as const).forEach((platform) => {
    const { graphics, end } = rig({ platform });
    graphics.rest();
    expect(end).not.toHaveBeenCalled();
  });
});

it('says that one could not be ended, and tries again at the next sleep', () => {
  const { graphics, end, log } = rig();
  end.mockImplementationOnce(() => {
    throw new Error('Windows gives no hold on process 4242');
  });
  graphics.rest();
  expect(log.mock.calls).toEqual([
    [expect.stringContaining('Windows gives no hold on process 4242')],
  ]);
  graphics.rest();
  expect(end).toHaveBeenCalledTimes(2);
  expect(log).toHaveBeenLastCalledWith(
    expect.stringContaining('the graphics process is ended'),
  );
});
