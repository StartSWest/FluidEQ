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
import type { TSendOutcome } from '../../../main/desktopShare/sends';
import type {
  IDeskControl,
  IPeerScreen,
  IWallpaperSend,
  IWallpaperSharing,
} from '../../../main/wallpaper/sharing';
/* eslint-enable import/first */

setUpWindowsDesk();

// The manager with desktop sharing beside it (FluidWallpapers' one-engine
// design, §9.3 FEQ-2): it never places a window while the other app plays,
// shows that app's monitors as its own, dates every choice, and brings its
// desk back at launch only once the channel has answered.

const theirScene: IPeerScreen = {
  lookId: 'studio:their-project',
  phase: 'running',
  scene: { name: 'Velvet Bloom', author: 'Ivan' },
  motion: 'calm',
  daylight: 30,
  interactive: false,
  reached: false,
};

const fakeSharing = () => {
  let holds = false;
  let desk: IDeskControl | undefined;
  let open: (go: boolean) => void = () => undefined;
  const shownOn = new Map<number, IPeerScreen>();
  let sending = false;
  const sent: {
    request: IWallpaperSend;
    answer(outcome: TSendOutcome): void;
  }[] = [];
  const sharing: IWallpaperSharing & {
    hold(next: boolean): void;
    desk(): IDeskControl;
    openLaunch(go: boolean): void;
    shown: Map<number, IPeerScreen>;
    /** FluidWallpapers' engine plays everything (engine priority). */
    sending(next: boolean): void;
    /** Every set sent, with how to answer it. */
    sent: typeof sent;
  } = {
    shown: shownOn,
    hold: (next) => {
      holds = next;
    },
    desk: () => {
      if (!desk) {
        throw new Error('not attached');
      }
      return desk;
    },
    openLaunch: (go) => open(go),
    attach: jest.fn((control: IDeskControl) => {
      desk = control;
    }),
    holds: () => holds,
    shownOn: jest.fn((display: IWallpaperDisplay) => shownOn.get(display.id)),
    highestSeen: () => 5_000,
    beforePlace: jest.fn(),
    launch: jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          open = resolve;
        }),
    ),
    restored: jest.fn(),
    bye: jest.fn(),
    mustTake: () => false,
    mustSend: () => sending,
    send: jest.fn(
      (request: IWallpaperSend) =>
        new Promise<TSendOutcome>((resolve) => {
          sent.push({ request, answer: resolve });
        }),
    ),
    sending: (next: boolean) => {
      sending = next;
    },
    sent,
    take: jest.fn(() => Promise.resolve('granted' as const)),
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

describe('one engine on the desktop', () => {
  it('places nothing while the other app plays, and keeps the choice, newest of all', () => {
    const { manager, sharing, file } = make();
    sharing.hold(true);
    manager.start(request({ displayIds: [2] }));
    expect(mockSurfaces).toHaveLength(0);
    const kept = file().screens.find((entry) => entry.displayId === 2);
    expect(kept?.choice.lookId).toBe('premium:alpine');
    // Newer than anything either app has said.
    expect(kept?.claimedAt).toBeGreaterThan(5_000);
    expect(kept?.chosenIn).toBe('fluideq');
  });

  it('asks before every placement, so a FluidWallpapers installed since is found', () => {
    const { manager, sharing } = make();
    manager.start(request({ displayIds: [2, 3] }));
    expect(sharing.beforePlace).toHaveBeenCalledTimes(2);
    expect(mockSurfaces).toHaveLength(2);
  });

  it("shows the other app's monitor as ours, with its scene's name and how it plays", () => {
    const { manager, sharing } = make();
    sharing.shown.set(3, theirScene);
    expect(manager.state().screens).toEqual([
      {
        displayId: 3,
        lookId: 'studio:their-project',
        wave: { height: 1, position: 0 },
        motion: 'calm',
        daylight: { source: 'own', daylight: 30 },
        interactive: false,
        phase: 'running',
        peer: { name: 'Velvet Bloom', author: 'Ivan' },
      },
    ]);
  });

  it('shows our own where a helper of ours plays, whatever the other says', () => {
    const { manager, sharing } = make();
    manager.start(request({ displayIds: [3] }));
    sharing.shown.set(3, theirScene);
    expect(manager.state().screens).toEqual([
      expect.objectContaining({ displayId: 3, lookId: 'premium:alpine' }),
    ]);
    expect(manager.state().screens[0].peer).toBeUndefined();
  });

  it('lends every window at once, and keeps what was saved', () => {
    const { manager, sharing, file } = make();
    manager.start(request({ displayIds: [2, 3] }));
    sharing.desk().lend();
    expect(
      mockSurfaces.every((surface) => surface.release.mock.calls.length > 0),
    ).toBe(true);
    expect(manager.state().screens).toEqual([]);
    expect(
      file()
        .screens.map((entry) => entry.displayId)
        .sort(),
    ).toEqual([2, 3]);
  });

  it('stops following the graph while the other app plays', () => {
    const { manager, sharing } = make();
    manager.start(request({ displayIds: [2], followsGraph: true }));
    const before = mockSurfaces.length;
    sharing.hold(true);
    manager.setGraphLook('premium:aurora');
    expect(mockSurfaces[0].changeScene).not.toHaveBeenCalled();
    expect(mockSurfaces).toHaveLength(before);
  });
});

