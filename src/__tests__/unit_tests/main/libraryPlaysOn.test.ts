/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Library playing on with the window's page let go: main carries its
 * queue from song to song, with the orders the page would give in the order
 * it would give them, and has the page back only where something is left to
 * be decided, or when anything else happens to the song.
 */

import {
  parseLibraryLeftAt,
  parseLibraryPlaysOn,
  ROOM_TO_COME_BACK_MS,
  wakeAtMs,
  type ILibraryPlaysOn,
} from '../../../common/libraryPlaysOn';
import type { ISourceAnalysisUpdate } from '../../../common/dsp/sourceAnalysis';
import type { ILibraryTrack } from '../../../common/library/types';
import createLibraryPlaysOn, {
  type ILibraryPlaysOnKeeper,
} from '../../../main/libraryPlaysOn';

const LEVEL = {
  version: 3,
  integratedLufs: -12,
  maxShortTermLufs: -9,
  truePeakDbtp: -1,
};
const songNamed = (id: string, over: object = {}, edges: object = {}) =>
  ({
    id,
    path: `C:\\Music\\${id}.mp3`,
    kind: 'audio',
    isPlayable: true,
    normalization: {
      ...LEVEL,
      edges: { leadInMs: 0, endMs: 200_000, ...edges },
    },
    ...over,
  }) as unknown as ILibraryTrack;

let songs: Record<string, ILibraryTrack>;
let isAsleep: boolean;
let isHostPlaying: boolean;
let heardPath: string | undefined;
let pageNeeded: string[];
let opens: boolean;
/** Everything done, in the order it was. */
let done: string[];
/** The song and the second of it that whoever follows it was told last. */
let followed: string | undefined;
/** Every song asked to be measured, and the answer to the last of them. */
let measured: { id: string; signal: AbortSignal }[];
let isRead: (isMeasured: boolean) => void;
const wake = jest.fn();
let logged: string[] = [];
let keeper: ILibraryPlaysOnKeeper;

const turns = async () => {
  for (let turn = 0; turn < 12; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn after another, on purpose
    await Promise.resolve();
  }
};
const at = async (deckPositionSeconds: number, over: object = {}) => {
  keeper.heardFrame({
    deckState: 1,
    deckPositionSeconds,
    deckDurationSeconds: 210,
    deviceGeneration: 2,
    ...over,
  });
  await turns();
};
const ends = () => at(210, { deckState: 2 });
const plan = (over: Partial<ILibraryPlaysOn> = {}): ILibraryPlaysOn => ({
  path: songs.one.path,
  trackId: 'one',
  wakeAtSeconds: 175,
  next: ['two', 'three'],
  isRepeated: false,
  heard: { heardMs: 9_000, atMs: 9_000, isCounted: false },
  ...over,
});
const FADE = { durationMs: 8_000, curve: 1, isEarly: true };

/** The page says its plan and goes. */
const leaves = async (over: Partial<ILibraryPlaysOn> = {}) => {
  isAsleep = false;
  keeper.pageSaid(plan(over));
  await at(9);
  isAsleep = true;
};

beforeEach(async () => {
  songs = {
    one: songNamed('one'),
    two: songNamed('two', {}, { leadInMs: 1_500 }),
    three: songNamed('three'),
  };
  isAsleep = false;
  isHostPlaying = true;
  heardPath = songs.one.path;
  pageNeeded = [];
  opens = true;
  done = [];
  measured = [];
  followed = undefined;
  wake.mockReset();
  logged = [];
  let source: ISourceAnalysisUpdate = {
    version: 1,
    epoch: 77,
    libraryAudible: true,
    trackId: 'one',
  };
  keeper = createLibraryPlaysOn({
    isHostPlaying: () => isHostPlaying,
    heardPath: () => heardPath,
    isAsleep: () => isAsleep,
    wake,
    songOf: (id) => songs[id],
    measure: (song, signal) => {
      measured.push({ id: song.id, signal });
      return new Promise((resolve) => {
        isRead = resolve;
      });
    },
    needsPage: ({ id }) =>
      pageNeeded.includes(id)
        ? 'the next one has a sound of its own'
        : undefined,
    play: async (path, startMs, fade) => {
      done.push(
        `play ${path} ${startMs}${fade ? ` over ${fade.durationMs}` : ''}`,
      );
      await Promise.resolve();
      if (opens) {
        heardPath = path;
      }
      return opens;
    },
    ready: async (path, startMs) => {
      done.push(`ready ${path} ${startMs}`);
    },
    again: async () => {
      done.push('again');
      return opens;
    },
    tellSource: ({ id }) => {
      done.push(`source ${id}`);
      source = { ...source, trackId: id };
    },
    source: () => source,
    played: (id) => done.push(`played ${id}`),
    heard: ({ id }, positionMs, durationMs) => {
      followed = `${id} at ${positionMs} of ${durationMs}`;
    },
    log: (message) => logged.push(message),
  });
});

