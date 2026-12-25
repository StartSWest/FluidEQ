/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  jumpInShow,
  pauseShow,
  playShow,
  putWindowBack,
  setShowEvery,
  showLeft,
  startThemeShow,
  stepShow,
} from 'renderer/themeShow/showPlayer';
import {
  SHOW_LIST_KEY,
  SHOW_PLAY_KEY,
  addToShow,
  readShowAgain,
  removeFromShow,
  themeShow,
} from 'renderer/themeShow/showStore';
import type { TShowWaiter } from 'renderer/themeShow/showWait';
import {
  readWindowBeforeAgain,
  windowBefore,
} from 'renderer/themeShow/windowBefore';
import type { TThemeBy } from 'renderer/store/wornLooks';

/**
 * The show going from theme to theme: when it changes, who may stop it, and
 * what it does while nobody is looking. The wait and the clock are the
 * test's own; what a theme puts on is `wornLooks`' and stands in here.
 */

interface IMockWindow {
  worn: string | undefined;
  here: string[];
  theirs: string[];
  settled: boolean;
  failed: string[];
  told: Set<(by: TThemeBy) => void>;
  store: Set<() => void>;
  fetches: Set<() => void>;
}
const mock: IMockWindow = {
  worn: 'aa',
  here: [],
  theirs: [],
  settled: true,
  failed: [],
  told: new Set(),
  store: new Set(),
  fetches: new Set(),
};
const mockChanges: string[] = [];
const mockBring = jest.fn();
const mockFade = {
  run: (update: () => void) => update(),
  slides: [] as (string | undefined)[],
};

jest.mock('renderer/store/wornLooks', () => ({
  wornWindowTheme: () => mock.worn,
  wearWindowTheme: (id: string, by: TThemeBy) => {
    mock.worn = id;
    mockChanges.push(`${by}:${id}`);
    mock.told.forEach((tell) => tell(by));
  },
  takeOffWindowTheme: (by: TThemeBy) => {
    mock.worn = undefined;
    mockChanges.push(`${by}:none`);
    mock.told.forEach((tell) => tell(by));
  },
  wornRackSkin: () => mock.worn,
  wearRackSkin: jest.fn(),
  watchWornTheme: (listener: (by: TThemeBy) => void) => {
    mock.told.add(listener);
    return () => mock.told.delete(listener);
  },
}));
jest.mock('renderer/store/wornInstruments', () => ({
  wornInstrumentId: () => undefined,
  wearInstrument: jest.fn(),
}));
// What an outfit puts on is its own test's; here, only that it is theirs.
jest.mock('renderer/dress/wearOutfit', () => ({
  isSceneLook: () => false,
  packsOfOutfit: () => [],
  wearOutfit: (worn: { theme?: string }, _: boolean, by: TThemeBy) => {
    mock.worn = worn.theme;
    mockChanges.push(`back:${worn.theme}`);
    mock.told.forEach((tell) => tell(by));
  },
}));
jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'default-theme',
  areBundledLooksKnown: () => true,
  isBundledLook: () => false,
  isLookStorePlusMember: () => false,
  isLookStoreSettled: () => mock.settled,
  listedLook: (id: string) => ({ id, owned: mock.theirs.includes(id) }),
  newerLooks: () => [],
  ownedLookPack: (id: string) =>
    mock.here.includes(id) ? { id, version: 1, pictures: {} } : undefined,
  watchLookStore: (listener: () => void) => {
    mock.store.add(listener);
    return () => mock.store.delete(listener);
  },
}));
jest.mock('renderer/store/lookFetch', () => ({
  bringLook: (id: string) => mockBring(id),
  lookFetch: (id: string) =>
    mock.failed.includes(id) ? { state: 'failed' } : undefined,
  watchLookFetches: (listener: () => void) => {
    mock.fetches.add(listener);
    return () => mock.fetches.delete(listener);
  },
}));
// How a theme is drawn before it goes on is its own test's; here, what the show
// does with it: drawn already, unless a test says otherwise.
const mockRehearsal = {
  drawn: (_id: string): boolean => true,
  asked: [] as string[],
  finish: undefined as (() => void) | undefined,
  ends: 0,
};
jest.mock('renderer/store/lookRehearsal', () => ({
  isRehearsed: ({ id }: { id: string }) => mockRehearsal.drawn(id),
  rehearseLook: ({ id }: { id: string }) => {
    mockRehearsal.asked.push(id);
    return new Promise<void>((resolve) => {
      mockRehearsal.finish = resolve;
    });
  },
  endRehearsal: () => {
    mockRehearsal.ends += 1;
  },
}));
jest.mock('renderer/utils/graphStyle', () => ({
  getGraphLookId: () => 'bars',
}));
jest.mock('renderer/utils/knobDesign', () => ({
  getKnobDesign: () => 'classic',
  isKnobDesign: (value: unknown) => typeof value === 'string',
  knobDesignsChosen: () => ({ app: 'classic', player: 'classic' }),
  restoreKnobDesigns: jest.fn(),
}));
jest.mock('renderer/utils/sliderHandle', () => ({
  getSliderHandle: () => 'round',
  isSliderHandle: (value: unknown) => typeof value === 'string',
  sliderHandlesChosen: () => ({ app: 'round', player: 'round' }),
  restoreSliderHandles: jest.fn(),
}));
jest.mock('renderer/utils/sceneTintStore', () => ({
  THEME_SHOW_TRANSITION: 'on',
  THEME_SHOW_BACK_TRANSITION: 'back',
  fadeWindow: (update: () => void, slide?: string) => {
    mockFade.slides.push(slide);
    mockFade.run(update);
  },
}));

