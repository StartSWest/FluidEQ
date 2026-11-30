/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IShareScene } from '../../../common/desktopShare/protocol';
import {
  adoptionPlan,
  choiceOf,
  planDesk,
  type IPlanInput,
} from '../../../main/desktopShare/deskPlan';
import { display, savedOn, theirMonitor } from '../../utils/desktopShareFakes';

// What FluidEQ plays on each monitor when it takes over or carries on, and
// which of the other app's choices it adopts (FluidWallpapers' one-engine
// design, §5.4-§5.6; Ivan's decision 1).

const left = display(1, 0);
const right = display(2, 2560);

const sceneOf = (lookId: string): IShareScene => ({
  lookId,
  name: lookId,
  origin: 'server',
});

const input = (
  playable: string[],
  over: Partial<IPlanInput> = {},
): IPlanInput => ({
  displays: [left, right],
  saved: [],
  cleared: [],
  own: [],
  sceneOf,
  playable: (lookId) => playable.includes(lookId),
  ...over,
});

describe('playing the desk', () => {
  it("plays the other app's running scenes, and ours where ours is newer", () => {
    const plan = planDesk(
      input(['premium:velvet', 'premium:aurora'], {
        saved: [savedOn(right, 'premium:aurora', 900)],
      }),
      [
        theirMonitor(left, 'premium:velvet', 'live', 100),
        theirMonitor(right, 'premium:tide', 'live', 100),
      ],
      'desk',
    );
    expect(plan.get(1)).toEqual({
      kind: 'choice',
      choice: {
        lookId: 'premium:velvet',
        wave: { height: 1, position: 0 },
        motion: 'calm',
      },
      date: { claimedAt: 100, chosenIn: 'fluidwallpapers' },
    });
    expect(plan.get(2)).toEqual({ kind: 'ours' });
  });

  it('gives a scene we cannot play our own last choice, else leaves it', () => {
    const plan = planDesk(
      input(['premium:aurora'], {
        saved: [savedOn(left, 'premium:aurora', 10)],
      }),
      [
        theirMonitor(left, 'premium:velvet', 'live', 100),
        theirMonitor(right, 'premium:tide', 'live', 100),
      ],
      'desk',
    );
    expect(plan.get(1)).toEqual({ kind: 'ours' });
    expect(plan.get(2)).toEqual({ kind: 'keep' });
  });

  it('never plays its own pack for a scene only the other computer has', () => {
    const local = {
      ...theirMonitor(left, 'member:abc:def', 'live', 100),
      scene: {
        lookId: 'member:abc:def',
        name: 'Mine',
        origin: 'local' as const,
      },
    };
    const plan = planDesk(input(['member:abc:def']), [local], 'desk');
    expect(plan.get(1)).toEqual({ kind: 'keep' });
  });

  it("stops a monitor the desk has nothing on, by the person's choice", () => {
    const plan = planDesk(
      input(['premium:aurora'], {
        saved: [savedOn(left, 'premium:aurora', 10)],
      }),
      [theirMonitor(left, undefined, 'saved', 50)],
      'desk',
    );
    expect(plan.get(1)).toEqual({
      kind: 'stop',
      date: { claimedAt: 50, chosenIn: 'fluidwallpapers' },
    });
  });

  it('breaks a tie toward the running desk on a take, toward ours at launch', () => {
    const tied = [theirMonitor(left, 'premium:velvet', 'live', 10)];
    const ours = input(['premium:velvet', 'premium:aurora'], {
      saved: [savedOn(left, 'premium:aurora', 10)],
    });
    expect(planDesk(ours, tied, 'desk').get(1)).toMatchObject({
      kind: 'choice',
      choice: { lookId: 'premium:velvet' },
    });
    expect(planDesk(ours, tied, 'ours').get(1)).toEqual({ kind: 'ours' });
  });
});

describe("the other app's choice as one of ours", () => {
  it('takes its motion, time of day and mouse, and keeps our band', () => {
    const monitor = {
      ...theirMonitor(left, 'premium:velvet', 'live', 1),
      play: { input: 'music' as const, daylight: 40, interactive: false },
    };
    expect(
      choiceOf(monitor, 'premium:velvet', {
        lookId: 'premium:aurora',
        wave: { height: 0.5, position: 0.2 },
        motion: 'calm',
        followsGraph: true,
      }),
    ).toEqual({
      lookId: 'premium:velvet',
      wave: { height: 0.5, position: 0.2 },
      motion: 'music',
      daylight: { source: 'own', daylight: 40 },
      interactive: false,
    });
  });
});

describe('adopting its newer choices', () => {
  it('adopts a newer scene we play and a newer stop, and passes over the rest once', () => {
    const tried = new Set<string>();
    const theirs = [
      theirMonitor(left, 'premium:velvet', 'live', 200),
      theirMonitor(right, 'studio:only-there', 'live', 200),
    ];
    const plan = adoptionPlan(input(['premium:velvet']), theirs, tried);
    expect([...plan.keys()]).toEqual([1]);
    expect(tried.size).toBe(1);
    expect(
      adoptionPlan(input(['studio:only-there']), theirs.slice(1), tried).size,
    ).toBe(0);
    const stop = adoptionPlan(
      input([], { saved: [savedOn(left, 'premium:aurora', 100)] }),
      [theirMonitor(left, undefined, 'saved', 300)],
      new Set(),
    );
    expect(stop.get(1)).toMatchObject({ kind: 'stop' });
  });

  it('adopts nothing older than ours, our stops included', () => {
    const plan = adoptionPlan(
      input(['premium:velvet'], {
        cleared: [
          {
            displayId: 1,
            claimedAt: 500,
            chosenIn: 'fluideq',
            monitor: savedOn(left, 'x:y', 0).monitor,
          },
        ],
      }),
      [theirMonitor(left, 'premium:velvet', 'live', 400)],
      new Set(),
    );
    expect(plan.size).toBe(0);
  });
});
