/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's page let go and had again (`main/windowPage.ts`): its picture
 * taken and given to the page to keep, a sleeper of another origin put in
 * its place, the app's own address loaded when the window is wanted, and no
 * waking and no asking lost at any step of the way.
 */

import {
  WINDOW_REST_KEEP_CHANNEL,
  WINDOW_REST_PICTURE_CHANNEL,
} from '../../../common/windowMode';
import { sleeperPageUrl } from '../../../main/sleeperPage';
import {
  askApp,
  createWindowPage,
  registerWindowPage,
  sendToApp,
  wakeApp,
} from '../../../main/windowPage';

const APP = 'file:///app/index.html?windowMode=player';
const SLEEPER = sleeperPageUrl('#101820');
const PICTURE = `data:image/jpeg;base64,${Buffer.from('a picture').toString('base64')}`;

/** A promise settled by hand, for a step that is still on its way. */
const pending = <T>() => {
  let settle: (value: T) => void = () => {};
  let fail: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle, fail };
};
const turns = async () => {
  for (let turn = 0; turn < 8; turn += 1) {
    await Promise.resolve();
  }
};
/**
 * A load that another load took the place of, as Electron rejects it: with
 * its name or, as a real log had it, without.
 */
const overtaken = (code = 'ERR_ABORTED') =>
  Object.assign(new Error(`${code} (-3) loading '${APP}'`), {
    errno: -3,
    code,
  });

/**
 * A window's page with its keeper. As the real window does, a load reports
 * itself to the keeper (on its way, then in), and the app's page answers
 * that it has the picture it was given; `answers: false` is a page that has
 * not answered yet, and a load mocked by a test reports only what the test
 * says.
 */
const page = ({ isEmpty = false, answers = true } = {}) => {
  const image = {
    isEmpty: () => isEmpty,
    toJPEG: () => Buffer.from('a picture'),
  };
  const state = {
    isAway: true,
    isDestroyed: false,
    isMinimized: true,
    isQuitting: false,
  };
  const capture = jest.fn(() => Promise.resolve(image));
  const endPageWork = jest.fn(() => Promise.resolve());
  const log = jest.fn();
  const keeper: { page?: ReturnType<typeof createWindowPage> } = {};
  const loadURL = jest.fn((url: string) => {
    keeper.page?.navigating(url);
    keeper.page?.navigated(url);
    return Promise.resolve();
  });
  const holdStill = jest.fn((_allowed: boolean) => undefined);
  const asleep = jest.fn();
  const send = jest.fn((channel: string, ..._args: unknown[]) => {
    if (answers && channel === WINDOW_REST_KEEP_CHANNEL) {
      keeper.page?.pictureKept(true);
    }
  });
  const windowPage = createWindowPage({
    contents: {
      capturePage: capture,
      loadURL,
      setBackgroundThrottling: holdStill,
      send,
      isDestroyed: () => state.isDestroyed,
    },
    appUrl: () => APP,
    sleeperUrl: () => SLEEPER,
    endPageWork,
    isAway: () => state.isAway,
    isMinimized: () => state.isMinimized,
    isQuitting: () => state.isQuitting,
    asleep,
    log,
  });
  keeper.page = windowPage;
  /** Where the window was taken, in order. */
  const loads = () => loadURL.mock.calls.map(([url]) => url);
  /** What the page was told, but for the picture it was given to keep. */
  const told = () =>
    send.mock.calls.filter(([channel]) => channel !== WINDOW_REST_KEEP_CHANNEL);
  return {
    windowPage,
    state,
    capture,
    holdStill,
    asleep,
    loadURL,
    loads,
    send,
    told,
    endPageWork,
    log,
  };
};

it('puts the sleeper in the page’s place, after its picture, its work, and the picture given to it to keep', async () => {
  const { windowPage, capture, loads, send, endPageWork } = page();
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(1);
  expect(endPageWork).toHaveBeenCalledTimes(1);
  expect(send.mock.calls).toEqual([[WINDOW_REST_KEEP_CHANNEL, PICTURE]]);
  expect(loads()).toEqual([SLEEPER]);
  expect(windowPage.isAsleep()).toBe(true);
});