let now = 1_800_000_000_000;
let waiting: { at: number; onEnd: () => void } | undefined;
const waiter: TShowWaiter = (ms, onEnd) => {
  const mine = { at: now + ms, onEnd };
  waiting = mine;
  return {
    drop: () => {
      if (waiting === mine) {
        waiting = undefined;
      }
    },
  };
};
/** Time passes, each piece of the wait ending in its turn. */
const pass = (ms: number) => {
  const until = now + ms;
  while (waiting && waiting.at <= until) {
    now = waiting.at;
    const { onEnd } = waiting;
    waiting = undefined;
    onEnd();
  }
  now = until;
};
const look = (isHidden: boolean) => {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: isHidden,
  });
  document.dispatchEvent(new Event('visibilitychange'));
};
const item = (id: string) => ({ id, names: { en: id } });
let stop: () => void;
const open = () => {
  readShowAgain();
  stop = startThemeShow(waiter);
};

beforeEach(() => {
  window.localStorage.clear();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  Object.assign(mock, {
    worn: 'aa',
    here: ['aa', 'bb', 'cc'],
    theirs: ['aa', 'bb', 'cc'],
    settled: true,
    failed: [],
  });
  mockChanges.length = 0;
  mockBring.mockClear();
  mockFade.run = (update) => update();
  mockFade.slides = [];
  Object.assign(mockRehearsal, {
    drawn: () => true,
    asked: [],
    finish: undefined,
  });
  waiting = undefined;
  readWindowBeforeAgain();
  look(false);
  open();
  ['aa', 'bb', 'cc'].forEach((id) => addToShow(item(id)));
});
afterEach(() => {
  stop();
  jest.restoreAllMocks();
});

it('changes at the end of each wait and not before', () => {
  playShow();
  pass(29_900);
  expect(mockChanges).toEqual([]);
  pass(200);
  expect(mockChanges).toEqual(['show:bb']);
  pass(60_000);
  expect(mockChanges).toEqual(['show:bb', 'show:cc', 'show:aa']);
});

it('has the next theme drawn ten seconds before its turn, and not sooner', () => {
  playShow();
  pass(19_900);
  expect(mockRehearsal.asked).toEqual([]);
  pass(200);
  expect(mockRehearsal.asked).toContain('bb');
  expect(mockChanges).toEqual([]);
});