describe('why the page is had back before a song ends', () => {
  const whyBefore = async (over: Partial<ILibraryPlaysOn> = {}) => {
    await leaves(over);
    await at(10);
    isRead?.(false);
    await turns();
    await at(176);
    expect(wake).toHaveBeenCalledTimes(1);
    return logged.find((line) => /wanted back/.test(line));
  };

  it('says that nothing follows it', async () => {
    expect(await whyBefore({ next: [] })).toMatch(/the last of its queue/);
  });

  it('says that the next one is not in the Library', async () => {
    expect(await whyBefore({ next: ['gone'] })).toMatch(/not in the Library/);
  });

  it('says what only the page can do about the next one', async () => {
    pageNeeded = ['two'];
    expect(await whyBefore()).toMatch(/a sound of its own/);
  });

  it('says that the next one could not be measured', async () => {
    songs.two = { ...songNamed('two'), normalization: undefined };
    expect(await whyBefore()).toMatch(/could not be measured/);
  });

  it('says that it is not measured yet while it is being', async () => {
    songs.two = { ...songNamed('two'), normalization: undefined };
    await leaves();
    await at(176);
    expect(logged.join()).toMatch(/not measured yet/);
  });
});

describe('who follows the song with no page there', () => {
  it('is told the song and its clock, and the next one as it begins', async () => {
    await leaves();
    await at(10);
    expect(followed).toBe('one at 10000 of 210000');
    await ends();
    await at(3);
    expect(followed).toBe('two at 3000 of 210000');
  });

  it('is told nothing while the page is there, nor of a song that has stopped', async () => {
    keeper.pageSaid(plan());
    await at(9);
    expect(followed).toBeUndefined();
    isAsleep = true;
    isHostPlaying = false;
    await at(10);
    expect(followed).toBeUndefined();
    // The control.
    isHostPlaying = true;
    await at(11);
    expect(followed).toBe('one at 11000 of 210000');
  });

  it('is told nothing once a page has asked what plays', async () => {
    await leaves();
    await keeper.taken();
    await at(10);
    expect(followed).toBeUndefined();
  });
});

describe('from one song to the next', () => {
  it('cuts to the next when a song ends, tells the output, and readies the one after', async () => {
    await leaves();
    await at(180);
    await at(199.9);
    expect(done).toEqual([]);
    await ends();
    // Two begins at its music, a second and a half in.
    expect(done).toEqual([
      `play ${songs.two.path} 1500`,
      'source two',
      `ready ${songs.three.path} 0`,
    ]);
    expect(keeper.goesOn()).toBe(true);
    expect(wake).not.toHaveBeenCalled();
  });

  it('fades into the next before the music ends, and tells the output once the fade is over', async () => {
    await leaves({ fade: FADE });
    // The music ends at 200 s, ten before the file does.
    await at(191.9);
    expect(done).toEqual([]);
    await at(192);
    expect(done).toEqual([
      `play ${songs.two.path} 1500 over 8000`,
      `ready ${songs.three.path} 0`,
    ]);
    await at(9.4);
    expect(done).not.toContain('source two');
    await at(9.5);
    await at(9.6);
    expect(done.filter((step) => step === 'source two')).toHaveLength(1);
  });

  it('with the rack off nothing hands over early: the fade waits for the end', async () => {
    await leaves({ fade: { ...FADE, isEarly: false } });
    await at(199);
    expect(done).toEqual([]);
    await ends();
    expect(done[0]).toBe(`play ${songs.two.path} 1500 over 8000`);
  });

  it('goes on song after song, and has the page back before the end of the last', async () => {
    await leaves();
    await ends();
    await at(100);
    await ends();
    expect(done.filter((step) => step.startsWith('play'))).toEqual([
      `play ${songs.two.path} 1500`,
      `play ${songs.three.path} 0`,
    ]);
    await at(174.9);
    expect(wake).not.toHaveBeenCalled();
    await at(200 - ROOM_TO_COME_BACK_MS / 1_000);
    await at(180);
    expect(wake).toHaveBeenCalledTimes(1);
  });

  it('starts a song again for repeat one, and never moves on', async () => {
    await leaves({ next: [], isRepeated: true });
    await at(190);
    await ends();
    await at(5);
    await ends();
    expect(done.filter((step) => step === 'again')).toHaveLength(2);
    expect(done.some((step) => step.startsWith('play '))).toBe(false);
    expect(wake).not.toHaveBeenCalled();
    expect(await keeper.taken()).toBeUndefined();
  });

  it('does not fade a song into itself: a list with it twice starts it again', async () => {
    await leaves({ next: ['one', 'two'], fade: FADE });
    await at(195);
    expect(done).toEqual([]);
    await ends();
    expect(done).toEqual(['again']);
    await at(3);
    await at(192);
    expect(done[1]).toBe(`play ${songs.two.path} 1500 over 8000`);
  });
});