it('does not take the page away before it has answered about the picture', async () => {
  const { windowPage, loads, send } = page({ answers: false });
  const going = windowPage.letGo();
  await turns();
  // Given the picture, and still there: taken away now, the window would
  // come back to its bare ground.
  expect(send.mock.calls).toEqual([[WINDOW_REST_KEEP_CHANNEL, PICTURE]]);
  expect(loads()).toEqual([]);
  windowPage.pictureKept(true);
  await going;
  expect(loads()).toEqual([SLEEPER]);
});

it('lets go of a page that could not keep its picture, and says so', async () => {
  const { windowPage, loads, log } = page({ answers: false });
  const going = windowPage.letGo();
  await turns();
  windowPage.pictureKept(false);
  await going;
  expect(loads()).toEqual([SLEEPER]);
  expect(log).toHaveBeenCalledWith(
    expect.stringContaining('could not be kept'),
  );

  // Control: kept, nothing of the kind is said.
  const kept = page();
  await kept.windowPage.letGo();
  expect(kept.log).not.toHaveBeenCalledWith(
    expect.stringContaining('could not be kept'),
  );
});

describe('a window hidden, which answers no picture asked of it then', () => {
  it('is let go with the picture asked for before it was hidden', async () => {
    const { windowPage, state, capture, send, told } = page();
    state.isAway = false;
    state.isMinimized = false;
    windowPage.aboutToHide();
    state.isAway = true;
    // From here on the window would never answer.
    capture.mockReturnValue(new Promise(() => {}));
    await windowPage.letGo();
    expect(windowPage.isAsleep()).toBe(true);
    expect(capture).toHaveBeenCalledTimes(1);
    // The page is given that one to keep, and the sleeper is handed it.
    expect(send.mock.calls).toEqual([[WINDOW_REST_KEEP_CHANNEL, PICTURE]]);
    windowPage.restReady();
    expect(told()).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);
  });

  it('is let go with none where it was never in sight, or none could be taken', async () => {
    const tray = page();
    tray.state.isMinimized = false;
    tray.capture.mockReturnValue(new Promise(() => {}));
    await tray.windowPage.letGo();
    expect(tray.windowPage.isAsleep()).toBe(true);
    expect(tray.capture).not.toHaveBeenCalled();

    const refused = page();
    refused.state.isMinimized = false;
    refused.capture.mockRejectedValue(new Error('UnknownVizError'));
    refused.windowPage.aboutToHide();
    await refused.windowPage.letGo();
    expect(refused.windowPage.isAsleep()).toBe(true);
  });

  it('says when that picture is in hand, which is when the window may be hidden', async () => {
    const { windowPage, state, capture } = page();
    state.isAway = false;
    state.isMinimized = false;
    const taking = pending<Awaited<ReturnType<typeof capture>>>();
    capture.mockReturnValueOnce(taking.promise);
    const hidden = jest.fn();
    const asking = windowPage.aboutToHide().then(hidden);
    await turns();
    // Hidden now, it might never be answered at all.
    expect(hidden).not.toHaveBeenCalled();
    taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
    await asking;
    expect(hidden).toHaveBeenCalledTimes(1);
  });

  it('says so too when the picture is refused, or when there is no page to take one of', async () => {
    const refused = page();
    refused.capture.mockRejectedValueOnce(new Error('UnknownVizError'));
    await expect(refused.windowPage.aboutToHide()).resolves.toBeUndefined();

    // Asleep already: nothing is asked, and nothing is waited for.
    const asleep = page();
    await asleep.windowPage.letGo();
    asleep.capture.mockReturnValue(new Promise(() => {}));
    await expect(asleep.windowPage.aboutToHide()).resolves.toBeUndefined();
    expect(asleep.capture).toHaveBeenCalledTimes(1);
  });

  it('has its sleeper shown to itself as a minimised one has, and no picture taken of it', async () => {
    const { windowPage, state, capture, holdStill } = page();
    state.isMinimized = false;
    await windowPage.letGo();
    capture.mockClear();
    windowPage.restShown();
    // Without it, the first moments after it is shown again have nothing to draw.
    expect(holdStill.mock.calls).toEqual([[false], [true]]);
    expect(capture).not.toHaveBeenCalled();
  });

  it('asks for a new one each time it is hidden', async () => {
    const { windowPage, state, capture } = page();
    state.isMinimized = false;
    windowPage.aboutToHide();
    windowPage.seen();
    windowPage.aboutToHide();
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });
});