it('keeps the theme on until the next one is drawn', async () => {
  mockRehearsal.drawn = () => false;
  playShow();
  pass(30_100);
  await Promise.resolve();
  expect(mockChanges).toEqual([]);
  mockRehearsal.finish?.();
  await new Promise(process.nextTick);
  expect(mockChanges).toEqual(['show:bb']);
});

it('keeps what is drawn ahead when a theme is put on by hand, until that theme is on', () => {
  playShow();
  mockRehearsal.ends = 0;
  mock.worn = 'cc';
  mock.told.forEach((tell) => tell('hand'));
  expect(themeShow().playing).toBe(false);
  expect(mockRehearsal.ends).toBe(0);
  // The control: paused by its key, nothing of the next theme is kept.
  playShow();
  mockRehearsal.ends = 0;
  pauseShow();
  expect(mockRehearsal.ends).toBe(1);
});

it('slides on to a theme that comes after, and back to one that comes before', () => {
  playShow();
  stepShow(1);
  stepShow(-1);
  expect(mockChanges).toEqual(['show:bb', 'show:aa']);
  expect(mockFade.slides).toEqual(['on', 'back']);
  // Pressed in the list: by where each stands in it.
  jumpInShow('cc');
  jumpInShow('bb');
  expect(mockFade.slides).toEqual(['on', 'back', 'on', 'back']);
  // The window its owner left is behind all of them.
  pauseShow();
  putWindowBack();
  expect(mockFade.slides.slice(4)).toEqual(['back']);
});

it('gives the window back once its own look is drawn', async () => {
  playShow();
  pass(30_100);
  pauseShow();
  mockRehearsal.drawn = () => false;
  putWindowBack();
  expect(mockChanges).toEqual(['show:bb']);
  mockRehearsal.finish?.();
  await new Promise(process.nextTick);
  expect(mockChanges).toEqual(['show:bb', 'back:aa']);
});

it('waits one whole wait at most after the clock is set back', () => {
  playShow();
  pass(10_000);
  now -= 3_600_000;
  // The piece under way ends all the same: it is not the clock's.
  const piece = waiting;
  waiting = undefined;
  piece?.onEnd();
  expect(showLeft()).toBe(30_000);
  pass(30_000);
  expect(mockChanges).toEqual(['show:bb']);
});

it('does nothing until it is played, and waits for nothing meanwhile', () => {
  expect(waiting).toBeUndefined();
  pass(10_000_000);
  expect(mockChanges).toEqual([]);
});

it('holds its wait while the window is out of sight', () => {
  playShow();
  pass(20_000);
  look(true);
  expect(waiting).toBeUndefined();
  now += 5_000_000;
  look(false);
  expect(mockChanges).toEqual([]);
  expect(showLeft()).toBe(10_000);
  pass(10_000);
  expect(mockChanges).toEqual(['show:bb']);
});

it('goes by the calendar for days, and changes once however long it was', () => {
  setShowEvery(1, 'days');
  playShow();
  stop();
  now += 9 * 86_400_000;
  open();
  expect(mockChanges).toEqual(['show:bb']);
  expect(showLeft()).toBe(86_400_000);
});

it('goes on from where it was after a restart', () => {
  playShow();
  pass(12_000);
  stop();
  now += 3_600_000;
  open();
  expect(showLeft()).toBe(18_000);
});

it('pauses for a theme of its owner that is not in it, and says which', () => {
  playShow();
  mock.here.push('zz');
  mock.worn = 'zz';
  mock.told.forEach((tell) => tell('hand'));
  expect(themeShow()).toMatchObject({ playing: false, byHand: 'zz' });
  pass(100_000);
  expect(mockChanges).toEqual([]);
  playShow();
  // Played again it goes to its own at once.
  expect(mockChanges).toEqual(['show:aa']);
  expect(themeShow().byHand).toBeUndefined();
});

