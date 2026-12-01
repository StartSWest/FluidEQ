/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IShareScene,
  IStateMessage,
  TShareMessage,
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

// FluidEQ's sending half (FluidWallpapers' one-engine design, §9.3 FEQ-3):
// takes both ways, commands both ways, adoption and carry-on, with a peer
// that declared `share`.

const left = display(1, 0);
const right = display(2, 2560);
const quiet = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
const SHARE = ['show', 'share'];

const sceneOf = (lookId: string): IShareScene => ({
  lookId,
  name: `Our ${lookId}`,
  origin: 'server',
});

const setup = () => {
  const link = fakeLink();
  const desk = fakeDesk([left, right]);
  let taken = 0;
  const share = createDesktopShare({
    channel: channelOf(link),
    helperRunning: () => Promise.resolve(false),
    sceneOf,
    isOwnScene: () => false,
    ownPack: () => undefined,
    newTakeId: () => {
      taken += 1;
      return `take-${String(taken).padStart(4, '0')}`;
    },
    logger: quiet,
  });
  share.attach(desk);
  return { link, desk, share };
};

const of = <T extends TShareMessage['type']>(
  sent: readonly TShareMessage[],
  type: T,
) =>
  sent.filter(
    (message): message is Extract<TShareMessage, { type: T }> =>
      message.type === type,
  );

/** The latest of a list (`Array.prototype.at` is past this target). */
const last = <T>(list: readonly T[]): T | undefined => list[list.length - 1];

const flush = () =>
  new Promise<void>((resolve) => {
    queueMicrotask(resolve);
  });

/** The other app plays both monitors. */
const theyPlay = (claimedAt = 100): IStateMessage =>
  theirState('on', [
    theirMonitor(left, 'premium:velvet', 'live', claimedAt),
    theirMonitor(right, 'premium:tide', 'live', claimedAt),
  ]);

describe('a set while the other app plays (§5.4)', () => {
  it('takes the desktop, and plays every monitor once it is granted', async () => {
    const { link, desk, share } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    expect(share.mustTake()).toBe(true);
    // The person set Aurora on the left monitor: the manager saved it.
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    const outcome = share.take();
    const [take] = of(link.sent, 'take');
    expect(take).toMatchObject({ kind: 'person', claimedAt: 500 });
    // Reading, its desk was kept as ours (adoption); nothing played since.
    const kept = desk.plans.length;
    // It stops, says its engine is off, and grants.
    link.hear(
      theirState(
        'off',
        theyPlay().monitors.map((each) => ({ ...each, status: 'saved' })),
      ),
    );
    link.hear({ type: 'ack', takeId: take.takeId, granted: true });
    await expect(outcome).resolves.toBe('granted');
    expect(desk.plans).toHaveLength(kept + 1);
    const plan = desk.plans[kept];
    // Ours where we set it; the running scene where we did not.
    expect(plan.get(1)).toEqual({ kind: 'ours' });
    expect(plan.get(2)).toMatchObject({
      kind: 'choice',
      choice: { lookId: 'premium:tide', motion: 'calm' },
    });
    // Only the date travels: nothing else of the other app's record is kept.
    expect(plan.get(2)).toMatchObject({
      date: { claimedAt: 100, chosenIn: 'fluidwallpapers' },
    });
    const step = plan.get(2);
    expect(step?.kind === 'choice' && Object.keys(step.date).sort()).toEqual([
      'chosenIn',
      'claimedAt',
    ]);
  });

  it('sends one take at a time; a second set waits on its answer', async () => {
    const { link, share } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    const first = share.take();
    const second = share.take();
    expect(of(link.sent, 'take')).toHaveLength(1);
    link.hear({
      type: 'ack',
      takeId: of(link.sent, 'take')[0].takeId,
      granted: false,
    });
    await expect(first).resolves.toBe('denied');
    await expect(second).resolves.toBe('denied');
  });

  it('waits for no clock: the pipe breaking is the only other answer', async () => {
    const { link, share, desk } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    const outcome = share.take();
    link.breakPipe();
    await expect(outcome).resolves.toBe('gone');
  });

  it('never takes from a peer that only reads', async () => {
    const { link, share } = setup();
    link.connect(['show']);
    link.hear(theyPlay());
    expect(share.holds()).toBe(true);
    expect(share.mustTake()).toBe(false);
    await expect(share.take()).resolves.toBe('denied');
    expect(of(link.asked, 'take')).toEqual([]);
  });
});