it('gives the sleeper the picture when it asks, and nothing where none was taken', async () => {
  const { windowPage, told } = page();
  await windowPage.letGo();
  windowPage.restReady();
  expect(told()).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);

  const blind = page({ isEmpty: true });
  await blind.windowPage.letGo();
  blind.windowPage.restReady();
  expect(blind.told()).toEqual([[WINDOW_REST_PICTURE_CHANNEL, '']]);
});

it('loads the app’s own address for a sleeping window that is wanted, once', async () => {
  const { windowPage, loads } = page();
  await windowPage.letGo();
  windowPage.wake();
  windowPage.wake();
  expect(loads()).toEqual([SLEEPER, APP]);
  // Loading is not up: nothing can be asked of it yet.
  expect(windowPage.isAsleep()).toBe(true);
});

it('loads the app over a sleeper that was still on its way, and takes that for no failure', async () => {
  const { windowPage, loadURL, loads, log } = page();
  const sleeping = pending<void>();
  loadURL.mockReturnValueOnce(sleeping.promise);
  const going = windowPage.letGo();
  await turns();
  windowPage.wake();
  expect(loads()).toEqual([SLEEPER, APP]);
  // The app's address took the sleeper's place, which ends its loading.
  sleeping.fail(overtaken());
  await going;
  expect(loads()).toEqual([SLEEPER, APP]);
  expect(log).not.toHaveBeenCalledWith(
    'The page could not be let go; loading the app again',
    expect.anything(),
  );
  windowPage.arrived();
  expect(windowPage.isAsleep()).toBe(false);
});

it('gives no picture to a sleeper that listens after the app was asked for', async () => {
  const { windowPage, told } = page();
  await windowPage.letGo();
  windowPage.wake();
  windowPage.restReady();
  expect(told()).toEqual([]);
});

it('does not let go of a page whose window came back while its picture was taken', async () => {
  const { windowPage, capture, loads, endPageWork } = page();
  const taking = pending<Awaited<ReturnType<typeof capture>>>();
  capture.mockReturnValueOnce(taking.promise);
  const going = windowPage.letGo();
  windowPage.wake();
  taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
  await going;
  expect(endPageWork).not.toHaveBeenCalled();
  expect(loads()).toEqual([]);
  expect(windowPage.isAsleep()).toBe(false);

  // Control: asked again with the window away, the same page goes.
  await windowPage.letGo();
  expect(loads()).toEqual([SLEEPER]);
});

it('has a page that stays after all forget the picture it was given', async () => {
  const { windowPage, loads, send } = page({ answers: false });
  const going = windowPage.letGo();
  await turns();
  // Wanted while it was keeping the picture: it stays, and that picture is
  // of a leaving that never happened.
  windowPage.wake();
  windowPage.pictureKept(true);
  await going;
  expect(send.mock.calls).toEqual([
    [WINDOW_REST_KEEP_CHANNEL, PICTURE],
    [WINDOW_REST_KEEP_CHANNEL, ''],
  ]);
  expect(loads()).toEqual([]);
  expect(windowPage.isAsleep()).toBe(false);
});

it('does not let go of a page whose window is no longer away, though nobody said wake', async () => {
  const { windowPage, state, loads } = page();
  state.isAway = false;
  await windowPage.letGo();
  expect(loads()).toEqual([]);
  expect(windowPage.isAsleep()).toBe(false);
});

it('lets go of one page at a time', async () => {
  const { windowPage, capture, loads } = page();
  const first = windowPage.letGo();
  const second = windowPage.letGo();
  await Promise.all([first, second]);
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(1);
  expect(loads()).toEqual([SLEEPER]);
});