describe('the dates kept', () => {
  it('dates a stop, and forgets it on Reset all settings', () => {
    const { manager, file } = make();
    manager.start(request({ displayIds: [2] }));
    manager.stop([2]);
    expect(file().screens).toEqual([]);
    expect(file().cleared).toEqual([
      expect.objectContaining({ displayId: 2, chosenIn: 'fluideq' }),
    ]);
    expect(file().cleared[0].claimedAt).toBeGreaterThan(5_000);
    manager.reset();
    expect(file().cleared).toEqual([]);
  });

  it('takes a stop back when the monitor is set again', () => {
    const { manager, file } = make();
    manager.stop([2]);
    manager.start(request({ displayIds: [2] }));
    expect(file().cleared).toEqual([]);
  });

  it('keeps the date of a choice the graph moves along', () => {
    const { manager, file } = make();
    manager.start(request({ displayIds: [2], followsGraph: true }));
    const { claimedAt } = file().screens[0];
    manager.setGraphLook('premium:aurora');
    expect(file().screens[0].choice.lookId).toBe('premium:aurora');
    expect(file().screens[0].claimedAt).toBe(claimedAt);
  });
});

describe('the launch', () => {
  const remembered = () => {
    const harness = setup();
    // One session's desk, written as this app writes it.
    const first = createWallpaperManager(harness.deps);
    first.start(request({ displayIds: [2] }));
    first.dispose();
    mockSurfaces.length = 0;
    return harness;
  };

  it('waits for the channel before bringing the desk back', async () => {
    const harness = remembered();
    const sharing = fakeSharing();
    const manager = createWallpaperManager({ ...harness.deps, sharing });
    manager.restoreSaved();
    await flush();
    expect(mockSurfaces).toHaveLength(0);
    sharing.openLaunch(true);
    await flush();
    expect(mockSurfaces.map((surface) => surface.displayId)).toEqual([2]);
    expect(sharing.restored).toHaveBeenCalledTimes(1);
  });

  it("holds the desk back while the other app's helper runs, until it is reclaimed", async () => {
    const harness = remembered();
    const sharing = fakeSharing();
    const manager = createWallpaperManager({ ...harness.deps, sharing });
    manager.restoreSaved();
    sharing.openLaunch(false);
    await flush();
    expect(mockSurfaces).toHaveLength(0);
    expect(sharing.restored).toHaveBeenCalledTimes(1);
    // Still saved, and back once the other app turns out to play nothing.
    sharing.desk().reclaim();
    expect(mockSurfaces.map((surface) => surface.displayId)).toEqual([2]);
  });

  it('brings back nothing while the other app plays, and keeps the desk saved', async () => {
    const harness = remembered();
    const sharing = fakeSharing();
    const manager = createWallpaperManager({ ...harness.deps, sharing });
    sharing.hold(true);
    manager.restoreSaved();
    sharing.openLaunch(true);
    await flush();
    expect(mockSurfaces).toHaveLength(0);
    expect(manager.state().screens).toEqual([]);
    expect(harness.file().screens.map((entry) => entry.displayId)).toEqual([2]);
  });

  it('restores at once with no desktop sharing at all, as it always did', () => {
    const harness = remembered();
    const manager = createWallpaperManager(harness.deps);
    manager.restoreSaved();
    expect(mockSurfaces.map((surface) => surface.displayId)).toEqual([2]);
  });
});

describe('quitting', () => {
  it('says bye once every window is off the desktop', () => {
    const { manager, sharing } = make();
    manager.start(request({ displayIds: [2] }));
    (sharing.bye as jest.Mock).mockImplementation(() => {
      expect(
        mockSurfaces.every((surface) => surface.release.mock.calls.length > 0),
      ).toBe(true);
    });
    manager.dispose();
    expect(sharing.bye).toHaveBeenCalledTimes(1);
  });
});

