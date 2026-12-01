/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  flush,
  mockElectron,
  mockNativeHost,
  mockSurfaceModule,
  mockSurfaces,
  request,
  setup,
  setUpWindowsDesk,
} from '../../utils/wallpaperManagerHarness';

jest.mock('electron', () => mockElectron());
jest.mock('../../../main/wallpaper/nativeHost', () => mockNativeHost());
jest.mock('../../../main/wallpaper/surface', () => mockSurfaceModule());

/* eslint-disable import/first -- install the mocks first */
import type { IWallpaperDisplay } from '../../../common/wallpaper';
import { createWallpaperManager } from '../../../main/wallpaper/manager';
import type {
  IDeskControl,
  IPeerScreen,
  IWallpaperSharing,
} from '../../../main/wallpaper/sharing';
/* eslint-enable import/first */

setUpWindowsDesk();

// The manager's share half (FluidWallpapers' one-engine design, §9.3
// FEQ-3): a set while the other app plays is a take; a planned desk plays
// at once; the person's pause is kept per monitor; Pause and Stop of the
// other app's monitors reach it.

const theirs: IPeerScreen = {
  lookId: 'premium:velvet',
  phase: 'running',
  scene: { name: 'Velvet' },
  motion: 'music',
  interactive: true,
  reached: true,
};

const fakeSharing = () => {
  let holds = false;
  let desk: IDeskControl | undefined;
  let answer: (outcome: 'granted' | 'denied' | 'gone') => void = () =>
    undefined;
  const shown = new Map<number, IPeerScreen>();
  const sharing: IWallpaperSharing & {
    hold(next: boolean): void;
    desk(): IDeskControl;
    answer(outcome: 'granted' | 'denied' | 'gone'): void;
    shown: Map<number, IPeerScreen>;
  } = {
    shown,
    hold: (next) => {
      holds = next;
    },
    desk: () => {
      if (!desk) {
        throw new Error('not attached');
      }
      return desk;
    },
    answer: (outcome) => answer(outcome),
    attach: (control) => {
      desk = control;
    },
    holds: () => holds,
    shownOn: (display: IWallpaperDisplay) => shown.get(display.id),
    highestSeen: () => 0,
    beforePlace: () => undefined,
    launch: () => Promise.resolve(true),
    restored: () => undefined,
    bye: () => undefined,
    mustTake: () => holds,
    mustSend: () => false,
    send: jest.fn(() => Promise.resolve('placed' as const)),
    take: jest.fn(
      () =>
        new Promise<'granted' | 'denied' | 'gone'>((resolve) => {
          answer = resolve;
        }),
    ),
    command: jest.fn(),
    libraryChanged: jest.fn(),
  };
  return sharing;
};

const make = () => {
  const harness = setup();
  const sharing = fakeSharing();
  const manager = createWallpaperManager({ ...harness.deps, sharing });
  return { ...harness, sharing, manager };
};

describe('a set while the other app plays (§5.4)', () => {
  it('takes once for the whole set, shows the monitors starting, and keeps the choice', async () => {
    const { manager, sharing, file } = make();
    sharing.hold(true);
    sharing.shown.set(2, theirs);
    manager.start(request({ displayIds: [2, 3], lookId: 'premium:aurora' }));
    expect(sharing.take).toHaveBeenCalledTimes(1);
    expect(mockSurfaces).toHaveLength(0);
    expect(manager.state().screens).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          displayId: 2,
          lookId: 'premium:aurora',
          phase: 'starting',
        }),
        expect.objectContaining({
          displayId: 3,
          lookId: 'premium:aurora',
          phase: 'starting',
        }),
      ]),
    );
    expect(
      file()
        .screens.map((entry) => entry.displayId)
        .sort(),
    ).toEqual([2, 3]);
    sharing.hold(false);
    sharing.shown.clear();
    sharing.answer('granted');
    await flush();
    // Granted, desktop sharing played the desk; nothing is left "starting".
    expect(
      manager.state().screens.some((screen) => screen.phase === 'starting'),
    ).toBe(false);
  });
});