describe("the other app's take", () => {
  it("grants a person's take: ours off the desktop, our engine off told, then the ack", () => {
    const { link, desk, share } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 10)];
    link.connect(SHARE);
    link.hear(theirState('off', []));
    link.hear({
      type: 'take',
      takeId: 'their-take-1',
      kind: 'person',
      claimedAt: 20,
    });
    expect(desk.lent).toBe(1);
    const order = link.sent.map((message) => message.type);
    expect(order.slice(-2)).toEqual(['state', 'ack']);
    expect(last(of(link.sent, 'state'))?.engine).toBe('off');
    expect(last(of(link.sent, 'ack'))).toEqual({
      type: 'ack',
      takeId: 'their-take-1',
      granted: true,
    });
    // Nothing of ours starts until it plays or goes.
    expect(share.holds()).toBe(true);
  });

  it('denies an automatic take while we play, and grants one while we play nothing', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    link.connect(SHARE);
    link.hear({
      type: 'take',
      takeId: 'auto-take-1',
      kind: 'auto',
      claimedAt: 9,
    });
    expect(last(of(link.sent, 'ack'))).toMatchObject({
      granted: false,
      reason: 'playing',
    });
    desk.own = [];
    link.hear({
      type: 'take',
      takeId: 'auto-take-2',
      kind: 'auto',
      claimedAt: 9,
    });
    expect(last(of(link.sent, 'ack'))).toMatchObject({ granted: true });
  });

  it('settles two takes at once by the take order, the same on both sides', async () => {
    const { link, desk, share } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    const ours = share.take();
    // Its automatic take loses to our person's.
    link.hear({
      type: 'take',
      takeId: 'auto-take-3',
      kind: 'auto',
      claimedAt: 900,
    });
    expect(last(of(link.sent, 'ack'))).toMatchObject({
      granted: false,
      reason: 'contested',
    });
    // A person's take of its, newer than ours, wins: ours is denied.
    link.hear({
      type: 'take',
      takeId: 'their-take-2',
      kind: 'person',
      claimedAt: 900,
    });
    await expect(ours).resolves.toBe('denied');
    expect(last(of(link.sent, 'ack'))).toMatchObject({
      takeId: 'their-take-2',
      granted: true,
    });
  });
});

describe('commands (§5.7)', () => {
  it('pauses, resumes and stops what we play when the other app asks', () => {
    const { link, desk } = setup();
    desk.own = [playing(1), playing(2)];
    link.connect(SHARE);
    link.hear({
      type: 'command',
      kind: 'pause',
      rects: [{ x: 2560, y: 0, width: 2560, height: 1440 }],
    });
    link.hear({ type: 'command', kind: 'resume' });
    link.hear({ type: 'command', kind: 'stop' });
    expect(desk.paused).toEqual([
      [[2], true],
      ['all', false],
    ]);
    expect(desk.stopped).toEqual(['all']);
  });

  it('ignores a command for a monitor we do not play', () => {
    const { link, desk } = setup();
    desk.own = [playing(1)];
    link.connect(SHARE);
    link.hear({
      type: 'command',
      kind: 'stop',
      rects: [{ x: 9000, y: 0, width: 10, height: 10 }],
    });
    expect(desk.stopped).toEqual([]);
  });

  it("sends the person's pause and stop of its monitors, only while it plays", () => {
    const { link, share } = setup();
    link.connect(SHARE);
    share.command('pause', [right]);
    expect(of(link.asked, 'command')).toEqual([]);
    link.hear(theyPlay());
    share.command('pause', [right]);
    share.command('stop', 'all');
    expect(of(link.sent, 'command')).toEqual([
      {
        type: 'command',
        kind: 'pause',
        rects: [{ x: 2560, y: 0, width: 2560, height: 1440 }],
      },
      { type: 'command', kind: 'stop' },
    ]);
  });
});

