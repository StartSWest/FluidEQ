/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IShareScene,
  IStateMessage,
} from '../../../common/desktopShare/protocol';
import { createDesktopShare } from '../../../main/desktopShare/desktopShare';
import {
  channelOf,
  display,
  fakeDesk,
  fakeLink,
  playing,
  savedOn,
  theirMonitor,
  theirState,
} from '../../utils/desktopShareFakes';

// FluidEQ's reading half (FluidWallpapers' one-engine design, §9.3 FEQ-2):
// FluidEQ tells its desk, shows the other app's as its own, never starts its
// engine while the other plays, and settles both-on by the newest choice.

const left = display(1, 0);
const right = display(2, 2560);

const quiet = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

const sceneOf = (lookId: string): IShareScene => ({
  lookId,
  name: `Our ${lookId}`,
  origin: 'server',
});

const setup = (helperRuns = false) => {
  const link = fakeLink();
  const channel = channelOf(link);
  const desk = fakeDesk([left, right]);
  const helperRunning = jest.fn(() => Promise.resolve(helperRuns));
  const share = createDesktopShare({
    channel,
    helperRunning,
    sceneOf,
    isOwnScene: () => false,
    ownPack: () => undefined,
    newTakeId: () => 'take-0001',
    logger: quiet,
  });
  share.attach(desk);
  return { link, channel, desk, share, helperRunning };
};

const states = (sent: readonly { type: string }[]) =>
  sent.filter((message): message is IStateMessage => message.type === 'state');

const flush = () =>
  new Promise<void>((resolve) => {
    queueMicrotask(resolve);
  });

describe('our desk, told', () => {
  it('tells a peer that reads state at once, then only when the desk changed', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    link.connect(['show']);
    expect(states(link.sent)).toHaveLength(1);
    expect(states(link.sent)[0]).toMatchObject({
      engine: 'on',
      monitors: [
        {
          status: 'live',
          claimedAt: 500,
          chosenIn: 'fluideq',
          scene: { lookId: 'premium:aurora' },
        },
        { status: 'saved', claimedAt: 0 },
      ],
    });
    desk.change();
    expect(states(link.sent)).toHaveLength(1);
    // Not even asked: the link would refuse it, and say so in the log.
    expect(states(link.asked)).toHaveLength(1);
    desk.own = [playing(1, 'premium:aurora', 'paused')];
    desk.change();
    expect(states(link.sent)).toHaveLength(2);
    expect(states(link.sent)[1].monitors[0].status).toBe('paused');
  });

  it('tells a peer that reads nothing nothing', () => {
    const { link, desk } = setup();
    link.connect([]);
    desk.change();
    expect(link.sent).toEqual([]);
  });

  it('sends only the latest once a full pipe drains', () => {
    const { link, desk } = setup();
    link.connect(['show']);
    link.setCongested(true);
    desk.own = [playing(1, 'premium:aurora', 'starting')];
    desk.change();
    desk.own = [playing(1)];
    desk.change();
    expect(states(link.sent)).toHaveLength(1);
    link.drain();
    expect(states(link.sent)).toHaveLength(2);
    expect(states(link.sent)[1].engine).toBe('on');
  });
});

describe("the other app's desk, read", () => {
  it('shows every monitor it plays as ours, and holds our engine back', () => {
    const { link, share, desk } = setup();
    link.connect(['show']);
    expect(share.holds()).toBe(false);
    link.hear(
      theirState('on', [
        theirMonitor(left, 'premium:velvet', 'live', 100),
        theirMonitor(right, 'studio:mine', 'paused', 90),
      ]),
    );
    expect(share.holds()).toBe(true);
    expect(desk.published).toBe(1);
    expect(share.shownOn(left, [left, right])).toEqual({
      lookId: 'premium:velvet',
      phase: 'running',
      scene: { name: 'Their premium:velvet' },
      motion: 'calm',
      interactive: true,
      // A peer that only reads takes no command.
      reached: false,
    });
    expect(share.shownOn(right, [left, right])?.phase).toBe('paused');
    expect(share.highestSeen()).toBe(100);
  });

  it('shows nothing of a desk the other app only keeps saved', () => {
    const { link, share } = setup();
    link.connect(['show']);
    link.hear(
      theirState('off', [theirMonitor(left, 'premium:velvet', 'saved', 5)]),
    );
    expect(share.holds()).toBe(false);
    expect(share.shownOn(left, [left, right])).toBeUndefined();
  });

  it('brings our desk back when the other app goes while it played', () => {
    const { link, share, desk } = setup();
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(left, 'premium:velvet', 'live', 1)]),
    );
    link.breakPipe();
    expect(share.holds()).toBe(false);
    expect(desk.reclaimed).toBe(1);
    expect(share.shownOn(left, [left, right])).toBeUndefined();
  });

  it('brings nothing back when the other app goes having played nothing', () => {
    const { link, desk } = setup();
    link.connect(['show']);
    link.hear(theirState('off', []));
    link.breakPipe({ bye: 'quit' });
    expect(desk.reclaimed).toBe(0);
  });
});