it('pauses for one that is in it too, and goes on from it with a whole wait', () => {
  playShow();
  pass(20_000);
  mock.worn = 'cc';
  mock.told.forEach((tell) => tell('hand'));
  expect(themeShow().playing).toBe(false);
  // In the show already: nothing to offer.
  expect(themeShow().byHand).toBeUndefined();
  pass(100_000);
  expect(mockChanges).toEqual([]);
  playShow();
  pass(29_000);
  expect(mockChanges).toEqual([]);
  pass(1_100);
  expect(mockChanges).toEqual(['show:aa']);
});

it('passes over what the account no longer has, and stops with one left', () => {
  playShow();
  mock.theirs = ['aa', 'cc'];
  mock.store.forEach((tell) => tell());
  pass(30_000);
  expect(mockChanges).toEqual(['show:cc']);
  mock.theirs = ['cc'];
  mock.store.forEach((tell) => tell());
  expect(themeShow().playing).toBe(false);
  // Nothing left to go between: the window is its owner's again.
  expect(mockChanges).toEqual(['show:cc', 'back:aa']);
  // Still in the show: it waits there for Plus.
  expect(themeShow().items).toHaveLength(3);
});

it('does not take looks it has not heard of yet for looks that are gone', () => {
  playShow();
  mock.settled = false;
  mock.theirs = [];
  mock.store.forEach((tell) => tell());
  expect(themeShow().playing).toBe(true);
});

it('waits for a theme on its way here, and passes over one that cannot come', () => {
  mock.here = ['aa', 'cc'];
  playShow();
  // Asked for as the wait begins, not when it ends.
  expect(mockBring).toHaveBeenCalledWith('bb');
  pass(31_000);
  expect(mockChanges).toEqual([]);
  mock.failed = ['bb'];
  mock.fetches.forEach((tell) => tell());
  expect(mockChanges).toEqual(['show:cc']);
});

it('puts a theme on the moment it arrives', () => {
  mock.here = ['aa', 'cc'];
  playShow();
  pass(31_000);
  mock.here = ['aa', 'bb', 'cc'];
  mock.store.forEach((tell) => tell());
  expect(mockChanges).toEqual(['show:bb']);
});

it('lets a theme put on by hand win over one still fading in', () => {
  let fade: (() => void) | undefined;
  mockFade.run = (update) => {
    fade = update;
  };
  playShow();
  pass(30_000);
  mock.worn = 'cc';
  mock.told.forEach((tell) => tell('hand'));
  fade?.();
  expect(mockChanges).toEqual([]);
  expect(mock.worn).toBe('cc');
});

it('steps by hand without starting a paused show', () => {
  stepShow(1);
  stepShow(1);
  stepShow(-1);
  expect(mockChanges).toEqual(['show:bb', 'show:cc', 'show:bb']);
  expect(themeShow().playing).toBe(false);
});

