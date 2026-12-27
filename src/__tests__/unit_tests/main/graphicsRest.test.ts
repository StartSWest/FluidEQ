/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The graphics process given back while the window sleeps
 * (`main/graphicsRest.ts`): every rule that rations it, since each ending is
 * a crash to Chromium and the third one costs the card for the run.
 */

import {
  createGraphicsRest,
  GRAPHICS_REST_EVERY_MS,
  JUST_MINIMISED_MS,
  type IGraphicsRestDeps,
} from '../../../main/graphicsRest';

const rig = (overrides: Partial<IGraphicsRestDeps> = {}) => {
  const state = { now: 1_000_000, pid: 4242 as number | undefined };
  const end = jest.fn((_pid: number) => undefined);
  const log = jest.fn();
  const graphics = createGraphicsRest({
    platform: 'win32',
    now: () => state.now,
    graphicsPid: () => state.pid,
    end,
    isDrawnByTheCard: () => true,
    hasOtherWindowInSight: () => false,
    log,
    ...overrides,
  });
  return { graphics, state, end, log };
};

it('ends the graphics process of a window that sleeps in the tray, and says so', () => {
  const { graphics, end, log } = rig();
  expect(graphics.rest({ how: 'tray' })).toBe(true);
  expect(end.mock.calls).toEqual([[4242]]);
  expect(log).toHaveBeenCalledWith(
    expect.stringContaining('the graphics process is ended'),
  );
});

describe('nobody is about to want the window', () => {
  it('leaves the graphics alone in the moments after a window was minimised', () => {
    const { graphics, end } = rig();
    // A second click on the taskbar button brings it straight back.
    expect(
      graphics.rest({ how: 'taskbar', awayForMs: JUST_MINIMISED_MS - 1 }),
    ).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });

  it('ends them for a window minimised a while ago, whose page goes only now', () => {
    const { graphics, end } = rig();
    expect(
      graphics.rest({ how: 'taskbar', awayForMs: JUST_MINIMISED_MS }),
    ).toBe(true);
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('ends them when the screen locks, however the window was put away', () => {
    const { graphics, end } = rig();
    expect(graphics.rest({ how: 'locked' })).toBe(true);
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('leaves them alone while another window of FluidEQ’s is in sight', () => {
    const { graphics, end } = rig({ hasOtherWindowInSight: () => true });
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });
});

describe('every ending is a crash to Chromium', () => {
  it('ends them once in two hours, and no sooner', () => {
    const { graphics, state, end } = rig();
    expect(graphics.rest({ how: 'tray' })).toBe(true);
    expect(graphics.gone()).toBe(true);
    state.now += GRAPHICS_REST_EVERY_MS - 1;
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(graphics.rest({ how: 'locked' })).toBe(false);
    expect(end).toHaveBeenCalledTimes(1);
    state.now += 1;
    expect(graphics.rest({ how: 'tray' })).toBe(true);
    expect(end).toHaveBeenCalledTimes(2);
  });

  it('never ends them again in a run in which they went by themselves', () => {
    const { graphics, state, end } = rig();
    // Not this module's doing: a crash of the card's own.
    expect(graphics.gone()).toBe(false);
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    state.now += GRAPHICS_REST_EVERY_MS * 10;
    expect(graphics.rest({ how: 'locked' })).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });

  it('knows its own ending from a crash that follows it', () => {
    const { graphics, state, end } = rig();
    graphics.rest({ how: 'tray' });
    // Told of once: that one was meant.
    expect(graphics.gone()).toBe(true);
    // The next, with nothing ended in between, went by itself.
    expect(graphics.gone()).toBe(false);
    state.now += GRAPHICS_REST_EVERY_MS;
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('does not end a second one before the first is told of', () => {
    const { graphics, state, end } = rig();
    graphics.rest({ how: 'tray' });
    state.now += GRAPHICS_REST_EVERY_MS;
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('leaves them alone while Chromium is not drawing with the card', () => {
    const { graphics, end } = rig({ isDrawnByTheCard: () => false });
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });
});

it('does nothing where it was never measured', () => {
  (['darwin', 'linux'] as const).forEach((platform) => {
    const { graphics, end } = rig({ platform });
    expect(graphics.rest({ how: 'tray' })).toBe(false);
    expect(end).not.toHaveBeenCalled();
  });
});

it('ends nothing where Chromium has no graphics process running', () => {
  const { graphics, state, end } = rig();
  state.pid = undefined;
  expect(graphics.rest({ how: 'tray' })).toBe(false);
  expect(end).not.toHaveBeenCalled();
  // And has spent nothing of its ration on it.
  state.pid = 7;
  expect(graphics.rest({ how: 'tray' })).toBe(true);
  expect(end.mock.calls).toEqual([[7]]);
});

it('counts an ending that could not be done as none', () => {
  const { graphics, end, log } = rig();
  end.mockImplementationOnce(() => {
    throw new Error('ESRCH');
  });
  expect(graphics.rest({ how: 'tray' })).toBe(false);
  expect(log).toHaveBeenCalledWith(
    expect.stringContaining('could not be ended'),
  );
  // Nothing of the ration is spent: the next one that can be done is done.
  expect(graphics.rest({ how: 'tray' })).toBe(true);
  expect(end).toHaveBeenCalledTimes(2);
});

it('waits for no ending that could not be done', () => {
  const { graphics, end } = rig();
  end.mockImplementationOnce(() => {
    throw new Error('ESRCH');
  });
  graphics.rest({ how: 'tray' });
  // A graphics process that goes now went by itself.
  expect(graphics.gone()).toBe(false);
});
