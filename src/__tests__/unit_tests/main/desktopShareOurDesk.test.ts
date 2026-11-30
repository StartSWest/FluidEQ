/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  parseLine,
  encodeLine,
  type IShareScene,
} from '../../../common/desktopShare/protocol';
import {
  ourState,
  playOf,
  screensOf,
} from '../../../main/desktopShare/ourDesk';
import { display, playing, savedOn } from '../../utils/desktopShareFakes';

// FluidEQ's desk as the other app reads it (FluidWallpapers' one-engine
// design, §5.3.1): every monitor once, what FluidEQ's helper plays there or
// what was saved, each dated.

const left = display(1, 0);
const right = display(2, 2560);

const sceneOf = (lookId: string): IShareScene | undefined =>
  lookId.startsWith('premium:')
    ? { lookId, name: `Our ${lookId}`, origin: 'server' }
    : undefined;

const input = (over: Partial<Parameters<typeof ourState>[0]> = {}) => ({
  displays: [left, right],
  saved: [],
  cleared: [],
  own: [],
  sceneOf,
  ...over,
});

describe("FluidEQ's desk", () => {
  it('says every monitor, saved and empty, with the engine off', () => {
    const state = ourState(
      input({ saved: [savedOn(right, 'premium:tide', 70)] }),
    );
    expect(state).toEqual({
      type: 'state',
      engine: 'off',
      monitors: [
        {
          rect: { x: 0, y: 0, width: 2560, height: 1440 },
          displayId: '1',
          label: 'Monitor 1',
          status: 'saved',
          claimedAt: 0,
          chosenIn: 'fluideq',
        },
        {
          rect: { x: 2560, y: 0, width: 2560, height: 1440 },
          displayId: '2',
          label: 'Monitor 2',
          status: 'saved',
          claimedAt: 70,
          chosenIn: 'fluideq',
          scene: {
            lookId: 'premium:tide',
            name: 'Our premium:tide',
            origin: 'server',
          },
          play: { input: 'music', interactive: true },
        },
      ],
    });
    // What it says passes the other app's guards.
    expect(parseLine(encodeLine(state).trim()).kind).toBe('message');
  });

  it('dates a stop, so an older scene the other app keeps does not win', () => {
    const state = ourState(
      input({
        cleared: [
          {
            displayId: 1,
            claimedAt: 900,
            chosenIn: 'fluideq',
            monitor: savedOn(left, 'premium:x', 0).monitor,
          },
        ],
      }),
    );
    expect(state.monitors[0]).toMatchObject({
      status: 'saved',
      claimedAt: 900,
    });
    expect(state.monitors[0].scene).toBeUndefined();
  });

  it('says what our helpers play, the engine on once one draws', () => {
    const starting = ourState(
      input({ own: [playing(1, 'premium:aurora', 'starting')] }),
    );
    expect(starting.engine).toBe('starting');
    expect(starting.monitors[0].status).toBe('starting');
    const on = ourState(
      input({
        own: [playing(1), playing(2, 'premium:tide', 'paused')],
        saved: [savedOn(left, 'premium:aurora', 40)],
      }),
    );
    expect(on.engine).toBe('on');
    expect(on.monitors.map((each) => [each.status, each.claimedAt])).toEqual([
      ['live', 40],
      // Playing a scene that is not its saved choice: undated.
      ['paused', 0],
    ]);
  });

  it('counts a failure as nothing played, its saved choice told instead', () => {
    const state = ourState(
      input({
        own: [{ ...playing(1), phase: 'error', error: 'missing-scene' }],
        saved: [savedOn(left, 'premium:aurora', 12)],
      }),
    );
    expect(state.engine).toBe('off');
    expect(state.monitors[0]).toMatchObject({ status: 'saved', claimedAt: 12 });
  });

  it('never dates a choice it cannot name', () => {
    const state = ourState(
      input({ saved: [savedOn(left, 'member:abc:def', 55)] }),
    );
    expect(state.monitors[0]).toMatchObject({ claimedAt: 0 });
    expect(state.monitors[0].scene).toBeUndefined();
  });

  it('finds a saved choice on a renumbered monitor by where it stands', () => {
    const renumbered = { ...left, id: 9 };
    const state = ourState(
      input({
        displays: [renumbered],
        saved: [savedOn(left, 'premium:aurora', 33)],
      }),
    );
    expect(state.monitors[0]).toMatchObject({ displayId: '9', claimedAt: 33 });
  });
});

describe('the monitors said', () => {
  it('says a duplicated monitor once, and sixteen at most', () => {
    const clone = { ...left, id: 7 };
    expect(screensOf([left, clone, right]).map((each) => each.id)).toEqual([
      1, 2,
    ]);
    const many = Array.from({ length: 20 }, (_, index) =>
      display(index + 1, index * 1920, 1920, 1080),
    );
    expect(screensOf(many)).toHaveLength(16);
  });
});

describe('how a scene is drawn, for the next player', () => {
  const choice = {
    lookId: 'premium:aurora',
    wave: { height: 1, position: 0 },
    motion: 'calm' as const,
  };

  it('says the motion and the mouse', () => {
    expect(playOf(choice)).toEqual({ input: 'calm', interactive: true });
    expect(playOf({ ...choice, interactive: false }).interactive).toBe(false);
  });

  it('says a time of day set by hand, whole, and never the clock or Brightness', () => {
    expect(
      playOf({ ...choice, daylight: { source: 'own', daylight: 41.6 } }),
    ).toMatchObject({ daylight: 42 });
    expect(
      playOf({ ...choice, daylight: { source: 'clock', daylight: 41 } })
        .daylight,
    ).toBeUndefined();
    expect(
      playOf({ ...choice, daylight: { source: 'brightness', daylight: 41 } })
        .daylight,
    ).toBeUndefined();
    expect(
      playOf({
        ...choice,
        followsGraph: true,
        daylight: { source: 'own', daylight: 41 },
      }).daylight,
    ).toBeUndefined();
  });
});