// Ivan, 2026-12-25: "I should be able to click one in the show and jump into
// that one".
describe('a theme pressed in the list', () => {
  it('is put on at once, and a paused show stays paused', () => {
    jumpInShow('cc');
    expect(mockChanges).toEqual(['show:cc']);
    expect(themeShow().playing).toBe(false);
    pass(10_000_000);
    expect(mockChanges).toEqual(['show:cc']);
  });

  it('is where a playing show goes on from, with a whole wait', () => {
    playShow();
    pass(29_000);
    jumpInShow('cc');
    expect(mockChanges).toEqual(['show:cc']);
    pass(29_000);
    expect(mockChanges).toEqual(['show:cc']);
    pass(1_100);
    expect(mockChanges).toEqual(['show:cc', 'show:aa']);
  });

  it('is nothing to do when it is the one on, or cannot be worn', () => {
    mock.theirs = ['aa', 'bb'];
    jumpInShow('aa');
    jumpInShow('cc');
    expect(mockChanges).toEqual([]);
  });

  it('comes on when its file does, whatever the order says is next', () => {
    mock.here = ['aa', 'bb'];
    playShow();
    jumpInShow('cc');
    expect(mockBring).toHaveBeenCalledWith('cc');
    expect(mockChanges).toEqual([]);
    mock.here = ['aa', 'bb', 'cc'];
    mock.store.forEach((tell) => tell());
    expect(mockChanges).toEqual(['show:cc']);
  });

  it('leaves the window as it is when its file cannot come', () => {
    mock.here = ['aa', 'bb'];
    playShow();
    jumpInShow('cc');
    mock.failed = ['cc'];
    mock.fetches.forEach((tell) => tell());
    // No other theme in its place; the show goes on from the one it was on.
    expect(mockChanges).toEqual([]);
    pass(30_100);
    expect(mockChanges).toEqual(['show:bb']);
  });

  it('keeps the window its owner had, to be put back', () => {
    jumpInShow('bb');
    expect(windowBefore()?.worn.theme).toBe('aa');
  });
});

it('includes the window without a theme', () => {
  removeFromShow('bb');
  removeFromShow('cc');
  addToShow({ id: '-', names: {} });
  playShow();
  pass(30_000);
  expect(mockChanges).toEqual(['show:none']);
  pass(30_000);
  expect(mockChanges).toEqual(['show:none', 'show:aa']);
});

it('keeps the list apart from how it plays, for a reset of the settings', () => {
  playShow();
  pauseShow();
  window.localStorage.removeItem(SHOW_PLAY_KEY);
  expect(window.localStorage.getItem(SHOW_LIST_KEY)).toContain('"bb"');
  readShowAgain();
  expect(themeShow()).toMatchObject({ playing: false, every: 30 });
  expect(themeShow().items).toHaveLength(3);
});

describe('the window its owner left', () => {
  it('is kept from the show’s first change and never written over by the show', () => {
    playShow();
    expect(windowBefore()).toBeUndefined();
    pass(30_000);
    expect(windowBefore()?.worn.theme).toBe('aa');
    pass(30_000);
    expect(mock.worn).toBe('cc');
    expect(windowBefore()?.worn.theme).toBe('aa');
  });

  it('is there after a restart, and goes back on when asked for', () => {
    playShow();
    pass(30_000);
    stop();
    readWindowBeforeAgain();
    open();
    pauseShow();
    putWindowBack();
    expect(mockChanges).toEqual(['show:bb', 'back:aa']);
    expect(windowBefore()).toBeUndefined();
  });

  it('is the one they put on by hand from then on', () => {
    playShow();
    pass(30_000);
    mock.worn = 'zz';
    mock.told.forEach((tell) => tell('hand'));
    expect(windowBefore()).toBeUndefined();
  });

  it('never goes back on over a theme put on while it was fading in', () => {
    playShow();
    pass(30_000);
    pauseShow();
    let fade: (() => void) | undefined;
    mockFade.run = (update) => {
      fade = update;
    };
    putWindowBack();
    mock.worn = 'zz';
    mock.told.forEach((tell) => tell('hand'));
    fade?.();
    expect(mock.worn).toBe('zz');
  });

  it('is not dressed again by a step still fading in', () => {
    stepShow(1);
    const fades: (() => void)[] = [];
    mockFade.run = (update) => {
      fades.push(update);
    };
    stepShow(1);
    putWindowBack();
    // A fade under way does not wait for another: what is asked in it is done
    // at once, and the step it was for lands after (`fadeWindow`).
    fades.reverse().forEach((fade) => fade());
    expect(mock.worn).toBe('aa');
    expect(windowBefore()).toBeUndefined();
  });

  it('is the theme FluidEQ opens with when theirs is gone', () => {
    playShow();
    pass(30_000);
    mock.here = ['bb', 'cc'];
    putWindowBack();
    expect(mockChanges).toEqual(['show:bb', 'show:default-theme']);
  });
});