describe('one engine (§5.5 step 5)', () => {
  it('stops ours when the other app holds the newer choice', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 100)];
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(right, 'premium:velvet', 'live', 200)]),
    );
    expect(desk.lent).toBe(1);
  });

  it('keeps ours when ours is the newer, and FluidEQ wins a tie', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 200)];
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(right, 'premium:velvet', 'live', 200)]),
    );
    expect(desk.lent).toBe(0);
  });

  it('decides once while both are on', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 300)];
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(right, 'premium:velvet', 'live', 100)]),
    );
    // Ours keeps; a later state of theirs, still older, is not asked again.
    link.hear(
      theirState('on', [theirMonitor(right, 'premium:velvet', 'paused', 150)]),
    );
    expect(desk.lent).toBe(0);
    expect(quiet.info).toHaveBeenCalledWith(
      'Desktop sharing: both apps played; ours keeps the desktop',
    );
  });

  it('settles too when our engine comes on after their last state', () => {
    const { link, desk } = setup();
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(right, 'premium:velvet', 'live', 400)]),
    );
    expect(desk.lent).toBe(0);
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 300)];
    desk.change();
    expect(desk.lent).toBe(1);
  });
});

describe('the launch (§5.5 steps 1 and 4)', () => {
  it('restores at once without FluidWallpapers', async () => {
    const desk = fakeDesk([left]);
    const share = createDesktopShare({
      channel: channelOf(undefined),
      helperRunning: () => Promise.reject(new Error('never asked')),
      sceneOf,
      isOwnScene: () => false,
      ownPack: () => undefined,
      newTakeId: () => 'take-0001',
      logger: quiet,
    });
    share.attach(desk);
    await expect(share.launch()).resolves.toBe(true);
  });

  it('waits for the channel to settle, then looks for its helper once', async () => {
    const { link, share, helperRunning } = setup(false);
    let answered: boolean | undefined;
    const launched = share.launch().then((go) => {
      answered = go;
      return go;
    });
    await flush();
    expect(answered).toBeUndefined();
    expect(helperRunning).not.toHaveBeenCalled();
    link.settle();
    await launched;
    expect(answered).toBe(true);
    expect(helperRunning).toHaveBeenCalledTimes(1);
  });

  it('holds our desk back while its helper runs, and brings it back when it speaks playing nothing', async () => {
    const { link, share, desk } = setup(true);
    link.settle();
    await expect(share.launch()).resolves.toBe(false);
    link.connect(['show']);
    link.hear(theirState('off', []));
    expect(desk.reclaimed).toBe(1);
  });

  it('takes its state, heard while its helper was looked for, as the word', async () => {
    const link = fakeLink();
    let answer: (runs: boolean) => void = () => undefined;
    const share = createDesktopShare({
      channel: channelOf(link),
      helperRunning: () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
      sceneOf,
      isOwnScene: () => false,
      ownPack: () => undefined,
      newTakeId: () => 'take-0001',
      logger: quiet,
    });
    share.attach(fakeDesk([left]));
    link.settle();
    const launched = share.launch();
    await flush();
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(left, 'premium:velvet', 'live', 1)]),
    );
    answer(true);
    // It spoke: its state holds what it plays, and the restore goes on.
    await expect(launched).resolves.toBe(true);
  });

  it('counts a helper check that fails as no helper, said once', async () => {
    const link = fakeLink();
    const warn = jest.fn();
    const share = createDesktopShare({
      channel: channelOf(link),
      helperRunning: () => Promise.reject(new Error('tasklist is missing')),
      sceneOf,
      isOwnScene: () => false,
      ownPack: () => undefined,
      newTakeId: () => 'take-0001',
      logger: { ...quiet, warn },
    });
    share.attach(fakeDesk([left]));
    link.settle();
    await expect(share.launch()).resolves.toBe(true);
    await expect(share.launch()).resolves.toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('quitting', () => {
  it('says bye quit and waits for nothing', () => {
    const { link, share } = setup();
    share.bye();
    expect(link.closedWith).toEqual(['quit']);
  });

  it('asks the channel before every placement', () => {
    const { channel, share } = setup();
    share.beforePlace();
    share.beforePlace();
    expect(channel.triggers).toBe(2);
  });
});

describe('no clock (§8.1)', () => {
  const timers = ['setTimeout', 'setInterval', 'setImmediate'] as const;
  const saved = timers.map((name) => [name, globalThis[name]] as const);
  beforeEach(() => {
    timers.forEach((name) => {
      Object.assign(globalThis, {
        [name]: () => {
          throw new Error(`A timer in desktop sharing: ${name}`);
        },
      });
    });
  });
  afterEach(() => {
    saved.forEach(([name, timer]) =>
      Object.assign(globalThis, { [name]: timer }),
    );
  });

  it('runs a whole reading without a timer', async () => {
    const { link, share, desk } = setup(true);
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 1)];
    link.settle();
    await share.launch();
    link.connect(['show']);
    link.hear(
      theirState('on', [theirMonitor(left, 'premium:velvet', 'live', 9)]),
    );
    desk.change();
    link.breakPipe();
    share.bye();
    expect(desk.lent).toBe(1);
    expect(desk.reclaimed).toBe(1);
  });
});