// Engine priority: while FluidWallpapers runs, the person's set goes to it
// and FluidEQ starts nothing of its own (FluidWallpapers' engine-priority
// spec, §5).
describe('a set while FluidWallpapers plays everything', () => {
  const sendingManager = () => {
    const made = make();
    made.sharing.hold(true);
    made.sharing.sending(true);
    return made;
  };

  it('starts no window, sends each monitor once, and shows it starting', () => {
    const { manager, sharing } = sendingManager();
    manager.start(request({ displayIds: [2, 3] }));
    expect(mockSurfaces).toHaveLength(0);
    expect(sharing.sent.map(({ request: each }) => each.display.id)).toEqual([
      2, 3,
    ]);
    expect(sharing.sent[0].request.choice.lookId).toBe('premium:alpine');
    expect(sharing.sent[0].request.claimedAt).toBeGreaterThan(5_000);
    expect(
      manager.state().screens.map((screen) => [screen.displayId, screen.phase]),
    ).toEqual([
      [2, 'starting'],
      [3, 'starting'],
    ]);
  });

  it('keeps the choice once placed, dated as the person made it', async () => {
    const { manager, sharing, file } = sendingManager();
    manager.start(request({ displayIds: [2] }));
    expect(
      file().screens.find((entry) => entry.displayId === 2),
    ).toBeUndefined();
    sharing.sent[0].answer('placed');
    await flush();
    const kept = file().screens.find((entry) => entry.displayId === 2);
    expect(kept?.choice.lookId).toBe('premium:alpine');
    expect(kept?.claimedAt).toBe(sharing.sent[0].request.claimedAt);
    expect(manager.state().screens).toEqual([]);
    expect(mockSurfaces).toHaveLength(0);
  });

  it('says why when it cannot play the scene, until the monitor is stopped', async () => {
    const { manager, sharing, file } = sendingManager();
    manager.start(request({ displayIds: [2, 3] }));
    sharing.sent[0].answer('not-playable');
    sharing.sent[1].answer('failed');
    await flush();
    expect(
      manager.state().screens.map((screen) => [screen.displayId, screen.error]),
    ).toEqual([
      [2, 'peer-not-playable'],
      [3, 'peer-failed'],
    ]);
    // Nothing refused is kept to come back.
    expect(
      file().screens.find((entry) => entry.displayId === 2),
    ).toBeUndefined();
    manager.stop([2]);
    expect(manager.state().screens.map((screen) => screen.displayId)).toEqual([
      3,
    ]);
  });

  it('plays it here when FluidWallpapers goes before it answers', async () => {
    const { manager, sharing } = sendingManager();
    manager.start(request({ displayIds: [2] }));
    sharing.hold(false);
    sharing.sending(false);
    sharing.sent[0].answer('gone');
    await flush();
    expect(mockSurfaces).toHaveLength(1);
  });

  it('a newer set of the same monitor answers for it: the older answer changes nothing', async () => {
    const { manager, sharing, file } = sendingManager();
    manager.start(request({ displayIds: [2] }));
    manager.start(request({ displayIds: [2], lookId: 'premium:beacon' }));
    sharing.sent[0].answer('placed');
    await flush();
    expect(
      file().screens.find((entry) => entry.displayId === 2),
    ).toBeUndefined();
    sharing.sent[1].answer('placed');
    await flush();
    expect(
      file().screens.find((entry) => entry.displayId === 2)?.choice.lookId,
    ).toBe('premium:beacon');
  });

  it('(control) a share peer that plays gets no set: the choice is kept for its take', () => {
    const { manager, sharing } = make();
    sharing.hold(true);
    manager.start(request({ displayIds: [2] }));
    expect(sharing.sent).toEqual([]);
  });

  it('tells desktop sharing how backgrounds draw, and when that changes', () => {
    const { manager, sharing } = make();
    const heard = jest.fn();
    sharing.desk().onChange(heard);
    expect(sharing.desk().playSettings()).toEqual(
      expect.objectContaining({ frameRate: expect.any(String) }),
    );
    manager.start(request({ displayIds: [2], frameRate: 'sixty' }));
    expect(sharing.desk().playSettings().frameRate).toBe('sixty');
    expect(heard).toHaveBeenCalled();
  });
});

describe('the window is told whose engine plays', () => {
  it('says FluidWallpapers while its engine plays everything, and nothing otherwise', () => {
    const { manager, sharing } = make();
    expect(manager.state()).not.toHaveProperty('playedBy');
    sharing.hold(true);
    // A share peer that plays: FluidEQ takes it over on a set, so it is not
    // said.
    expect(manager.state()).not.toHaveProperty('playedBy');
    sharing.sending(true);
    expect(manager.state().playedBy).toBe('fluidwallpapers');
  });
});