// The first real library this ran in had 110 songs measured of 14,120: the
// page was had back at every change of song.
describe('a next song nobody has measured', () => {
  const unread = () => songNamed('two', { normalization: undefined });

  it('is measured while this one plays, once, and then followed by itself', async () => {
    songs.two = unread();
    await leaves();
    await at(20);
    await at(21);
    expect(measured.map(({ id }) => id)).toEqual(['two']);
    songs.two = songNamed('two', {}, { leadInMs: 1_500 });
    isRead(true);
    await turns();
    await at(180);
    expect(wake).not.toHaveBeenCalled();
    await ends();
    expect(done[0]).toBe(`play ${songs.two.path} 1500`);
  });

  it('has the page back when it could not be read, and is not read again and again', async () => {
    songs.two = unread();
    await leaves();
    await at(20);
    isRead(false);
    await turns();
    await at(174);
    expect(measured).toHaveLength(1);
    expect(wake).not.toHaveBeenCalled();
    await at(175);
    expect(wake).toHaveBeenCalledTimes(1);
  });

  it('is left half-way when the page has something else to say of what follows', async () => {
    songs.two = unread();
    await leaves();
    await at(20);
    expect(measured[0].signal.aborted).toBe(false);
    keeper.pageSaid(null);
    expect(measured[0].signal.aborted).toBe(true);
    // Its answer, if one still comes, is of a plan that is no more.
    isRead(true);
    await turns();
    expect(done).toEqual([]);
  });

  it('is not measured with the page there, which does it, nor one that needs the page anyway', async () => {
    songs.two = unread();
    keeper.pageSaid(plan());
    await at(20);
    expect(measured).toEqual([]);
    pageNeeded = ['two'];
    await leaves();
    await at(20);
    expect(measured).toEqual([]);
  });
});

describe('what the page is had back for', () => {
  it.each([
    ['nobody has measured', { normalization: undefined }],
    ['that is a video', { kind: 'video' }],
    ['that cannot be played', { isPlayable: false }],
  ])('a next song %s, a while before this one ends', async (_what, over) => {
    songs.two = songNamed('two', over);
    await leaves();
    await at(174.9);
    expect(wake).not.toHaveBeenCalled();
    await at(175);
    await at(175.1);
    expect(wake).toHaveBeenCalledTimes(1);
    expect(done).toEqual([]);
  });

  it('a next song with a sound of its own, and one the Library no longer has', async () => {
    pageNeeded = ['two'];
    await leaves();
    await at(175);
    expect(wake).toHaveBeenCalledTimes(1);
    pageNeeded = [];
    delete songs.two;
    await leaves();
    await at(175);
    expect(wake).toHaveBeenCalledTimes(2);
  });

  it('a file that will not open', async () => {
    opens = false;
    await leaves();
    await ends();
    expect(wake).toHaveBeenCalledTimes(1);
    expect(done).toEqual([`play ${songs.two.path} 1500`]);
  });

  it.each([
    ['the output opened anew', { deviceGeneration: 3 }],
    ['its deck empty', { deckState: 0 }],
  ])('at once: %s', async (_what, over) => {
    await leaves();
    await at(60, over);
    expect(wake).toHaveBeenCalledTimes(1);
  });

  it('its host gone, for a page that sleeps and no other', async () => {
    await leaves();
    isAsleep = false;
    keeper.stopped('its host is not there');
    expect(wake).not.toHaveBeenCalled();
    isAsleep = true;
    keeper.stopped('its host is not there');
    expect(wake).toHaveBeenCalledTimes(1);
  });
});