it('loads the app again when the sleeper cannot be loaded', async () => {
  const { windowPage, loadURL, loads, log } = page();
  loadURL.mockRejectedValueOnce(new Error('ERR_FAILED'));
  await windowPage.letGo();
  expect(loads()).toEqual([SLEEPER, APP]);
  expect(windowPage.isAsleep()).toBe(false);
  expect(log).toHaveBeenCalledWith(
    'The page could not be let go; loading the app again',
    expect.any(Error),
  );
});

it.each(['ERR_ABORTED', ''])(
  'takes the sleeper over an app still loading for no failure, called "%s" by Electron',
  async (code) => {
    const { windowPage, loadURL, loads, log } = page();
    loadURL.mockImplementationOnce((url: string) => {
      windowPage.navigating(url);
      return Promise.reject(overtaken(code));
    });
    await windowPage.letGo();
    // The sleeper is what is coming in, and the app is not loaded over it.
    expect(loads()).toEqual([SLEEPER]);
    windowPage.navigated(SLEEPER);
    expect(windowPage.isAsleep()).toBe(true);
    expect(log).not.toHaveBeenCalledWith(
      expect.stringContaining('could not be let go'),
      expect.anything(),
    );
    windowPage.wake();
    expect(loads()).toEqual([SLEEPER, APP]);
  },
);

it('does not let go of the page of a FluidEQ that is closing', async () => {
  const { windowPage, state, loads, capture } = page();
  state.isQuitting = true;
  await windowPage.letGo();
  expect(capture).not.toHaveBeenCalled();
  expect(loads()).toEqual([]);
});

it('says nothing, and loads nothing again, when FluidEQ closes as its page is let go', async () => {
  const { windowPage, state, loadURL, loads, log } = page();
  loadURL.mockImplementationOnce(() => {
    state.isQuitting = true;
    return Promise.reject(new Error('ERR_FAILED (-2)'));
  });
  await windowPage.letGo();
  expect(loads()).toEqual([SLEEPER]);
  expect(log).not.toHaveBeenCalledWith(
    expect.stringContaining('could not be let go'),
    expect.anything(),
  );
});

it('has the sleeper drawn once its picture is in place, by showing it to itself', async () => {
  const { windowPage, capture, holdStill } = page();
  await windowPage.letGo();
  expect(holdStill).not.toHaveBeenCalled();
  windowPage.restShown();
  // Let off holding still, and held to it again in the same breath: the
  // rule the app lives by is back before anything else can be loaded.
  expect(holdStill.mock.calls).toEqual([[false], [true]]);
  // No picture is taken of it: a page that has drawn nothing has none to give.
  expect(capture).toHaveBeenCalledTimes(1);
  // Not once the app is on its way: that one draws itself.
  windowPage.wake();
  windowPage.restShown();
  expect(holdStill).toHaveBeenCalledTimes(2);
});

it('has the sleeper drawn again when what drew it was ended under it', async () => {
  const { windowPage, state, holdStill } = page();
  // Nothing of it to draw before it stands there drawn.
  windowPage.redrawSleeper();
  await windowPage.letGo();
  windowPage.redrawSleeper();
  expect(holdStill).not.toHaveBeenCalled();
  windowPage.restShown();
  windowPage.redrawSleeper();
  expect(holdStill.mock.calls).toEqual([[false], [true], [false], [true]]);
  // An app on its way back draws itself, and a window gone draws nothing.
  windowPage.wake();
  windowPage.redrawSleeper();
  state.isDestroyed = true;
  windowPage.redrawSleeper();
  expect(holdStill).toHaveBeenCalledTimes(4);
});

it('loads the app for a sleeper that was seen or touched before main knew', async () => {
  const { windowPage, state, capture, loads } = page();
  await windowPage.letGo();
  // Shown to itself for its picture, its window still away: that is not seen.
  windowPage.pageWoke();
  expect(loads()).toEqual([SLEEPER]);
  state.isAway = false;
  windowPage.pageWoke();
  expect(loads()).toEqual([SLEEPER, APP]);
  // Main's own waking adds nothing to it.
  windowPage.wake();
  expect(loads()).toEqual([SLEEPER, APP]);
  expect(windowPage.isAsleep()).toBe(true);

  // Put away again before its app had drawn itself: seen all the same, the
  // window has moved on, and its next leaving takes a new picture.
  state.isAway = true;
  windowPage.appDrawn();
  expect(windowPage.isAsleep()).toBe(false);
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(2);
});