describe('adoption (§5.5 step 3)', () => {
  it('keeps the desk the other app plays as ours, where our library plays it', () => {
    const { link, desk } = setup();
    link.connect(SHARE);
    link.hear(
      theirState('on', [
        theirMonitor(left, 'premium:velvet', 'live', 300),
        theirMonitor(right, 'studio:only-there', 'live', 300),
      ]),
    );
    expect(desk.plans).toHaveLength(1);
    expect([...desk.plans[0].keys()]).toEqual([1]);
    // What we cannot play is not asked about again, until the library changes.
    link.hear(
      theirState('on', [
        theirMonitor(right, 'studio:only-there', 'paused', 300),
      ]),
    );
    expect(desk.plans).toHaveLength(1);
  });

  it('asks again about what it passed over when the library changes', () => {
    const { link, desk, share } = setup();
    link.connect(SHARE);
    link.hear(
      theirState('on', [theirMonitor(left, 'member:abc:new', 'live', 300)]),
    );
    expect(desk.plans).toHaveLength(0);
    desk.plays.add('member:abc:new');
    share.libraryChanged();
    expect(desk.plans).toHaveLength(1);
  });

  it("plays the other app's newer saved choice on its monitor while we play", () => {
    const { link, desk } = setup();
    desk.own = [playing(1), playing(2, 'premium:tide')];
    desk.saved = [
      savedOn(left, 'premium:aurora', 100),
      savedOn(right, 'premium:tide', 100),
    ];
    link.connect(SHARE);
    link.hear(
      theirState('off', [theirMonitor(right, 'premium:velvet', 'saved', 200)]),
    );
    expect(desk.plans).toHaveLength(1);
    expect([...desk.plans[0]]).toEqual([
      [
        2,
        expect.objectContaining({
          kind: 'choice',
          date: expect.objectContaining({ claimedAt: 200 }),
        }),
      ],
    ]);
  });
});

describe('carry-on (§5.6)', () => {
  it('plays the desk the other app played when it quits or crashes', () => {
    const { link, desk, share } = setup();
    link.connect(SHARE);
    link.hear(theyPlay(400));
    const before = desk.plans.length;
    link.breakPipe({ bye: 'quit' });
    expect(share.holds()).toBe(false);
    expect(desk.plans).toHaveLength(before + 1);
    const plan = last(desk.plans);
    expect(plan?.get(1)).toMatchObject({
      kind: 'choice',
      choice: { lookId: 'premium:velvet' },
    });
    expect(plan?.get(2)).toMatchObject({
      kind: 'choice',
      choice: { lookId: 'premium:tide' },
    });
    expect(desk.reclaimed).toBe(0);
  });

  it('gives a monitor whose scene we cannot play our own last choice, silently', () => {
    const { link, desk } = setup();
    desk.saved = [savedOn(right, 'premium:aurora', 50)];
    link.connect(SHARE);
    link.hear(
      theirState('on', [
        theirMonitor(left, 'premium:velvet', 'live', 400),
        theirMonitor(right, 'studio:only-there', 'live', 400),
      ]),
    );
    link.breakPipe();
    expect(last(desk.plans)?.get(2)).toEqual({ kind: 'ours' });
  });

  it('takes the desktop when the other app can no longer play its scenes', () => {
    const { link } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    link.hear(theirState('off', theyPlay().monitors));
    expect(of(link.sent, 'take')).toEqual([
      expect.objectContaining({ kind: 'auto' }),
    ]);
  });
});

describe('the launch (§5.5 step 2)', () => {
  it('takes, automatically, when both read and our desk holds a scene', async () => {
    const { link, desk, share } = setup();
    desk.saved = [savedOn(left, 'premium:aurora', 70)];
    link.connect(SHARE);
    link.hear(theirState('off', []));
    share.restored();
    await flush();
    expect(of(link.sent, 'take')).toEqual([
      expect.objectContaining({ kind: 'auto', claimedAt: 70 }),
    ]);
  });

  it('takes nothing when we play already', () => {
    const { link, desk, share } = setup();
    desk.own = [playing(1)];
    desk.saved = [savedOn(left, 'premium:aurora', 70)];
    link.connect(SHARE);
    link.hear(theirState('off', []));
    share.restored();
    expect(of(link.asked, 'take')).toEqual([]);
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

  it('runs a take, a grant, commands and a carry-on without a timer', async () => {
    const { link, desk, share } = setup();
    link.connect(SHARE);
    link.hear(theyPlay());
    desk.saved = [savedOn(left, 'premium:aurora', 500)];
    const outcome = share.take();
    link.hear({
      type: 'ack',
      takeId: of(link.sent, 'take')[0].takeId,
      granted: true,
    });
    await outcome;
    desk.own = [playing(1)];
    link.hear({ type: 'command', kind: 'pause' });
    link.hear({
      type: 'take',
      takeId: 'their-take-9',
      kind: 'person',
      claimedAt: 999,
    });
    link.hear(theyPlay(999));
    share.command('stop', 'all');
    link.breakPipe();
    expect(desk.plans.length).toBeGreaterThanOrEqual(2);
  });
});