describe('with the page there', () => {
  it('leaves every change of song to it', async () => {
    await leaves({ fade: FADE });
    isAsleep = false;
    await at(195);
    await ends();
    expect(done).toEqual([]);
    expect(wake).not.toHaveBeenCalled();
  });

  it('goes on by itself while the page comes up, until the page asks what plays', async () => {
    await leaves();
    // Wanted for something else, the tray's menu; the song ends meanwhile.
    await ends();
    expect(done[0]).toBe(`play ${songs.two.path} 1500`);
    expect(await keeper.taken()).toEqual({
      trackId: 'two',
      steps: 1,
      source: { version: 1, epoch: 77, libraryAudible: true, trackId: 'two' },
    });
    done = [];
    await ends();
    expect(done).toEqual([]);
  });

  it('answers a page only once a change under way is done, its source told with it', async () => {
    await leaves({ fade: FADE });
    keeper.heardFrame({
      deckState: 1,
      deckPositionSeconds: 192,
      deckDurationSeconds: 210,
      deviceGeneration: 2,
    });
    const moved = await keeper.taken();
    expect(moved).toMatchObject({
      trackId: 'two',
      steps: 1,
      source: { trackId: 'two' },
    });
    expect(done).toContain('source two');
  });

  it('is nothing to bring a page up to while the same song plays', async () => {
    await leaves();
    await at(60);
    expect(await keeper.taken()).toBeUndefined();
  });
});

describe('a song listened to', () => {
  /** Listened to, tick by tick, from one second to another. */
  const listens = async (from: number, to: number) => {
    for (let second = from; second <= to; second += 1) {
      // eslint-disable-next-line no-await-in-loop -- a clock runs in order
      await at(second);
    }
  };
  const plays = () => done.filter((step) => step.startsWith('played'));

  it('is counted once, from what the page had heard of it on, with no page to count it', async () => {
    await leaves();
    await listens(10, 104);
    expect(plays()).toEqual([]);
    await listens(105, 120);
    expect(plays()).toEqual(['played one']);
    await ends();
    await listens(2, 150);
    expect(plays()).toEqual(['played one', 'played two']);
    expect((await keeper.taken())?.heard).toMatchObject({ isCounted: true });
  });

  it('CONTROL: is left to the page while there is one, and not counted again after it', async () => {
    keeper.pageSaid(plan());
    await listens(9, 120);
    expect(plays()).toEqual([]);
    isAsleep = true;
    await listens(121, 150);
    expect(plays()).toEqual([]);
  });
});

it('keeps the host for the very song it is on, while it plays', async () => {
  await leaves();
  expect(keeper.goesOn()).toBe(true);
  heardPath = 'C:\\Music\\Another.mp3';
  expect(keeper.goesOn()).toBe(false);
  heardPath = songs.one.path;
  isHostPlaying = false;
  expect(keeper.goesOn()).toBe(false);
  isHostPlaying = true;
  keeper.pageSaid(null);
  expect(keeper.goesOn()).toBe(false);
});

it('says where it stands for a FluidEQ that closes with no page, and nothing with one', async () => {
  await leaves();
  await ends();
  await at(42);
  expect(keeper.leftAt()).toEqual({
    trackId: 'two',
    steps: 1,
    positionMs: 42_000,
  });
  isAsleep = false;
  expect(keeper.leftAt()).toBeUndefined();
});

it('wants the page before the fade and before the music’s own end', () => {
  const room = ROOM_TO_COME_BACK_MS;
  const song = { positionMs: 60_000, endMs: 240_000, crossfadeMs: 0 };
  expect(wakeAtMs(song)).toBe(240_000 - room);
  expect(wakeAtMs({ ...song, crossfadeMs: 8_000 })).toBe(232_000 - room);
  // Its first seconds, its last stretch, and one of no known length.
  expect(wakeAtMs({ ...song, positionMs: 2_000 })).toBeUndefined();
  expect(wakeAtMs({ ...song, positionMs: 175_000 })).toBeUndefined();
  expect(wakeAtMs({ ...song, endMs: Number.NaN })).toBeUndefined();
});

it('takes a plan from the page, and nothing that is not one', () => {
  const said = { ...plan({ fade: FADE }), x: 1 };
  expect(parseLibraryPlaysOn(said)).toEqual(plan({ fade: FADE }));
  [
    null,
    [],
    { ...said, path: '' },
    { ...said, trackId: 7 },
    { ...said, wakeAtSeconds: Number.POSITIVE_INFINITY },
    { ...said, next: 'two' },
    { ...said, next: ['two', 3] },
    { ...said, next: Array.from({ length: 501 }, () => 'two') },
  ].forEach((raw) => expect(parseLibraryPlaysOn(raw)).toBeUndefined());
  // A fade that is not one is no fade; what was heard that is not, nothing.
  expect(
    parseLibraryPlaysOn({ ...said, fade: { durationMs: -1 }, heard: 5 }),
  ).toEqual({ ...plan(), heard: undefined });
  expect(parseLibraryLeftAt({ trackId: 'a', steps: 2, positionMs: 5 })).toEqual(
    { trackId: 'a', steps: 2, positionMs: 5 },
  );
  expect(parseLibraryLeftAt({ trackId: 'a', steps: 1.5 })).toBeUndefined();
});