it('tries again at the next waking when the app could not be loaded', async () => {
  const { windowPage, loadURL, loads, log } = page();
  await windowPage.letGo();
  loadURL.mockRejectedValueOnce(new Error('ERR_FILE_NOT_FOUND'));
  windowPage.wake();
  await turns();
  expect(log).toHaveBeenCalledWith(
    'The app could not be loaded for a window that is wanted',
    expect.any(Error),
  );
  windowPage.wake();
  expect(loads()).toEqual([SLEEPER, APP, APP]);
});

it('does not take a load that another took the place of for the app failing', async () => {
  const { windowPage, loadURL, loads, log } = page();
  await windowPage.letGo();
  loadURL.mockRejectedValueOnce(overtaken());
  windowPage.wake();
  await turns();
  expect(log).not.toHaveBeenCalledWith(
    'The app could not be loaded for a window that is wanted',
    expect.anything(),
  );
  // Still on its way, by whoever took its place: not loaded a third time.
  windowPage.wake();
  expect(loads()).toEqual([SLEEPER, APP]);
});

it('keeps what is asked of a sleeping page, loads the app for that, and has it done once the app has arrived', async () => {
  const { windowPage, loads, told } = page();
  await windowPage.letGo();
  windowPage.toApp('tray-command', 'next');
  windowPage.toApp('preset-link', { id: 7 });
  // Loaded once and told nothing: there is no app yet to hear it.
  expect(loads()).toEqual([SLEEPER, APP]);
  expect(told()).toEqual([]);
  // Nor when its app is in place: it has read nothing of FluidEQ yet, and
  // would answer for an empty one.
  windowPage.appDrawn();
  expect(told()).toEqual([]);
  windowPage.arrived();
  expect(told()).toEqual([
    ['tray-command', 'next'],
    ['preset-link', { id: 7 }],
  ]);
  // Done once: its next word, or the app drawing itself again, repeats nothing.
  windowPage.arrived();
  windowPage.appDrawn();
  expect(told()).toHaveLength(2);

  // Control: up, it is told at once.
  windowPage.toApp('tray-command', 'previous');
  expect(told()).toHaveLength(3);
  expect(told()[2]).toEqual(['tray-command', 'previous']);
});

it('keeps a page that is asked something while its picture is taken', async () => {
  const { windowPage, capture, loads, told } = page();
  const taking = pending<Awaited<ReturnType<typeof capture>>>();
  capture.mockReturnValueOnce(taking.promise);
  const going = windowPage.letGo();
  windowPage.toApp('tray-command', 'next');
  expect(told()).toEqual([['tray-command', 'next']]);
  taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
  await going;
  // Taken away a moment later, it would never have done it.
  expect(loads()).toEqual([]);
  expect(windowPage.isAsleep()).toBe(false);
});