describe('a planned desk', () => {
  it('plays a choice of the other app, kept with its date, and a dated stop', () => {
    const { manager, sharing, file } = make();
    manager.start(request({ displayIds: [3] }));
    sharing.desk().applyDesk(
      new Map([
        [
          2,
          {
            kind: 'choice' as const,
            choice: {
              lookId: 'premium:velvet',
              wave: { height: 1, position: 0 },
              motion: 'calm' as const,
            },
            date: { claimedAt: 777, chosenIn: 'fluidwallpapers' as const },
          },
        ],
        [
          3,
          {
            kind: 'stop' as const,
            date: { claimedAt: 778, chosenIn: 'fluidwallpapers' as const },
          },
        ],
      ]),
    );
    expect(
      manager
        .state()
        .screens.map((screen) => [screen.displayId, screen.lookId]),
    ).toEqual([[2, 'premium:velvet']]);
    expect(file().screens).toEqual([
      expect.objectContaining({
        displayId: 2,
        claimedAt: 777,
        chosenIn: 'fluidwallpapers',
      }),
    ]);
    expect(file().cleared).toEqual([
      expect.objectContaining({
        displayId: 3,
        claimedAt: 778,
        chosenIn: 'fluidwallpapers',
      }),
    ]);
    expect(Object.keys(file().cleared[0]).sort()).toEqual([
      'chosenIn',
      'claimedAt',
      'displayId',
      'monitor',
    ]);
  });

  it('only keeps what is planned while the other app plays', () => {
    const { sharing, file } = make();
    sharing.hold(true);
    sharing.desk().applyDesk(
      new Map([
        [
          2,
          {
            kind: 'choice' as const,
            choice: {
              lookId: 'premium:velvet',
              wave: { height: 1, position: 0 },
              motion: 'music' as const,
            },
            date: { claimedAt: 5, chosenIn: 'fluidwallpapers' as const },
          },
        ],
      ]),
    );
    expect(mockSurfaces).toHaveLength(0);
    expect(file().screens.map((entry) => entry.choice.lookId)).toEqual([
      'premium:velvet',
    ]);
  });
});

describe("the person's pause", () => {
  it('holds a monitor of ours still, kept with its choice, and its date stays', () => {
    const { manager, file } = make();
    manager.start(request({ displayIds: [2, 3] }));
    const { claimedAt } = file().screens[0];
    manager.pause({ displayIds: [2], paused: true });
    expect(mockSurfaces[0].retune).toHaveBeenLastCalledWith(
      expect.objectContaining({ paused: true }),
    );
    const kept = file().screens.find((entry) => entry.displayId === 2);
    expect(kept?.choice.paused).toBe(true);
    expect(kept?.claimedAt).toBe(claimedAt);
    manager.pause({ paused: false });
    expect(
      file().screens.every((entry) => entry.choice.paused === undefined),
    ).toBe(true);
  });

  it('stays through the same visualizer set again, and goes with another one', () => {
    const { manager, file } = make();
    manager.start(request({ displayIds: [2] }));
    manager.pause({ displayIds: [2], paused: true });
    manager.start(request({ displayIds: [2], motion: 'calm' }));
    expect(file().screens[0].choice.paused).toBe(true);
    manager.start(request({ displayIds: [2], lookId: 'premium:aurora' }));
    expect(file().screens[0].choice.paused).toBeUndefined();
  });

  it('reaches the other app for the monitors it plays', () => {
    const { manager, sharing } = make();
    sharing.shown.set(3, theirs);
    manager.pause({ displayIds: [3], paused: true });
    expect(sharing.command).toHaveBeenCalledWith('pause', [
      expect.objectContaining({ id: 3 }),
    ]);
    manager.pause({ paused: false });
    expect(sharing.command).toHaveBeenLastCalledWith('resume', 'all');
  });
});

describe('Stop of the monitors the other app plays', () => {
  it('reaches it, and dates the stop here too', () => {
    const { manager, sharing, file } = make();
    sharing.shown.set(3, theirs);
    manager.stop([3]);
    expect(sharing.command).toHaveBeenCalledWith('stop', [
      expect.objectContaining({ id: 3 }),
    ]);
    expect(file().cleared).toEqual([expect.objectContaining({ displayId: 3 })]);
    manager.stop(undefined);
    expect(sharing.command).toHaveBeenLastCalledWith('stop', 'all');
  });
});

describe('what the other app asks of the monitors we play', () => {
  it('pauses and stops only what our helpers play', () => {
    const { manager, sharing, file } = make();
    manager.start(request({ displayIds: [2] }));
    sharing.desk().pauseHeld([2, 3], true);
    expect(file().screens[0].choice.paused).toBe(true);
    sharing.desk().stopHeld('all');
    expect(manager.state().screens).toEqual([]);
    expect(file().cleared.map((entry) => entry.displayId)).toEqual([2]);
  });
});