describe('only the app that is staying is listened to', () => {
  it('does not take the word of a page on its way out for the app being up', async () => {
    const { windowPage, loadURL, told } = page();
    await windowPage.letGo();
    // The app's address is asked for and not in yet: what still answers in
    // the window is a page with milliseconds to live.
    const loading = pending<void>();
    loadURL.mockImplementationOnce(() => loading.promise);
    windowPage.toApp('tray-command', 'next');
    windowPage.arrived();
    windowPage.appDrawn();
    expect(told()).toEqual([]);
    expect(windowPage.isAsleep()).toBe(true);

    // In, its word counts: the press is done by the app that stays.
    windowPage.navigated(APP);
    windowPage.arrived();
    expect(told()).toEqual([['tray-command', 'next']]);
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('does not take the word of the page being taken away for an app that woke', async () => {
    const { windowPage, loadURL } = page();
    // The sleeper asked for and not in yet: the app's page is still there.
    const sleeping = pending<void>();
    loadURL.mockImplementationOnce(() => sleeping.promise);
    const going = windowPage.letGo();
    await turns();
    windowPage.arrived();
    windowPage.appDrawn();
    expect(windowPage.isAsleep()).toBe(true);
    sleeping.settle();
    await going;
    expect(windowPage.isAsleep()).toBe(true);
  });

  it('follows an app that something else loaded over the sleeper', async () => {
    const { windowPage, loads, told } = page();
    await windowPage.letGo();
    // A recovery reloads the window: nothing of it went through the keeper.
    windowPage.navigating(APP);
    windowPage.toApp('tray-command', 'next');
    // On its way already: not loaded a second time.
    expect(loads()).toEqual([SLEEPER]);
    expect(windowPage.isAsleep()).toBe(true);
    windowPage.navigated(APP);
    windowPage.arrived();
    expect(told()).toEqual([['tray-command', 'next']]);
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('follows an app that is in, though nobody said it was on its way', async () => {
    const { windowPage } = page();
    await windowPage.letGo();
    windowPage.navigated(APP);
    windowPage.arrived();
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('calls a leaving off when the page is reloaded under it', async () => {
    const { windowPage, loads } = page({ answers: false });
    const going = windowPage.letGo();
    await turns();
    // Reloaded while it was to keep the picture: that page will never answer.
    windowPage.navigating(APP);
    await going;
    expect(loads()).toEqual([]);
    expect(windowPage.isAsleep()).toBe(false);
  });
});

describe('whoever has something for a window’s app to do', () => {
  it('goes through its page where one is kept, and straight to the window where none is', async () => {
    const { windowPage, send, loads, told } = page();
    const contents = { send, isDestroyed: () => false };
    sendToApp(contents, 'tray-command', 'next');
    expect(send.mock.calls).toEqual([['tray-command', 'next']]);

    registerWindowPage(contents, windowPage);
    await windowPage.letGo();
    send.mockClear();
    sendToApp(contents, 'tray-command', 'previous');
    expect(send).not.toHaveBeenCalled();
    expect(loads()).toEqual([SLEEPER, APP]);
    windowPage.appDrawn();
    windowPage.arrived();
    expect(told()).toEqual([['tray-command', 'previous']]);
  });

  it('asks a page with no keeper straight, for whoever waits on its answer', () => {
    // No question about a page that is gone: who asks and waits holds one
    // that is there, and a pretend page in a test need not say so.
    const send = jest.fn();
    askApp({ send }, 'an-ask', { id: 1 });
    expect(send.mock.calls).toEqual([['an-ask', { id: 1 }]]);
  });

  it('says nothing to a window that is gone and has no page kept', () => {
    const send = jest.fn();
    sendToApp({ send, isDestroyed: () => true }, 'tray-command', 'next');
    expect(send).not.toHaveBeenCalled();
  });

  it('wakes a window’s page by the window alone', async () => {
    const { windowPage, loads } = page();
    const contents = {};
    // No page kept for it: nothing to wake, and nothing breaks.
    wakeApp(contents);
    registerWindowPage(contents, windowPage);
    await windowPage.letGo();
    wakeApp(contents);
    expect(loads()).toEqual([SLEEPER, APP]);
  });
});

describe('a page woken with its window still out of sight', () => {
  it('goes again behind the picture it already stood behind: no other is taken', async () => {
    const { windowPage, capture, send, told } = page();
    await windowPage.letGo();
    // The tray's menu asks it something; the app comes up unseen, answers.
    windowPage.toApp('tray-menu-ask');
    windowPage.appDrawn();
    windowPage.arrived();
    send.mockClear();
    await windowPage.letGo();
    // A second capture would be the first picture, pressed again: the page
    // is given the one it stood behind, and so is the sleeper.
    expect(capture).toHaveBeenCalledTimes(1);
    expect(send.mock.calls).toEqual([[WINDOW_REST_KEEP_CHANNEL, PICTURE]]);
    windowPage.restReady();
    expect(told()).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);

    // Control: seen in between, the window has moved on and is taken anew.
    windowPage.seen();
    windowPage.appDrawn();
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('is done with its picture once the app is drawn in sight', async () => {
    const { windowPage, state, capture } = page();
    await windowPage.letGo();
    windowPage.wake();
    // Back on screen by the time its app is up: what it shows was painted.
    state.isAway = false;
    windowPage.appDrawn();
    state.isAway = true;
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('loads the app when its window is seen, as a plain waking does', async () => {
    const { windowPage, loads } = page();
    await windowPage.letGo();
    windowPage.seen();
    expect(loads()).toEqual([SLEEPER, APP]);
    expect(windowPage.isAsleep()).toBe(true);
    windowPage.appDrawn();
    expect(windowPage.isAsleep()).toBe(false);
  });
});

describe('a page that slept, asked something before it has read what it keeps', () => {
  it('is asked on its first word, even when that comes before its first frame', async () => {
    const { windowPage, send } = page();
    await windowPage.letGo();
    windowPage.toApp('sound-chat-ask', { what: 'read' });
    windowPage.arrived();
    expect(send).toHaveBeenLastCalledWith('sound-chat-ask', { what: 'read' });
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('stays, and is asked, when its first word comes as it was being let go again', async () => {
    const { windowPage, capture, loads, told } = page();
    await windowPage.letGo();
    windowPage.wake();
    windowPage.appDrawn();
    // Up and unspoken, with something to do. Nothing holds it yet, so its
    // word lets it go in the same breath as it would make it hear.
    windowPage.toApp('taskbar-transport', 'next');
    windowPage.seen();
    const taking = pending<Awaited<ReturnType<typeof capture>>>();
    capture.mockReturnValueOnce(taking.promise);
    const going = windowPage.letGo();
    windowPage.arrived();
    taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
    await going;
    expect(told()).toEqual([['taskbar-transport', 'next']]);
    expect(loads()).toEqual([SLEEPER, APP]);
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('is told at once when it never slept, whether or not it has ever spoken', () => {
    const { windowPage, send } = page();
    windowPage.toApp('tray-command', 'next');
    expect(send.mock.calls).toEqual([['tray-command', 'next']]);
  });
});

describe('a window that sleeps', () => {
  it('says so once its sleeper is drawn, and each time it is', async () => {
    const { windowPage, asleep } = page();
    await windowPage.letGo();
    // Let go, and its sleeper not drawn yet: what is in the window is still
    // on its way.
    expect(asleep).not.toHaveBeenCalled();
    expect(windowPage.isSleeping()).toBe(false);
    windowPage.restShown();
    expect(asleep).toHaveBeenCalledTimes(1);
    expect(windowPage.isSleeping()).toBe(true);

    // Wanted, it sleeps no more from the moment its app is asked for.
    windowPage.wake();
    expect(windowPage.isSleeping()).toBe(false);
    windowPage.appDrawn();
    windowPage.arrived();
    await windowPage.letGo();
    expect(windowPage.isSleeping()).toBe(false);
    windowPage.restShown();
    expect(asleep).toHaveBeenCalledTimes(2);
    expect(windowPage.isSleeping()).toBe(true);
  });

  it('sleeps no more once something else takes the window elsewhere', async () => {
    const { windowPage } = page();
    await windowPage.letGo();
    windowPage.restShown();
    // A recovery loads the app over the sleeper: nothing of that went
    // through the keeper, and the app is on its way all the same.
    windowPage.navigating(APP);
    expect(windowPage.isSleeping()).toBe(false);
  });

  it('is not said of a sleeper that says its picture is in place too late', async () => {
    const { windowPage, asleep } = page();
    await windowPage.letGo();
    windowPage.wake();
    windowPage.restShown();
    expect(asleep).not.toHaveBeenCalled();
    expect(windowPage.isSleeping()).toBe(false);
  });
});

it('says nothing to a page that is gone with its window', async () => {
  const { windowPage, state, send, capture, holdStill, loads } = page();
  await windowPage.letGo();
  send.mockClear();
  state.isDestroyed = true;
  windowPage.wake();
  windowPage.restReady();
  windowPage.restShown();
  expect(send).not.toHaveBeenCalled();
  expect(holdStill).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalledTimes(1);
  expect(loads()).toEqual([SLEEPER]);
});
